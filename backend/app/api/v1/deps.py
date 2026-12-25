import hmac
import os
import time
from fastapi import Header, HTTPException, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.crud import user as user_crud
from app.models.user import User
from app.core.security import validate_init_data, extract_client_ip_from_request, hash_ip
from typing import Optional

_photo_checked_cache = set()

# ---------------------------------------------------------------------------
# IP-keyed failed-auth throttle (roadmap 2b)
#
# The per-user rate_limit() below cannot guard the auth VALIDATION step itself:
# it depends on get_current_user, so there is no trusted identity to key on
# before login. This throttle keys on a salted hash of the client IP and counts
# ONLY FAILED validations, so legitimate users — even many sharing one NAT /
# carrier IP — are never throttled, while an attacker spraying forged/guessed
# initData (brute-force, token-generation, or HMAC-DoS) trips the limit quickly
# and gets 429s (HTTP) / rejected sockets. Redis-backed with an in-memory
# fallback, and fail-open on infra errors so a Redis hiccup never blocks auth.
# ---------------------------------------------------------------------------
AUTH_FAIL_LIMIT = 20
AUTH_FAIL_WINDOW = 60  # seconds
_auth_fail_memory: dict = {}


async def auth_ip_is_blocked(ip_hash: Optional[str]) -> bool:
    if not ip_hash:
        return False
    key = f"authfail:{ip_hash}"
    try:
        from app.services.session_manager import SessionManager
        sm = SessionManager()
        if sm.redis and not sm._use_memory:
            val = await sm.redis.get(key)
            return bool(val) and int(val) >= AUTH_FAIL_LIMIT
    except Exception:
        pass
    now = time.time()
    hist = [t for t in _auth_fail_memory.get(key, []) if now - t < AUTH_FAIL_WINDOW]
    _auth_fail_memory[key] = hist
    return len(hist) >= AUTH_FAIL_LIMIT


async def register_auth_failure(ip_hash: Optional[str]) -> None:
    if not ip_hash:
        return
    key = f"authfail:{ip_hash}"
    try:
        from app.services.session_manager import SessionManager
        sm = SessionManager()
        if sm.redis and not sm._use_memory:
            count = await sm.redis.incr(key)
            if count == 1:
                await sm.redis.expire(key, AUTH_FAIL_WINDOW)
            return
    except Exception:
        pass
    _auth_fail_memory.setdefault(key, []).append(time.time())

async def get_current_user(
    request: Request,
    x_telegram_init_data: Optional[str] = Header(None, alias="X-Telegram-Init-Data"),
    # Keep legacy header for backward compat during migration? Or strict fail?
    # Strict fail is safer for Phase 1.
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Dependency to get the current user by validating the Telegram InitData.
    """
    ip_hash = hash_ip(extract_client_ip_from_request(request))

    if not x_telegram_init_data:
        from app.core.config import get_settings
        settings = get_settings()
        if settings.TESTING or settings.ENV == "development":
            user_id = 123456789
            user = await user_crud.get_user_by_telegram_id(db, user_id)
            if not user:
                user = await user_crud.create_user(
                    db,
                    user_id,
                    "Protagonist",
                    username="Protagonist"
                )
            return user
        # A MISSING header is not a credential-forgery attempt, so it must not count
        # toward the throttle below. It is the normal state of any signed-out visitor
        # and — until the cold-start gate in the frontend's lib/telegramAuth.ts — of a
        # legitimate Mini App during the window before telegram-web-app.js has loaded.
        # Counting it broke this throttle's whole invariant that "legitimate users, even
        # many sharing one NAT / carrier IP, are never throttled": a handful of cold app
        # launches from one Wi-Fi escalated into 429s for everyone behind it. Only a
        # request that actually PRESENTS bad credentials is evidence of an attack, and
        # that case is still counted below.
        raise HTTPException(
            status_code=401,
            detail="X-Telegram-Init-Data header missing"
        )

    # 2b: block IPs with too many recent failed auth attempts before doing the
    # (relatively expensive) HMAC validation + DB lookup below.
    if await auth_ip_is_blocked(ip_hash):
        raise HTTPException(status_code=429, detail="Too many authentication attempts. Please slow down.")

    # 1. Validate Signature & Extract Data
    try:
        telegram_user = validate_init_data(x_telegram_init_data)
        user_id = telegram_user.get("id")
    except Exception as e:
        from app.core.config import get_settings
        settings = get_settings()
        if settings.TESTING or settings.ENV == "development":
            from app.core.security import parse_init_data_unverified
            telegram_user = parse_init_data_unverified(x_telegram_init_data)
            user_id = telegram_user.get("id")
            if not user_id:
                telegram_user = {"id": 123456789, "first_name": "Protagonist", "username": "Protagonist"}
                user_id = 123456789
        else:
            await register_auth_failure(ip_hash)
            raise HTTPException(status_code=401, detail=f"Invalid signature: {str(e)}")

    
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid user data")

    # 2. Get or Create DB User
    user = await user_crud.get_user_by_telegram_id(db, user_id)
    
    local_photo_url = f"/api/v1/users/avatar/{user_id}"

    if not user:
        # Auto-register. The hashed signup IP powers the Sybil guards:
        # same-IP referral attribution is refused, and signup clusters alert.
        user = await user_crud.create_user(
            db,
            user_id,
            telegram_user.get("first_name", f"User_{user_id}"),
            last_name=telegram_user.get("last_name"),
            username=telegram_user.get("username"),
            photo_url=local_photo_url,
            signup_ip_hash=ip_hash
        )

        from app.services.sybil_guard import note_signup
        await note_signup(db, ip_hash)

        start_param = telegram_user.get("start_param")
        if start_param and start_param.startswith("go_"):
            from app.services.player_tracking import resolve_launch, attribute_launch
            launch = await resolve_launch(db, start_param[3:])
            if launch:
                await attribute_launch(db, user, launch)
                await db.commit()
        if start_param and start_param.startswith("mk_"):
            from app.services.player_tracking import attribute_marketing
            if await attribute_marketing(db, user, start_param):
                await db.commit()
        elif start_param and not start_param.startswith("go_"):
            code = start_param
            if code.startswith("ref_"):
                code = code[4:]
            try:
                from app.services.gamification_service import GamificationService
                await GamificationService.process_referral(db, user, code)
            except Exception as e:
                print(f"Error processing referral for user {user_id}: {e}")
    else:
        # Sync profile information if different
        updated = False
        first_name = telegram_user.get("first_name")
        last_name = telegram_user.get("last_name")
        username = telegram_user.get("username")
        
        if not user.photo_url:
            user.photo_url = local_photo_url
            updated = True
        if first_name and user.first_name != first_name:
            user.first_name = first_name
            updated = True
        if last_name and user.last_name != last_name:
            user.last_name = last_name
            updated = True
        if username and user.username != username:
            user.username = username
            updated = True
            
        if updated:
            db.add(user)
            await db.commit()
            await db.refresh(user)
        
    # Recover a signed launch when a player later opens the ordinary bot menu.
    # Only /users/sync captures it; repeated API calls cannot re-open a dismissal.
    if request.url.path.endswith('/users/sync') and telegram_user.get('start_param'):
        from urllib.parse import parse_qsl
        from app.services.friend_invites import remember_launch
        source_time = int(dict(parse_qsl(x_telegram_init_data or '')).get('auth_date', '0')) * 1000000
        await remember_launch(db, user, telegram_user['start_param'], version=source_time)
        await db.commit()

    # 3. Self-healing premium status sync
    if user.is_premium and user.premium_expires_at:
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        if user.premium_expires_at < now:
            user.is_premium = False
            user.premium_tier = None
            db.add(user)
            await db.commit()
            await db.refresh(user)

    return user


async def get_current_telegram_id(
    request: Request,
    x_telegram_init_data: Optional[str] = Header(None, alias="X-Telegram-Init-Data")
) -> int:
    """
    Dependency to get the current user's Telegram ID without holding a database session.
    """
    ip_hash = hash_ip(extract_client_ip_from_request(request))

    if not x_telegram_init_data:
        from app.core.config import get_settings
        settings = get_settings()
        if settings.TESTING or settings.ENV == "development":
            return 123456789
        raise HTTPException(
            status_code=401,
            detail="X-Telegram-Init-Data header missing"
        )

    if await auth_ip_is_blocked(ip_hash):
        raise HTTPException(status_code=429, detail="Too many authentication attempts. Please slow down.")

    try:
        telegram_user = validate_init_data(x_telegram_init_data)
        user_id = telegram_user.get("id")
    except Exception as e:
        from app.core.config import get_settings
        settings = get_settings()
        if settings.TESTING or settings.ENV == "development":
            from app.core.security import parse_init_data_unverified
            telegram_user = parse_init_data_unverified(x_telegram_init_data)
            user_id = telegram_user.get("id")
            if not user_id:
                user_id = 123456789
        else:
            await register_auth_failure(ip_hash)
            raise HTTPException(status_code=401, detail=f"Invalid signature: {str(e)}")

    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid user data")
        
    return user_id


# ---------------------------------------------------------------------------
# Admin authentication
# ---------------------------------------------------------------------------

async def get_admin_user(current_user: User = Depends(get_current_user)) -> User:
    """
    Dependency that extends get_current_user by asserting that the authenticated
    user is one of the designated admin accounts.  Returns 403 for everyone else.
    """
    from app.core.config import get_settings
    if current_user.telegram_id not in get_settings().admin_telegram_ids:
        raise HTTPException(
            status_code=403,
            detail="Access denied: admin privileges required"
        )
    return current_user


METRICS_READ_TOKEN_MIN_LEN = 24


async def get_admin_or_metrics_reader(
    request: Request,
    x_metrics_token: Optional[str] = Header(None, alias="X-Metrics-Token"),
    x_admin_token: Optional[str] = Header(None, alias="X-Admin-Token"),
    authorization: Optional[str] = Header(None, alias="Authorization"),
    x_telegram_init_data: Optional[str] = Header(None, alias="X-Telegram-Init-Data"),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """
    Read-only authentication dependency scoped strictly to GET /admin/player-metrics.
    Accepts either a configured METRICS_READ_TOKEN (>= 24 chars, constant-time compared)
    or a normal Telegram Mini App admin session.
    """
    has_token_header = any(
        h is not None and h.strip() != ""
        for h in (x_metrics_token, x_admin_token, authorization)
    )
    if has_token_header and not x_telegram_init_data:
        ip_hash = hash_ip(extract_client_ip_from_request(request))
        if await auth_ip_is_blocked(ip_hash):
            raise HTTPException(
                status_code=429,
                detail="Too many authentication attempts. Please slow down.",
            )

        candidate = ""
        if x_metrics_token and x_metrics_token.strip():
            candidate = x_metrics_token.strip()
        elif x_admin_token and x_admin_token.strip():
            candidate = x_admin_token.strip()
        elif authorization and authorization.strip():
            parts = authorization.strip().split(None, 1)
            if len(parts) == 2 and parts[0].lower() == "bearer":
                candidate = parts[1].strip()

        from app.core.config import get_settings
        raw_expected = os.getenv("METRICS_READ_TOKEN")
        if raw_expected is None:
            raw_expected = get_settings().METRICS_READ_TOKEN
        expected = (raw_expected or "").strip().strip('"').strip("'")

        if (
            len(expected) >= METRICS_READ_TOKEN_MIN_LEN
            and candidate
            and hmac.compare_digest(candidate.encode("utf-8"), expected.encode("utf-8"))
        ):
            return None

        await register_auth_failure(ip_hash)
        raise HTTPException(
            status_code=401,
            detail="Invalid or unconfigured metrics token",
        )

    current_user = await get_current_user(
        request=request,
        x_telegram_init_data=x_telegram_init_data,
        db=db,
    )
    return await get_admin_user(current_user)


# ---------------------------------------------------------------------------
# Rate limiting
# ---------------------------------------------------------------------------

_rate_limits = {}

def rate_limit(limit: int, window: int):
    """
    FastAPI dependency for rate limiting by user and endpoint path.
    """
    from fastapi import Request
    
    async def check_rate_limit(
        request: Request,
        current_user: User = Depends(get_current_user)
    ):
        import time
        user_key = f"rl:{current_user.telegram_id}:{request.url.path}"
        now = time.time()
        
        # Try to use Redis from SessionManager
        from app.services.session_manager import SessionManager
        session_mgr = SessionManager()
        use_redis = session_mgr.redis and not session_mgr._use_memory
        
        if use_redis:
            try:
                val = await session_mgr.redis.incr(user_key)
                if val == 1:
                    await session_mgr.redis.expire(user_key, window)
                if val > limit:
                    raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
                return
            except HTTPException:
                raise
            except Exception as e:
                import logging
                logger = logging.getLogger(__name__)
                logger.warning(f"Redis rate limit check failed: {e}. Falling back to memory.")
                pass
                
        # In-memory fallback
        history = _rate_limits.get(user_key, [])
        history = [t for t in history if now - t < window]
        
        if len(history) >= limit:
            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
            
        history.append(now)
        _rate_limits[user_key] = history
        
    return check_rate_limit


def ip_rate_limit(limit: int, window: int):
    """
    FastAPI dependency for rate limiting by hashed client IP.
    """
    async def check_ip_rate_limit(request: Request):
        ip = extract_client_ip_from_request(request)
        if not ip:
            return
        
        ip_h = hash_ip(ip)
        key = f"rl:ip:{ip_h}:{request.url.path}"
        now = time.time()
        
        from app.services.session_manager import SessionManager
        session_mgr = SessionManager()
        use_redis = session_mgr.redis and not session_mgr._use_memory

        if use_redis:
            try:
                val = await session_mgr.redis.incr(key)
                if val == 1:
                    await session_mgr.redis.expire(key, window)
                if val > limit:
                    raise HTTPException(status_code=429, detail="Too many requests from this IP. Please try again later.")
                return
            except HTTPException:
                raise
            except Exception as e:
                import logging
                logger = logging.getLogger(__name__)
                logger.warning(f"Redis IP rate limit check failed: {e}. Falling back to memory.")
                pass

        # In-memory fallback
        history = _rate_limits.get(key, [])
        history = [t for t in history if now - t < window]
        
        if len(history) >= limit:
            raise HTTPException(status_code=429, detail="Too many requests from this IP. Please try again later.")
            
        history.append(now)
        _rate_limits[key] = history

    return check_ip_rate_limit
