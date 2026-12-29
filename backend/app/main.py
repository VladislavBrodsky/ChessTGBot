from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from app.core.config import get_settings
from app.core.security import extract_client_ip_from_request, hash_ip, validate_init_data
import os
import asyncio
import hashlib
import json
import logging
import re
import time
import anyio
from app.services.telegram_bot import TelegramService
from app.core.logger import exception_summary, setup_logging, LoggingMiddleware
from app.middleware.head_middleware import HeadMiddleware
from fastapi.middleware.gzip import GZipMiddleware

setup_logging()
logger = logging.getLogger(__name__)

# Import Socket.IO only after logging is configured so its initialization is
# emitted as structured JSON rather than an unstructured print line.
from app.core.socket import DisconnectSafeSocketIOASGIApp, sio  # noqa: E402
import app.socket_events  # noqa: E402,F401 - register Socket.IO event handlers

settings = get_settings()


class RawCORSMiddleware:
    """Raw ASGI middleware that handles CORS at the protocol level.
    
    This bypasses all higher-level middleware abstractions and directly
    handles OPTIONS preflights and injects CORS headers into every HTTP
    response. This is necessary because Starlette's CORSMiddleware can
    fail to add headers when interacting with mounted sub-applications
    (like Socket.IO) or other middleware.
    """
    
    ALLOWED_METHODS = frozenset({"GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"})
    ALLOWED_HEADERS = frozenset({
        "authorization",
        "content-type",
        "x-telegram-init-data",
        "x-request-id",
        "bypass-tunnel-reminder",
    })
    ALLOWED_HEADERS_VALUE = b"authorization, content-type, x-telegram-init-data, x-request-id, bypass-tunnel-reminder"
    
    def __init__(self, app):
        self.app = app

    def _get_header(self, scope, name):
        """Extract one lower-case header from an ASGI scope."""
        for key, value in scope.get("headers", []):
            if key == name:
                return value.decode("latin-1")
        return None

    def _get_origin(self, scope):
        return self._get_header(scope, b"origin")

    def _is_allowed(self, origin):
        """Allow only exact configured origins."""
        from app.core.security import is_allowed_cors_origin
        return is_allowed_cors_origin(origin)

    @staticmethod
    def _append_vary_origin(headers):
        """Ensure caches distinguish CORS responses by Origin."""
        for index, (key, value) in enumerate(headers):
            if key.lower() == b"vary":
                values = {item.strip().lower() for item in value.split(b",")}
                if b"origin" not in values:
                    headers[index] = (key, value + b", Origin")
                return headers
        headers.append((b"vary", b"Origin"))
        return headers

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        origin = self._get_origin(scope)

        # No Origin header → not a CORS request, pass through
        if not origin:
            await self.app(scope, receive, send)
            return

        if not self._is_allowed(origin):
            await self.app(scope, receive, send)
            return

        # Handle OPTIONS preflight immediately
        if scope["method"] == "OPTIONS":
            requested_method = self._get_header(scope, b"access-control-request-method")
            requested_headers = self._get_header(scope, b"access-control-request-headers") or ""
            requested_header_names = {
                header.strip().lower()
                for header in requested_headers.split(",")
                if header.strip()
            }
            if requested_method not in self.ALLOWED_METHODS or not requested_header_names.issubset(self.ALLOWED_HEADERS):
                await send({
                    "type": "http.response.start",
                    "status": 400,
                    "headers": [(b"vary", b"Origin"), (b"content-length", b"0")],
                })
                await send({"type": "http.response.body", "body": b""})
                return
            await send({
                "type": "http.response.start",
                "status": 200,
                "headers": [
                    (b"access-control-allow-origin", origin.encode()),
                    (b"access-control-allow-credentials", b"true"),
                    (b"access-control-allow-methods", b"GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD"),
                    (b"access-control-allow-headers", self.ALLOWED_HEADERS_VALUE),
                    (b"access-control-max-age", b"86400"),
                    (b"vary", b"Origin"),
                    (b"content-length", b"0"),
                ],
            })
            await send({"type": "http.response.body", "body": b""})
            return

        # For all other requests, inject CORS headers into the response
        async def send_with_cors(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                # Remove any existing CORS headers to avoid duplicates
                headers = [
                    (k, v) for k, v in headers
                    if k.lower() not in (
                        b"access-control-allow-origin",
                        b"access-control-allow-credentials",
                    )
                ]
                headers.append((b"access-control-allow-origin", origin.encode()))
                headers.append((b"access-control-allow-credentials", b"true"))
                headers = self._append_vary_origin(headers)
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_with_cors)


class SecurityHeadersMiddleware:
    """ASGI middleware to inject security headers into all HTTP responses."""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_security_headers(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                
                existing = {k.lower() for k, v in headers}
                
                if b"strict-transport-security" not in existing:
                    headers.append((b"strict-transport-security", b"max-age=63072000; includeSubDomains; preload"))
                if b"x-content-type-options" not in existing:
                    headers.append((b"x-content-type-options", b"nosniff"))
                if b"x-frame-options" not in existing:
                    headers.append((b"x-frame-options", b"DENY"))
                if b"content-security-policy" not in existing:
                    # The backend API doesn't serve HTML, so we restrict everything.
                    headers.append((b"content-security-policy", b"default-src 'none'; frame-ancestors 'none'"))
                if b"referrer-policy" not in existing:
                    headers.append((b"referrer-policy", b"strict-origin-when-cross-origin"))
                if b"permissions-policy" not in existing:
                    headers.append((b"permissions-policy", b"accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()"))
                
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_with_security_headers)



async def start_redis_recovery_loop():
    """Periodically check if Redis is down and try to recover it."""
    from app.services.session_manager import SessionManager
    while True:
        try:
            await asyncio.sleep(30)
            await SessionManager.try_recover_redis()
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.warning(f"Error in Redis recovery loop: {e}")


async def start_withdrawal_confirmation_sweeper():
    """Refunds withdrawals whose owner-confirmation TTL elapsed (held funds
    are never stranded when the user ignores the Confirm DM), and pages
    Treasury for payouts stuck mid-execution after a crash/redeploy."""
    from app.services.withdrawal_confirmation import expire_stale_confirmations, alert_stuck_payouts
    from app.services.withdrawal_reconciliation import reconcile_nonterminal_withdrawals
    while True:
        try:
            await asyncio.sleep(300)
            refunded = await expire_stale_confirmations()
            if refunded:
                logger.info(f"Withdrawal-confirmation sweeper refunded {refunded} expired request(s).")
            stuck = await alert_stuck_payouts()
            if stuck:
                logger.warning(f"Withdrawal-confirmation sweeper flagged {stuck} stuck payout(s).")
            await reconcile_nonterminal_withdrawals()
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.warning(f"Error in withdrawal-confirmation sweeper: {e}")


# Retain strong references to background tasks to prevent Python 3.8+ GC from reaping them
_background_tasks: set[asyncio.Task] = set()

def start_background_task(coro) -> asyncio.Task:
    """Schedule a background task with a strong reference to prevent premature GC collection."""
    task = asyncio.create_task(coro)
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)
    return task


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    from app.core.async_errors import install_asyncio_exception_handler
    install_asyncio_exception_handler(asyncio.get_running_loop())

    logger.info(f"🚀 Starting App Version: {settings.VERSION}")
    from app.services.game_service import GameService
    GameService.initialize_process_pool()
    
    # Verify Database Connection & Seed Tasks
    from app.core.database import init_db, engine
    try:
        is_sqlite = engine.url.drivername.startswith("sqlite")
        if is_sqlite:
            logger.info("✅ SQLite Database detected. Initializing schema...")
            await init_db()
            logger.info("✅ SQLite Schema Initialized successfully.")
        else:
            # Check connection details from the engine URL, avoiding SQL queries that can fail on startup
            try:
                db_host = engine.url.host
                db_port = engine.url.port
                db_name = engine.url.database
                db_user = engine.url.username
                db_pw = engine.url.password or ""
                credentials_state = "configured" if db_pw else "missing"
                logger.info(
                    "✅ Database connection: host=%s, port=%s, database=%s, "
                    "user=%s, credentials=%s",
                    db_host,
                    db_port,
                    db_name,
                    db_user,
                    credentials_state,
                )
                if db_host in ["127.0.0.1", "localhost", "::1"] and "railway" in settings.WEBAPP_URL:
                     logger.warning("⚠️  WARNING: Production App config points to Localhost DB! Ensure DATABASE_URL is set.")
            except Exception as host_err:
                logger.warning(f"⚠️ Could not parse database host: {host_err}")

            logger.info("✅ Non-SQLite Database detected. Seeding tasks...")
            await init_db()
            logger.info("✅ Database tasks seeded successfully.")
    except Exception as e:
         logger.error(f"❌ Database Initialization Failed: {e}")

    await TelegramService.start_bot()

    # Start background subscription expiration checker
    from app.services.subscription_service import start_subscription_checker

    # Start background deposit crawler to auto-sync transactions
    from app.services.deposit_crawler import start_deposit_crawler

    # Start background Stripe deposit reconciliation loop
    from app.services.stripe_reconciliation import start_stripe_reconciliation_loop

    # Start background ledger audit reconciliation
    from app.services.ledger_audit import start_ledger_audit_loop

    # Notification outbox reads only committed GRAM reward credits.
    from app.services.gram_rewards import start_gram_reward_notifications

    # Start background solvency alert loop (no-op unless SOLVENCY_ALERTS_ENABLED)
    from app.services.solvency_service import start_solvency_alert_loop, start_gas_float_alert_loop

    # Start background gas-float alert loop (no-op unless GAS_FLOAT_ALERTS_ENABLED)

    # Start background payout backlog processor
    from app.process_payouts_backlog import start_payout_backlog_loop

    # Start background withdrawal verification crawler
    from app.services.withdrawal_crawler import start_withdrawal_crawler

    # Start background stale-game sweeper: aborts + refunds matched wager games
    # that never got a first move (backstop for the ephemeral in-process abort timer).
    from app.services.stale_game_sweeper import start_stale_game_sweeper

    # Start the daily-arena scheduler (announce -> live pairing -> prizes)
    from app.services.arena_service import start_arena_loop

    # Start the marketing scheduler
    from app.services.marketing_scheduler import start_marketing_loop

    # Start background Redis recovery loop

    # Refund withdrawal-confirmation requests that expired unanswered

    # Aggregate complete UTC telemetry days before pruning expired raw events.
    from app.services.telemetry_maintenance import start_telemetry_maintenance_loop

    from app.services.player_tracking import start_player_tracking_loop
    # Post-hoc engine screening of finished wagered games (holds flagged players' withdrawals)
    from app.services.fair_play import start_fair_play_screening
    from app.services.weekly_tournament import start_weekly_tournament_loop
    from app.services.background_owner import run_owned_services
    start_background_task(run_owned_services([
        start_subscription_checker,
        start_deposit_crawler,
        start_stripe_reconciliation_loop,
        start_ledger_audit_loop,
        start_gram_reward_notifications,
        start_solvency_alert_loop,
        start_gas_float_alert_loop,
        start_payout_backlog_loop,
        start_withdrawal_crawler,
        start_stale_game_sweeper,
        start_arena_loop,
        start_marketing_loop,
        start_redis_recovery_loop,
        start_withdrawal_confirmation_sweeper,
        start_telemetry_maintenance_loop,
        start_player_tracking_loop,
        start_fair_play_screening,
        start_weekly_tournament_loop,
    ]))

    # ── Level Backfill (runs once on every deploy, idempotent) ──────────────
    # Lifts users whose stored level is below the level earned from their XP.
    # Levels are high-watermarks, so spending XP never lowers a level.
    # Formula: level = max(1, floor(xp / XP_PER_LEVEL) + 1) (high-watermark: only up)
    try:
        from app.core.database import AsyncSessionLocal
        from app.models.user import User as UserModel
        from app.services.gamification_service import _xp_to_level
        from sqlalchemy import select as sa_select

        if not engine.url.drivername.startswith("sqlite"):
            # Fetch and process users in batches of 100 to prevent loading everything into memory (OOM safety)
            chunk_size = 100
            offset = 0
            total_fixed = 0
            
            while True:
                async with AsyncSessionLocal() as session:
                    result = await session.execute(
                        sa_select(UserModel).order_by(UserModel.id).offset(offset).limit(chunk_size)
                    )
                    users = result.scalars().all()
                    if not users:
                        break
                    
                    fixed_in_batch = 0
                    for u in users:
                        correct_level = _xp_to_level(u.xp)
                        if correct_level > u.level:
                            u.level = correct_level
                            fixed_in_batch += 1
                            total_fixed += 1
                    
                    if fixed_in_batch:
                        await session.commit()
                
                offset += chunk_size
                if len(users) < chunk_size:
                    break

            if total_fixed > 0:
                logger.info(f"✅ Level backfill complete: corrected {total_fixed} user(s) in batches.")
            else:
                logger.info("✅ Level backfill: all users are already consistent.")
                
            # ── Release v1.7.0 Broadcast Hook (exactly once using Redis) ───────────
            async def run_release_broadcast():
                from app.services.session_manager import SessionManager
                from app.services.telegram_bot import TelegramService
                from telegram import Bot
                import os
                
                # Wait for database backfill to finish and Redis connection to settle
                await asyncio.sleep(5)
                
                session_mgr = SessionManager()
                redis_client = session_mgr.redis
                
                if not redis_client:
                    logger.warning("Redis client not available, skipping v1.7.0 broadcast")
                    return
                    
                try:
                    # Check if already processed
                    already_sent = await redis_client.get("broadcast_sent:v1.7.0")
                    if already_sent:
                        logger.info("v1.7.0 release broadcast already sent. Skipping.")
                        return
                        
                    # Set the key immediately to prevent race conditions during scaling
                    if not await redis_client.set("broadcast_claim:v1.7.0", "reserved", nx=True):
                        return
                    
                    logger.info("Initializing v1.7.0 release broadcast...")
                    bot = TelegramService.application.bot if (TelegramService.application and TelegramService.application.bot) else None
                    if not bot and settings.TELEGRAM_BOT_TOKEN:
                        bot = Bot(token=settings.TELEGRAM_BOT_TOKEN)
                        
                    if not bot:
                        logger.error("Failed to fetch bot client for v1.7.0 broadcast")
                        return
                        
                    bot_user = await bot.get_me()
                    bot_username = bot_user.username
                    
                    # Fetch all users
                    async with AsyncSessionLocal() as session:
                        res = await session.execute(sa_select(UserModel.telegram_id))
                        user_ids = [row[0] for row in res.all() if row[0] is not None]
                        
                    logger.info(f"Broadcasting v1.7.0 update to {len(user_ids)} users...")
                    
                    message_text = (
                        f"👑 <b>FinChess v1.7.0 is Live!</b> 🚀\n\n"
                        f"Grandmasters, we've upgraded the arena for massive action:\n\n"
                        f"• ⚡ <b>Stable Matchmaking:</b> Fortified databases and sockets. Reconnect instantly without interrupting your match if you drop connection.\n"
                        f"• ❓ <b>Settings FAQ:</b> Questions about ELO, deposits, or Premium? We added an expandable FAQ directly in your Settings!\n"
                        f"• 🎯 <b>Clearer Quests:</b> Refined instructions on achievements and daily tasks (like inviting friends) so you know exactly how to claim XP.\n"
                        f"• 🛠️ <b>Performance Tuning:</b> Improved shared game-state protection and recovery.\n\n"
                        f"Test your strategy and climb the leaderboard!\n\n"
                        f"🔗 <b><a href=\"https://t.me/{bot_username}/play\">Play Web3 Chess</a></b>"
                    )
                    
                    image_path = os.path.join(os.path.dirname(__file__), "release_1.7.0.jpg")
                    if not os.path.exists(image_path):
                        logger.error(f"Image not found at path: {image_path}")
                        return
                        
                    sent = 0
                    failed = 0
                    for telegram_id in user_ids:
                        try:
                            with open(image_path, "rb") as photo_file:
                                await bot.send_photo(
                                    chat_id=telegram_id,
                                    photo=photo_file,
                                    caption=message_text,
                                    parse_mode="HTML"
                                )
                            sent += 1
                        except Exception as exc:
                            logger.warning(f"Failed to send startup broadcast to {telegram_id}: {exc}")
                            failed += 1
                        await asyncio.sleep(0.04) # ~25 msgs/sec
                        
                    # Permanently set the sentinel key
                    await redis_client.set("broadcast_sent:v1.7.0", "1")
                    logger.info(f"v1.7.0 broadcast complete. Sent: {sent}, Failed: {failed}")
                    
                except Exception as e:
                    logger.error(f"Error running v1.7.0 broadcast startup task: {e}")
                    
            if settings.SEND_RELEASE_BROADCAST:
                start_background_task(run_release_broadcast())

    except Exception as e:
        logger.error(f"⚠️  Level backfill failed (non-fatal): {e}")
    # ────────────────────────────────────────────────────────────────────────

    yield
    # Shutdown
    from app.services.game_service import GameService
    GameService.shutdown_process_pool()
    await TelegramService.stop_bot()
    for task in list(_background_tasks):
        task.cancel()

def create_application() -> FastAPI:
    application = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        lifespan=lifespan
    )

    application.add_middleware(LoggingMiddleware)
    application.add_middleware(HeadMiddleware)
    application.add_middleware(GZipMiddleware, minimum_size=1000)

    # Inject security headers into all API responses.
    application.add_middleware(SecurityHeadersMiddleware)

    # Raw CORS middleware — added LAST so it wraps everything and executes FIRST.
    # This handles OPTIONS preflights at the ASGI protocol level and injects
    # CORS headers into every response, which cannot be bypassed by any inner
    # middleware, route handler, or mounted sub-application (like Socket.IO).
    application.add_middleware(RawCORSMiddleware)

    @application.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger.error(
            "Unhandled request exception: %s",
            exception_summary(exc),
            exc_info=(type(exc), exc, exc.__traceback__),
        )
        return JSONResponse(
            status_code=500,
            content={"message": "Internal Server Error"},
        )

    # API Routers
    from app.api.v1.endpoints import game, users, webhook, gamification, wallet, admin, arena, telemetry, content, marketplace, public_stats
    application.include_router(arena.router, prefix="/api/v1/arena", tags=["arena"])
    application.include_router(game.router, prefix="/api/v1/game", tags=["game"])
    application.include_router(users.router, prefix="/api/v1/users", tags=["users"])
    application.include_router(webhook.router, prefix="/api/v1/webhook", tags=["webhook"])
    application.include_router(gamification.router, prefix="/api/v1/gamification", tags=["gamification"])
    application.include_router(wallet.router, prefix="/api/v1/wallet", tags=["wallet"])
    application.include_router(admin.router, prefix="/api/v1/admin", tags=["admin"])
    application.include_router(telemetry.router, prefix="/api/v1/telemetry", tags=["telemetry"])
    application.include_router(content.router, prefix="/api/v1/content", tags=["content"])
    application.include_router(marketplace.router, prefix="/api/v1/marketplace", tags=["marketplace"])
    application.include_router(public_stats.router, prefix="/api/v1/public", tags=["public"])

    # Public client logs are intentionally available before app startup, so keep
    # their size, volume, and alerting surface tightly bounded.
    CLIENT_LOG_MAX_REQUEST_BYTES = 16 * 1024
    CLIENT_LOG_MAX_BATCH_ITEMS = 10
    CLIENT_LOG_MAX_MESSAGE_CHARS = 1_800
    CLIENT_LOG_MAX_URL_CHARS = 500
    CLIENT_LOG_ALLOWED_LEVELS = {"INFO", "WARNING", "ERROR"}
    CLIENT_LOG_UNAUTHENTICATED_ERROR_THRESHOLD = 3
    CLIENT_LOG_CORRELATION_WINDOW_SECONDS = 10 * 60

    # Sliding window rate limiter for client-side logs (max 5 requests per minute per trusted identity)
    client_log_limits = {}
    client_error_correlations = {}

    async def check_client_log_rate_limit(ip: str) -> bool:
        import time
        from app.services.session_manager import SessionManager
        session_mgr = SessionManager()
        use_redis = session_mgr.redis and not session_mgr._use_memory
        
        now = time.time()
        
        if use_redis:
            try:
                redis_key = f"rate_limit:client_log:{ip}"
                current_count_str = await session_mgr.redis.get(redis_key)
                if current_count_str:
                    current_count = int(current_count_str)
                    if current_count >= 5:
                        return False
                    await session_mgr.redis.incr(redis_key)
                else:
                    await session_mgr.redis.set(redis_key, "1", ex=60)
                return True
            except Exception:
                pass
                
        # In-memory token bucket fallback
        if ip not in client_log_limits:
            client_log_limits[ip] = (5.0, now)
            return True
            
        tokens, last_refill = client_log_limits[ip]
        elapsed = now - last_refill
        new_tokens = min(5.0, tokens + elapsed * (1.0 / 12.0))
        
        if new_tokens >= 1.0:
            client_log_limits[ip] = (new_tokens - 1.0, now)
            return True
            
        client_log_limits[ip] = (new_tokens, now)
        return False

    def _authenticated_client_log_reporter(request: Request) -> int | None:
        """Return a verified Telegram identity when this early-startup route has one."""
        init_data = request.headers.get("X-Telegram-Init-Data")
        if not init_data:
            return None
        try:
            telegram_user = validate_init_data(init_data)
            telegram_id = telegram_user.get("id")
            return int(telegram_id) if telegram_id else None
        except Exception:
            # This endpoint must remain available while the client is crashing
            # or before Telegram initData has loaded. Invalid data is anonymous,
            # never an authentication failure that could trigger alerts itself.
            return None

    def _validated_client_log_items(data: object) -> list[dict] | None:
        """Validate a small, boring client-log schema before any logging occurs."""
        items = data if isinstance(data, list) else [data] if isinstance(data, dict) else None
        if not items or len(items) > CLIENT_LOG_MAX_BATCH_ITEMS:
            return None

        validated = []
        for item in items:
            if not isinstance(item, dict):
                return None
            level = item.get("level", "INFO")
            message = item.get("message", "")
            url = item.get("url", "")
            if (
                not isinstance(level, str)
                or level.upper() not in CLIENT_LOG_ALLOWED_LEVELS
                or not isinstance(message, str)
                or not message
                or len(message) > CLIENT_LOG_MAX_MESSAGE_CHARS
                or not isinstance(url, str)
                or len(url) > CLIENT_LOG_MAX_URL_CHARS
            ):
                return None
            validated.append({"level": level.upper(), "message": message, "url": url})
        return validated

    async def _should_page_unauthenticated_client_error(message: str, reporter_hash: str) -> bool:
        """Require a client crash to be seen from several identities before paging."""
        fingerprint = hashlib.sha256(message.encode("utf-8")).hexdigest()
        now = time.time()
        session_mgr = None
        try:
            from app.services.session_manager import SessionManager
            session_mgr = SessionManager()
            if session_mgr.redis and not session_mgr._use_memory:
                reporters_key = f"client_log:correlation:{fingerprint}"
                alert_key = f"{reporters_key}:alerted"
                await session_mgr.redis.sadd(reporters_key, reporter_hash)
                await session_mgr.redis.expire(reporters_key, CLIENT_LOG_CORRELATION_WINDOW_SECONDS)
                reporter_count = await session_mgr.redis.scard(reporters_key)
                if reporter_count < CLIENT_LOG_UNAUTHENTICATED_ERROR_THRESHOLD:
                    return False
                # Page once per fingerprint/window after the threshold is met.
                return bool(await session_mgr.redis.set(
                    alert_key,
                    "1",
                    ex=CLIENT_LOG_CORRELATION_WINDOW_SECONDS,
                    nx=True,
                ))
        except Exception:
            pass

        if fingerprint not in client_error_correlations and len(client_error_correlations) >= 500:
            # This is only a best-effort alert-sampling cache. Resetting it is
            # safe (it can suppress a page, never create one) and bounds memory
            # under a flood of unique unauthenticated messages.
            client_error_correlations.clear()
        reporters, alerted_at = client_error_correlations.get(fingerprint, ({}, 0.0))
        reporters = {
            reporter: seen_at
            for reporter, seen_at in reporters.items()
            if now - seen_at < CLIENT_LOG_CORRELATION_WINDOW_SECONDS
        }
        reporters[reporter_hash] = now

        should_page = (
            len(reporters) >= CLIENT_LOG_UNAUTHENTICATED_ERROR_THRESHOLD
            and now - alerted_at >= CLIENT_LOG_CORRELATION_WINDOW_SECONDS
        )
        client_error_correlations[fingerprint] = (reporters, now if should_page else alerted_at)
        return should_page

    # Dedicated logger for client-reported errors. It is NOT in the
    # TelegramAlertHandler ignore-list, so ERROR records here are fingerprinted,
    # rate-limited, and forwarded to admins on Telegram — the same path backend
    # errors already use. This is what turns a frontend crash from "printed to a
    # log nobody reads" into an actual notification.
    client_logger = logging.getLogger("app.client")

    # The frontend prefixes crash reports with their capture point (see
    # reportClientError callers in frontend/src). Translate those raw tags
    # into named failure categories so alerts say what actually broke.
    CLIENT_ERROR_SOURCES = {
        "render": "Render Crash (React page error boundary)",
        "global": "App-Shell Crash (global error boundary)",
        "window.onerror": "Uncaught Exception (event handler / timer)",
        "unhandledrejection": "Unhandled Promise Rejection (async)",
    }

    async def _handle_client_log_item(item: dict, reporter_hash: str, authenticated: bool):
        lvl = item["level"]
        msg = item["message"]
        # Optional context the frontend may attach to crash reports.
        url = item["url"]
        context = f" | page={url}" if url else ""

        # Attribute the error to its capture point when the frontend tagged it.
        # NOTE: keep the label on the same line as the error message — alert
        # fingerprinting dedupes on the first line, so a label-only first line
        # would throttle DIFFERENT errors of the same category as duplicates.
        source_match = re.match(r"^\[([\w.]+)\]\s*(.*)", msg, re.DOTALL)
        if source_match and source_match.group(1) in CLIENT_ERROR_SOURCES:
            label = CLIENT_ERROR_SOURCES[source_match.group(1)]
            msg = f"{label} — {source_match.group(2)}"

        if lvl == "ERROR":
            if authenticated:
                # Authenticated clients can immediately report actionable crashes.
                client_logger.error(f"[CLIENT ERROR] {msg}{context}")
            elif await _should_page_unauthenticated_client_error(msg, reporter_hash):
                client_logger.error(f"[CLIENT ERROR] Correlated unauthenticated crash: {msg}{context}")
            else:
                # Keep raw startup failures out of pager alerts until independent
                # clients corroborate the same fingerprint.
                client_logger.warning(f"[CLIENT ERROR UNSAMPLED] {msg}{context}")
        else:
            log_method = {
                "WARNING": client_logger.warning,
            }.get(lvl, client_logger.info)
            log_method("[CLIENT %s] %s%s", lvl, msg, context)

    @application.post("/api/v1/client-log")
    async def client_log(request: Request):
        from fastapi.responses import JSONResponse

        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > CLIENT_LOG_MAX_REQUEST_BYTES:
                    return JSONResponse(status_code=413, content={"status": "error", "detail": "Payload too large."})
            except ValueError:
                return JSONResponse(status_code=400, content={"status": "error", "detail": "Invalid content length."})

        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > CLIENT_LOG_MAX_REQUEST_BYTES:
                return JSONResponse(status_code=413, content={"status": "error", "detail": "Payload too large."})

        try:
            items = _validated_client_log_items(json.loads(body))
        except (UnicodeDecodeError, json.JSONDecodeError):
            items = None
        if items is None:
            return JSONResponse(status_code=422, content={"status": "error", "detail": "Invalid client log payload."})

        # Use the centralized SEC-02 trusted-proxy boundary. Raw addresses are
        # immediately salted/hashed and never written to logs or durable storage.
        ip_hash = hash_ip(extract_client_ip_from_request(request)) or "unknown"
        authenticated_reporter = _authenticated_client_log_reporter(request)
        reporter_hash = hash_ip(f"telegram:{authenticated_reporter}") if authenticated_reporter else ip_hash
        if not await check_client_log_rate_limit(reporter_hash):
            return JSONResponse(
                status_code=429,
                content={"status": "error", "detail": "Rate limit exceeded. Please slow down."}
            )

        for item in items:
            await _handle_client_log_item(item, reporter_hash, authenticated_reporter is not None)
        return {"status": "logged"}

    @application.get("/version")
    async def get_version():
        return {"version": settings.VERSION, "status": "deployed"}

    from app.core.coordination import SharedStateUnavailable

    @application.exception_handler(SharedStateUnavailable)
    async def shared_storage_unavailable(request, exc):
        return JSONResponse(status_code=503, content={"detail": "Game service temporarily unavailable. Please retry."}, headers={"Retry-After": "3"})

    @application.get("/health")
    @application.head("/health")
    @application.get("/api/v1/health")
    @application.head("/api/v1/health")
    @application.get("/api/health")
    @application.head("/api/health")
    async def health_check():
        # 1. Check Database
        try:
            from app.core.database import AsyncSessionLocal
            from sqlalchemy import text
            async with AsyncSessionLocal() as session:
                await session.execute(text("SELECT 1"))
        except Exception as db_err:
            logger.error(f"Health Check Database Failure: {db_err}")
            return JSONResponse(
                status_code=500,
                content={"status": "unhealthy", "detail": "Database unavailable"}
            )

        # 2. Check Redis
        try:
            from app.services.session_manager import SessionManager
            session_mgr = SessionManager()
            if session_mgr._use_memory or session_mgr.redis is None:
                raise RuntimeError("Shared storage unavailable")
            await session_mgr.redis.ping()
        except Exception as redis_err:
            logger.error(f"Health Check Redis Failure: {redis_err}")
            return JSONResponse(
                status_code=500,
                content={"status": "unhealthy", "detail": "Shared storage unavailable"}
            )

        return {"status": "ok", "version": settings.VERSION}

    # API Fallback Route (To return JSON 404 instead of falling through to Socket.IO mount at '/')
    @application.api_route("/api/{path_name:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"])
    async def api_catch_all(path_name: str):
        return JSONResponse(
            status_code=404,
            content={"detail": "Not Found"}
        )

    # Note: Socket.IO is NOT mounted here as a sub-application.
    # Instead, the FastAPI app is wrapped with socketio.ASGIApp at the
    # module level below, so Socket.IO handles /socket.io/* paths and
    # FastAPI handles all other paths. This avoids 405 errors caused by
    # Socket.IO's ASGI app rejecting non-Socket.IO requests at "/".

    # Static Frontend Serving (Unified Monolith)
    # We check if the 'static_frontend' directory exists (created by Docker)
    static_dir = "static_frontend"
    if os.path.isdir(static_dir):
        # Cache policy:
        #  - /_next/static assets are content-hashed -> safe to cache forever.
        #  - HTML documents must ALWAYS be revalidated. Telegram's in-app WebView
        #    (WKWebView on iOS in particular) heuristically caches responses that
        #    have no Cache-Control header, so without "no-cache" users keep getting
        #    a stale build (e.g. the missing-bottom-navbar bug) long after a deploy.
        HTML_NO_CACHE = {"Cache-Control": "no-cache, must-revalidate"}

        # Mount assets (Next.js config usually puts them in _next)
        application.mount("/_next", StaticFiles(directory=f"{static_dir}/_next"), name="next-assets")

        @application.middleware("http")
        async def static_cache_headers(request: Request, call_next):
            response = await call_next(request)
            if request.url.path.startswith("/_next/static/"):
                response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
            return response

        # SPA Catch-All
        # We need a custom route logic to fallback to index.html for unknown routes (like /game/123)
        @application.exception_handler(404)
        async def custom_404_handler(request: Request, exc: Exception):
            if request.url.path.startswith("/api/"):
                return JSONResponse(
                    status_code=404,
                    content={"detail": getattr(exc, "detail", "Not Found")}
                )
            return FileResponse(f"{static_dir}/index.html", headers=HTML_NO_CACHE)

        # Serve tonconnect-manifest dynamically to guarantee that the manifest url
        # matches the requesting origin exactly (required by TON Connect for safety).
        @application.get("/tonconnect-manifest.json")
        @application.get("/tonconnect-manifest-v2.json")
        async def serve_tonconnect_manifest(request: Request):
            base_url = str(request.base_url).rstrip("/")
            x_forwarded_proto = request.headers.get("x-forwarded-proto")
            if x_forwarded_proto == "https" and base_url.startswith("http://"):
                base_url = base_url.replace("http://", "https://", 1)
                
            manifest_data = {
                "url": base_url,
                "name": "FinChess Protocol",
                "iconUrl": f"{base_url}/icon.png",
                "termsOfUseUrl": f"{base_url}/terms",
                "privacyPolicyUrl": f"{base_url}/privacy"
            }
            return JSONResponse(content=manifest_data)

        @application.get("/{full_path:path}")
        async def serve_frontend(full_path: str):
            # Exclude api and socket paths from fallback serving
            if full_path.startswith("api/") or full_path == "api" or full_path.startswith("socket.io"):
                return JSONResponse(
                    status_code=404,
                    content={"detail": "Not Found"}
                )

            # 1. Exact file match
            potential_file = f"{static_dir}/{full_path}"
            if await anyio.Path(potential_file).is_file():
                headers = HTML_NO_CACHE if potential_file.endswith(".html") else None
                return FileResponse(potential_file, headers=headers)

            # 2. HTML file match (clean URLs)
            # e.g. /en/home -> /en/home.html
            potential_html = f"{static_dir}/{full_path}.html"
            if await anyio.Path(potential_html).is_file():
                return FileResponse(potential_html, headers=HTML_NO_CACHE)

            # 3. Directory index match
            # e.g. /en/home -> /en/home/index.html
            potential_index = f"{static_dir}/{full_path}/index.html"
            if await anyio.Path(potential_index).is_file():
                return FileResponse(potential_index, headers=HTML_NO_CACHE)

            # 4. Fallback to SPA root (for client-side routing if static file not found)
            return FileResponse(f"{static_dir}/index.html", headers=HTML_NO_CACHE)

    return application

_fastapi_app = create_application()

# Wrap FastAPI with Socket.IO ASGI app.
# socketio.ASGIApp routes /socket.io/* to the Socket.IO server and
# delegates all other requests to the FastAPI application.
app = DisconnectSafeSocketIOASGIApp(socketio_server=sio, other_asgi_app=_fastapi_app)

# Expose dependency_overrides on the wrapper so that tests can override
# dependencies the same way they do on a plain FastAPI app.
app.dependency_overrides = _fastapi_app.dependency_overrides  # type: ignore[attr-defined]
