import asyncio
import httpx
import logging
from datetime import datetime, timezone
from sqlalchemy import select
from app.core.async_errors import LoopOutageMonitor
from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.models.transaction import Transaction
from app.models.user import User
from app.crud import user as user_crud
from app.services.telegram_bot import TelegramService

logger = logging.getLogger(__name__)

# USDT has 6 decimals; ledger amounts are cents.
USDT_UNITS_PER_CENT = 10_000


def _raw(address: str) -> str | None:
    from app.api.v1.endpoints.wallet import convert_ton_address_to_hex
    try:
        return convert_ton_address_to_hex(address) if address else None
    except Exception:
        return None


def classify_withdrawal_trace(event: dict, master_address: str, usdt_master: str, expected_units: int) -> str:
    """Decide a payout from the USDT transfer itself, not from any action.

    The trace of a payout also holds the jetton-wallet hops, the excess
    return and the transfer_notification to the recipient; those can fail
    (e.g. an exchange deposit contract rejecting the notification) after the
    USDT has already moved. And a wallet sending with ignore-errors can
    succeed while skipping the transfer. So:

    - "completed": the master's USDT transfer of exactly expected_units is ok
    - "failed":    that transfer is present and failed (tokens never left)
    - "unresolved": anything else; a person must look before money moves
    """
    master_raw = _raw(master_address)
    usdt_raw = _raw(usdt_master)
    statuses = []
    for action in event.get("actions", []):
        if action.get("type") != "JettonTransfer":
            continue
        jt = action.get("JettonTransfer") or {}
        if _raw((jt.get("sender") or {}).get("address", "")) != master_raw:
            continue
        if _raw((jt.get("jetton") or {}).get("address", "")) != usdt_raw:
            continue
        try:
            if int(jt.get("amount", -1)) != expected_units:
                continue
        except (TypeError, ValueError):
            continue
        statuses.append(action.get("status"))
    if "ok" in statuses:
        return "completed"
    if statuses and all(st == "failed" for st in statuses):
        return "failed"
    return "unresolved"


async def flag_unconfirmed_broadcast(tx: Transaction, reason: str) -> None:
    """Escalate an uncertain on-chain payout; never refund it automatically.

    A broadcaster timeout or an indexer delay does not prove that the transfer
    failed.  Refunding here could pay the customer twice, so Treasury must
    inspect the master wallet before deciding the next action.
    """
    logger.error("Withdrawal #%s needs manual chain review: %s", tx.id, reason)
    try:
        from app.core.alerts import send_alert_with_redis_rate_limit
        await send_alert_with_redis_rate_limit(
            f"uncertain_payout:{tx.id}",
            "🧊 <b>Withdrawal needs chain review — no automatic refund</b>\n\n"
            f"• <b>Transaction ID:</b> #{tx.id}\n"
            f"• <b>User:</b> <code>{tx.user_id}</code>\n"
            f"• <b>Amount:</b> ${abs(tx.amount) / 100:.2f} USDT\n"
            f"• <b>Reference:</b> <code>{tx.reference_id}</code>\n"
            f"• <b>Reason:</b> {reason}\n\n"
            "<i>Check Tonviewer/master-wallet history. Do not refund or resend until the broadcast is resolved.</i>",
            system="treasury",
        )
    except Exception as alert_err:
        logger.warning("Could not alert Treasury for withdrawal #%s: %s", tx.id, alert_err)

async def start_withdrawal_crawler():
    """
    Background loop that polls TonAPI for pending withdrawals,
    verifying if they succeeded or failed on-chain, and executing refunds.
    """
    settings = get_settings()
    # Wait for startup sequences to settle
    await asyncio.sleep(25)
    logger.info("Background withdrawal crawler started.")
    
    headers = {}
    if settings.TON_API_KEY:
        headers["Authorization"] = f"Bearer {settings.TON_API_KEY}"

    outage_monitor = LoopOutageMonitor("Withdrawal crawler", failures_before_alert=3, reminder_interval=10)
    while True:
        try:
            async with AsyncSessionLocal() as db:
                # Find all pending withdrawals with a real on-chain transaction reference hash
                result = await db.execute(
                    select(Transaction).where(
                        Transaction.type == "withdrawal",
                        Transaction.status == "pending"
                    )
                )
                pending_txs = result.scalars().all()
            
            for tx in pending_txs:
                ref = tx.reference_id or ""
                # Skip simulated or invalid references
                if len(ref) < 60 or ref.startswith("mock_") or ref.startswith("addr_"):
                    continue
                    
                # Check transaction age. If older than 15 mins (900s), mark as failed and refund.
                # Note: Transaction.created_at is stored in UTC without timezone.
                now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
                age_seconds = (now_naive - tx.created_at).total_seconds()
                
                logger.info(f"Checking pending withdrawal Transaction #{tx.id} for user {tx.user_id} (hash={ref}, age={age_seconds:.0f}s)...")
                
                url = f"https://tonapi.io/v2/events/{ref}"
                event_data = None
                
                try:
                    async with httpx.AsyncClient(timeout=10.0) as client:
                        res = await client.get(url, headers=headers)
                        if res.status_code == 200:
                            event_data = res.json()
                        elif res.status_code == 404:
                            # Try to resolve message hash to a transaction if not found directly
                            msg_url = f"https://tonapi.io/v2/blockchain/messages/{ref}/transaction"
                            msg_res = await client.get(msg_url, headers=headers)
                            if msg_res.status_code == 200:
                                tx_data = msg_res.json()
                                resolved_tx_hash = tx_data.get("hash")
                                if resolved_tx_hash:
                                    event_url = f"https://tonapi.io/v2/events/{resolved_tx_hash}"
                                    event_res = await client.get(event_url, headers=headers)
                                    if event_res.status_code == 200:
                                        event_data = event_res.json()
                except Exception as api_err:
                    logger.warning(f"Error calling TonAPI for pending withdrawal #{tx.id}: {api_err}")
                    continue
                
                if event_data:
                    in_progress = event_data.get("in_progress", False)
                    if in_progress:
                        logger.info(f"Withdrawal transaction #{tx.id} is still in_progress on-chain. Skipping.")
                        continue
                        
                    expected_units = (abs(tx.amount) - (tx.fee or 0)) * USDT_UNITS_PER_CENT
                    verdict = classify_withdrawal_trace(
                        event_data, settings.MASTER_WALLET_ADDRESS, settings.USDT_MASTER, expected_units
                    )
                    if verdict == "completed":
                        logger.info(f"Withdrawal transaction #{tx.id} successfully completed on-chain.")
                        await process_withdrawal_success(tx.id)
                    elif verdict == "failed":
                        logger.warning(f"Withdrawal transaction #{tx.id}: USDT transfer failed on-chain; refunding.")
                        await process_withdrawal_failure(tx.id, "On-chain USDT transfer failed")
                    else:
                        await flag_unconfirmed_broadcast(
                            tx, "Trace has no settled USDT transfer of the expected amount from the master wallet"
                        )
                else:
                    # Transaction not found on-chain
                    if age_seconds > 900:
                        await flag_unconfirmed_broadcast(tx, "Transaction not indexed after 15 minutes")
            outage_monitor.record_success(logger)
        except Exception as loop_err:
            outage_monitor.record_failure(logger, loop_err)

        # Poll every 60 seconds
        await asyncio.sleep(60)

async def process_withdrawal_success(tx_id: int):
    """Marks a pending withdrawal transaction as completed and notifies the user."""
    async with AsyncSessionLocal() as db:
        tx_result = await db.execute(
            select(Transaction).where(Transaction.id == tx_id).with_for_update()
        )
        tx = tx_result.scalars().first()
        if not tx or tx.status != "pending":
            return
            
        tx.status = "completed"
        db.add(tx)
        
        user_result = await db.execute(
            select(User).where(User.telegram_id == tx.user_id)
        )
        user = user_result.scalars().first()
        await db.commit()
        
    if user:
        try:
            # Send Telegram Bot notification for successful withdrawal completion
            amount_cents = abs(tx.amount)
            net_amount_cents = amount_cents - tx.fee
            link_display = f"<a href=\"https://tonviewer.com/transaction/{tx.reference_id}\">View Transaction 🔗</a>"
            
            notification_text = (
                f"<b>✅ Withdrawal Completed!</b>\n\n"
                f"• <b>Requested Amount:</b> ${amount_cents / 100:.2f} USDT\n"
                f"• <b>Withdrawal Fee:</b> -${tx.fee / 100:.2f} USDT\n"
                f"• <b>Sent to Wallet:</b> ${net_amount_cents / 100:.2f} USDT\n"
                f"• <b>Destination Wallet:</b> {link_display}\n"
                f"• <b>Status:</b> Completed Successfully 🟢\n\n"
                f"<i>Your funds have been transferred successfully on-chain! Platform Balance: {user.balance / 100:.2f} USDT.</i>"
            )
            await TelegramService.send_notification(user.telegram_id, notification_text)
        except Exception as e:
            logger.error(f"Failed to send successful withdrawal notification for tx #{tx_id}: {e}")

async def process_withdrawal_failure(tx_id: int, reason: str):
    """Refunds the user balance and marks the transaction as failed."""
    async with AsyncSessionLocal() as db:
        tx_result = await db.execute(
            select(Transaction).where(Transaction.id == tx_id).with_for_update()
        )
        tx = tx_result.scalars().first()
        if not tx or tx.status != "pending":
            return
            
        # Refund amount back to user's platform balance (abs(tx.amount) represents the original requested amount)
        refund_amount = abs(tx.amount)
        logger.info(f"Refunding {refund_amount} cents to user {tx.user_id} due to failed withdrawal #{tx_id} ({reason}).")
        
        # Credit balance atomically and mark transaction as failed
        await user_crud.atomic_credit(db, tx.user_id, refund_amount, commit=False)
        db.add(Transaction(
            user_id=tx.user_id,
            type="withdrawal_refund",
            amount=refund_amount,
            fee=0,
            status="completed",
            reference_id=f"withdrawal_refund:{tx.id}",
        ))
        tx.status = "failed"
        db.add(tx)
        await db.commit()
        
        # Fetch updated user for display balance
        user_result = await db.execute(
            select(User).where(User.telegram_id == tx.user_id)
        )
        user = user_result.scalars().first()
        
        if user:
            # Send Telegram Bot notification for failed withdrawal
            try:
                notification_text = (
                    f"<b>❌ Withdrawal Failed & Refunded</b>\n\n"
                    f"Your on-chain withdrawal of <b>${refund_amount / 100:.2f} USDT</b> has failed (Reason: {reason}).\n\n"
                    f"• <b>Refunded Amount:</b> +${refund_amount / 100:.2f} USDT\n"
                    f"• <b>Platform Balance:</b> {user.balance / 100:.2f} USDT\n\n"
                    f"<i>Please verify your destination address or contact support if the issue persists.</i>"
                )
                await TelegramService.send_notification(user.telegram_id, notification_text)
            except Exception as e:
                logger.error(f"Failed to send failed withdrawal notification for tx #{tx_id}: {e}")
