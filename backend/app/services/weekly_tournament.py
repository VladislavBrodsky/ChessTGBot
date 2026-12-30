"""Weekly GRAM tournament: a Monday-Sunday (UTC) leaderboard over human games.

Scoring is derived from game_history, so nothing in the game path changes.
A game counts for a player when it is a finished online game between two
humans with at least MIN_PLIES plies, and:
  * the pair has not already met MAX_GAMES_PER_OPPONENT times this week,
  * the player has not already counted MAX_GAMES_PER_DAY games that UTC day,
  * the player's account was at least MIN_ACCOUNT_AGE old when the game ended.
Blocked players and players under an open or upheld fair-play review are left
out of the standings. A player needs MIN_GAMES_TO_PLACE counted games to rank.

When a week closes the top 10 are frozen into a WeeklyTournament row and every
admin gets an Approve / Reject message in the bot. GRAM is credited only on
Approve, in one transaction, with one unique ledger key per rank.
"""
import asyncio
import hashlib
import hmac
import html
import json
import logging
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError

from app.core.async_errors import LoopOutageMonitor
from app.core.config import get_settings
from app.models.game_history import GameHistory
from app.models.user import User
from app.models.weekly_tournament import WeeklyTournament
from app.services import gram_rewards

logger = logging.getLogger(__name__)

NANO = gram_rewards.NANO_GRAM
PRIZE_POOL_GRAM = 1000
# Rank 1..10 in GRAM; sums to PRIZE_POOL_GRAM.
PRIZES_GRAM = [300, 200, 150, 100, 80, 34, 34, 34, 34, 34]
SCORE_WIN, SCORE_DRAW, SCORE_LOSS = 3, 1, 0
MIN_PLIES = 20
MAX_GAMES_PER_OPPONENT = 3
MAX_GAMES_PER_DAY = 15
MIN_GAMES_TO_PLACE = 5
MIN_ACCOUNT_AGE = timedelta(days=3)
SETTLE_GRACE = timedelta(minutes=10)   # let games that straddle midnight land
FINISHED_RESULTS = ("checkmate", "resignation", "timeout", "draw")
EXCLUDED_REVIEW_STATUSES = ("open", "upheld")

APPROVE_ACTION = "wtp"
REJECT_ACTION = "wtr"

assert sum(PRIZES_GRAM) == PRIZE_POOL_GRAM


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def week_window(now: datetime) -> tuple[datetime, datetime]:
    """(Monday 00:00, next Monday 00:00) in naive UTC for the week holding `now`."""
    start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    return start, start + timedelta(days=7)


def first_week_start() -> datetime:
    raw = (get_settings().WEEKLY_TOURNAMENT_FIRST_WEEK or "").strip()
    start, _ = week_window(datetime.strptime(raw, "%Y-%m-%d"))
    return start


def display_window(now: datetime) -> tuple[datetime, datetime]:
    """The running week, or the first week while the tournament has not begun."""
    start, end = week_window(now)
    first = first_week_start()
    return (first, first + timedelta(days=7)) if start < first else (start, end)


def prize_nano(rank: int) -> int:
    return PRIZES_GRAM[rank - 1] * NANO if 1 <= rank <= len(PRIZES_GRAM) else 0


def _display_name(user) -> str:
    name = (user.first_name or "").strip() or (user.username or "").strip() or "Player"
    return name[:24]


def score_games(games, users_by_tid) -> dict:
    """Pure scoring over GameHistory-like rows sorted by (ended_at, id).

    users_by_tid maps telegram_id -> object with created_at. Players missing
    from the map (blocked, under review, unknown) never score.
    """
    pair_counts = defaultdict(int)
    day_counts = defaultdict(int)
    rows = {}
    for g in games:
        w, b = g.white_player_id, g.black_player_id
        if not w or not b or w <= 0 or b <= 0 or w == b:
            continue
        pair = (min(w, b), max(w, b))
        if pair_counts[pair] >= MAX_GAMES_PER_OPPONENT:
            continue
        pair_counts[pair] += 1
        ended = g.ended_at or g.created_at
        for tid, color in ((w, "w"), (b, "b")):
            user = users_by_tid.get(tid)
            if user is None:
                continue
            if user.created_at and user.created_at > ended - MIN_ACCOUNT_AGE:
                continue
            day_key = (tid, ended.date())
            if day_counts[day_key] >= MAX_GAMES_PER_DAY:
                continue
            day_counts[day_key] += 1
            row = rows.setdefault(tid, {"telegram_id": tid, "score": 0, "wins": 0, "draws": 0, "losses": 0, "games": 0})
            row["games"] += 1
            if g.winner is None or g.result_type == "draw":
                row["draws"] += 1
                row["score"] += SCORE_DRAW
            elif g.winner == color:
                row["wins"] += 1
                row["score"] += SCORE_WIN
            else:
                row["losses"] += 1
                row["score"] += SCORE_LOSS
    return rows


def rank_rows(rows: dict) -> list:
    """Placed players (>= MIN_GAMES_TO_PLACE) ranked; ties: wins, fewer games, id."""
    placed = [r for r in rows.values() if r["games"] >= MIN_GAMES_TO_PLACE]
    placed.sort(key=lambda r: (-r["score"], -r["wins"], r["games"], r["telegram_id"]))
    for i, r in enumerate(placed, start=1):
        r["rank"] = i
        r["prize_nano"] = prize_nano(i)
    return placed


async def _eligible_users(db, telegram_ids) -> dict:
    if not telegram_ids:
        return {}
    from app.models.fair_play import FairPlayReview
    users = (await db.execute(select(User).where(User.telegram_id.in_(list(telegram_ids)), ~User.is_blocked))).scalars().all()
    flagged = set((await db.execute(select(FairPlayReview.player_id).where(
        FairPlayReview.player_id.in_(list(telegram_ids)),
        FairPlayReview.status.in_(EXCLUDED_REVIEW_STATUSES),
    ))).scalars().all())
    return {u.telegram_id: u for u in users if u.telegram_id not in flagged}


async def compute_standings(db, week_start: datetime, week_end: datetime):
    """Return (ranked placed rows, all rows by telegram_id, users by telegram_id)."""
    games = (await db.execute(select(GameHistory).where(
        GameHistory.game_type == "online",
        GameHistory.white_player_id > 0,
        GameHistory.black_player_id > 0,
        GameHistory.total_moves >= MIN_PLIES,
        GameHistory.result_type.in_(FINISHED_RESULTS),
        GameHistory.ended_at >= week_start,
        GameHistory.ended_at < week_end,
    ).order_by(GameHistory.ended_at, GameHistory.id))).scalars().all()
    tids = {g.white_player_id for g in games} | {g.black_player_id for g in games}
    users = await _eligible_users(db, tids)
    rows = score_games(games, users)
    return rank_rows(rows), rows, users


# ── Public status (cached briefly; standings are recomputed from history) ──

_cache: dict = {"key": None, "at": 0.0, "value": None}
CACHE_SECONDS = 30


async def status_for(db, user) -> dict:
    now = _utcnow()
    week_start, week_end = display_window(now)
    started = now >= week_start
    if not started:
        placed, rows, users = [], {}, {}
    elif _cache["key"] == week_start and time.monotonic() - _cache["at"] < CACHE_SECONDS:
        placed, rows, users = _cache["value"]
    else:
        placed, rows, users = await compute_standings(db, week_start, week_end)
        _cache.update(key=week_start, at=time.monotonic(), value=(placed, rows, users))

    def public(r):
        u = users.get(r["telegram_id"])
        return {"rank": r["rank"], "name": _display_name(u) if u else "Player", "score": r["score"],
                "wins": r["wins"], "games": r["games"], "prize_gram": PRIZES_GRAM[r["rank"] - 1] if r["rank"] <= len(PRIZES_GRAM) else 0,
                "is_me": bool(user and r["telegram_id"] == user.telegram_id)}

    me = None
    if user:
        mine = rows.get(user.telegram_id)
        me = {
            "rank": mine.get("rank") if mine else None,
            "score": mine["score"] if mine else 0,
            "games": mine["games"] if mine else 0,
            "wins": mine["wins"] if mine else 0,
            "games_to_place": max(0, MIN_GAMES_TO_PLACE - (mine["games"] if mine else 0)),
        }
    return {
        "week_start": week_start.isoformat() + "Z",
        "week_end": week_end.isoformat() + "Z",
        "enabled": bool(get_settings().WEEKLY_TOURNAMENT_ENABLED),
        "started": started,
        "seconds_to_start": max(0, int((week_start - now).total_seconds())),
        "seconds_left": max(0, int((week_end - now).total_seconds())),
        "prize_pool_gram": PRIZE_POOL_GRAM,
        "prizes_gram": PRIZES_GRAM,
        "rules": {
            "score": {"win": SCORE_WIN, "draw": SCORE_DRAW, "loss": SCORE_LOSS},
            "min_plies": MIN_PLIES,
            "max_games_per_opponent": MAX_GAMES_PER_OPPONENT,
            "max_games_per_day": MAX_GAMES_PER_DAY,
            "min_games_to_place": MIN_GAMES_TO_PLACE,
            "min_account_age_days": MIN_ACCOUNT_AGE.days,
            "human_games_only": True,
            "admin_review_before_payout": True,
        },
        "players": len(rows),
        "standings": [public(r) for r in placed[:20]],
        "me": me,
    }


# ── Settlement & approval ─────────────────────────────────────────────────

def approval_nonce(tournament_id: int, admin_id: int) -> str:
    settings = get_settings()
    secret = (settings.SECRET_KEY or settings.TELEGRAM_BOT_TOKEN or "dev-secret").encode()
    return hmac.new(secret, f"wtour:{tournament_id}:{admin_id}".encode(), hashlib.sha256).hexdigest()[:12]


def verify_approval(tournament_id: int, admin_id: int, nonce: str) -> bool:
    if admin_id not in get_settings().admin_telegram_ids:
        return False
    return hmac.compare_digest(approval_nonce(tournament_id, admin_id), nonce or "")


async def settle_week(db, week_start: datetime) -> WeeklyTournament | None:
    """Freeze a closed week's top 10. Idempotent: returns None if already settled."""
    week_end = week_start + timedelta(days=7)
    if (await db.execute(select(WeeklyTournament.id).where(WeeklyTournament.week_start == week_start))).scalar_one_or_none():
        return None
    placed, _rows, users = await compute_standings(db, week_start, week_end)
    winners = []
    for r in placed[:len(PRIZES_GRAM)]:
        u = users[r["telegram_id"]]
        winners.append({"rank": r["rank"], "user_id": u.id, "telegram_id": u.telegram_id, "name": _display_name(u),
                        "score": r["score"], "wins": r["wins"], "games": r["games"], "amount_nano": r["prize_nano"]})
    row = WeeklyTournament(week_start=week_start, week_end=week_end,
                           status="awaiting_approval" if winners else "no_winners",
                           winners_json=json.dumps(winners))
    db.add(row)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        return None
    logger.warning("Weekly GRAM tournament %s settled: %d winners, %d GRAM awaiting approval",
                   week_start.date(), len(winners), sum(w["amount_nano"] for w in winners) // NANO)
    return row


def prize_text(week_start: datetime, rank: int, amount_nano: int) -> str:
    medal = {1: "🥇", 2: "🥈", 3: "🥉"}.get(rank, "🏅")
    return (f"🏆 <b>Weekly Tournament results</b>\n\n{medal} You finished <b>#{rank}</b> in the week of "
            f"{week_start:%d %b}.\n<b>+{gram_rewards.format_gram(amount_nano)} GRAM</b> added to your GRAM rewards balance.\n\n"
            f"A new week has started. Defend your spot! ♟️")


async def approve(db, tournament_id: int, admin_id: int) -> tuple[str, bool]:
    """Credit every winner once. Returns (message, done)."""
    claimed = await db.execute(update(WeeklyTournament).where(
        WeeklyTournament.id == tournament_id, WeeklyTournament.status == "awaiting_approval",
    ).values(status="paying", decided_by=admin_id, decided_at=_utcnow()))
    if claimed.rowcount != 1:
        await db.rollback()
        row = await db.get(WeeklyTournament, tournament_id)
        return (f"Already handled (status: {html.escape(row.status) if row else 'missing'}).", True)
    try:
        row = await db.get(WeeklyTournament, tournament_id)
        total = 0
        winners = json.loads(row.winners_json)
        for w in winners:
            user = (await db.execute(select(User).where(User.id == w["user_id"]).with_for_update())).scalars().first()
            if user is None:
                raise ValueError(f"winner user {w['user_id']} missing")
            await gram_rewards.credit_reward(
                db, user, int(w["amount_nano"]), f"weekly:{row.week_start:%Y-%m-%d}:{w['rank']}",
                gram_rewards.TOURNAMENT_PRIZE_KIND, prize_text(row.week_start, w["rank"], int(w["amount_nano"])))
            total += int(w["amount_nano"])
        row.status = "paid"
        await db.commit()
    except Exception:
        await db.rollback()
        logger.exception("Weekly tournament %s payout failed; left awaiting approval", tournament_id)
        return ("Payout failed and was rolled back. Nothing was credited; you can retry.", False)
    logger.info("Weekly tournament %s paid by admin %s: %s GRAM", tournament_id, admin_id, gram_rewards.format_gram(total))
    return (f"✅ Paid {gram_rewards.format_gram(total)} GRAM to {len(winners)} winners. "
            "They are being notified.", True)


async def reject(db, tournament_id: int, admin_id: int) -> str:
    res = await db.execute(update(WeeklyTournament).where(
        WeeklyTournament.id == tournament_id, WeeklyTournament.status == "awaiting_approval",
    ).values(status="rejected", decided_by=admin_id, decided_at=_utcnow()))
    await db.commit()
    return "❌ Rejected. No GRAM was credited." if res.rowcount == 1 else "Already handled."


def approval_message(row: WeeklyTournament) -> str:
    lines = [f"🏆 <b>Weekly GRAM tournament — week of {row.week_start:%d %b %Y}</b>",
             "Approve to credit these prizes (GRAM rewards balance):", ""]
    for w in json.loads(row.winners_json):
        lines.append(f"#{w['rank']} {html.escape(w['name'])} (id {w['telegram_id']}) — {w['score']} pts, "
                     f"{w['wins']}W/{w['games']}G → <b>{gram_rewards.format_gram(w['amount_nano'])} GRAM</b>")
    return "\n".join(lines)


async def notify_admins(row: WeeklyTournament) -> None:
    from telegram import InlineKeyboardButton, InlineKeyboardMarkup
    from app.services.telegram_bot import TelegramService
    if not TelegramService.application:
        logger.warning("Weekly tournament %s awaiting approval but the bot is unavailable", row.id)
        return
    bot = TelegramService.application.bot
    text = approval_message(row)
    for admin_id in sorted(get_settings().admin_telegram_ids):
        nonce = approval_nonce(row.id, admin_id)
        markup = InlineKeyboardMarkup([[
            InlineKeyboardButton("✅ Approve payout", callback_data=f"{APPROVE_ACTION}:{row.id}:{nonce}"),
            InlineKeyboardButton("❌ Reject", callback_data=f"{REJECT_ACTION}:{row.id}:{nonce}"),
        ]])
        try:
            await bot.send_message(chat_id=admin_id, text=text, parse_mode="HTML", reply_markup=markup)
        except Exception as exc:
            logger.warning("Weekly tournament approval DM to admin %s failed (%s)", admin_id, type(exc).__name__)


async def tick(now: datetime | None = None) -> WeeklyTournament | None:
    from app.core.database import AsyncSessionLocal
    now = now or _utcnow()
    current_start, _ = week_window(now)
    previous_start = current_start - timedelta(days=7)
    if now < current_start + SETTLE_GRACE or previous_start < first_week_start():
        return None
    async with AsyncSessionLocal() as db:
        row = await settle_week(db, previous_start)
    if row is not None and row.status == "awaiting_approval":
        await notify_admins(row)
    return row


async def start_weekly_tournament_loop():
    await asyncio.sleep(30)
    outage_monitor = LoopOutageMonitor("Weekly tournament settlement loop", failures_before_alert=3, reminder_interval=10)
    while True:
        try:
            if get_settings().WEEKLY_TOURNAMENT_ENABLED:
                await tick()
            outage_monitor.record_success(logger)
        except Exception as exc:
            outage_monitor.record_failure(logger, exc)
        await asyncio.sleep(60)
