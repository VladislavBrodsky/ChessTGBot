import os
import logging
from pydantic_settings import BaseSettings
from functools import lru_cache


logger = logging.getLogger(__name__)

# These IDs are deliberately available only to local development and tests so
# existing fixtures can exercise admin routes without production identities.
_LOCAL_ADMIN_TELEGRAM_IDS = {1016749901, 716720099}

class Settings(BaseSettings):
    ENV: str = "production"
    TESTING: bool = False
    
    PROJECT_NAME: str = "Chess Mini App"
    VERSION: str = "1.7.3"
    API_V1_STR: str = "/api/v1"
    
    # CORS exact-origin allowlist
    # NOTE: The effective CORS policy is enforced by RawCORSMiddleware in
    # app/main.py, which uses an explicit allowlist and never emits a "*" origin.
    # This list is retained for reference/tooling only. Do NOT add "*" here — if
    # this ever gets wired to a credentialed CORSMiddleware, a wildcard origin
    # with credentials would be a serious vulnerability.
    CORS_ALLOWED_ORIGINS: str = os.getenv(
        "CORS_ALLOWED_ORIGINS",
        ",".join([
            "https://chesstgbot-frontend-production.up.railway.app",
            "https://chesstgbot-backend-production.up.railway.app",
            "https://app.web3chess.online",
            "https://web3chess.online",
            "https://www.web3chess.online",
            "https://web.telegram.org",
            "https://telegram.org",
        ]),
    )

    # Daily Arena: start time (UTC "HH:MM") and window length in minutes
    # Four daily arena windows, 6h apart, so every region gets one landing in
    # its local prime hours. Each user is notified for only ONE of them (their
    # best-fit slot) — see app.services.arena_targeting.
    ARENA_START_UTC: str = "02:00, 08:00, 14:00, 20:00"
    ARENA_DURATION_MINUTES: int = 30

    # Database
    # Default to localhost for dev, but in production (Railways) this MUST be set via env vars.
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost/chess_db"
    DATABASE_READ_URL: str | None = None
    
    # DB Pooling (defaults tuned for Railway Postgres connection limits; override via env)
    DB_POOL_SIZE: int = int(os.getenv("DB_POOL_SIZE") or "10")
    DB_MAX_OVERFLOW: int = int(os.getenv("DB_MAX_OVERFLOW") or "20")
    DB_POOL_TIMEOUT_SECONDS: float = 5.0
    DB_CONNECT_TIMEOUT_SECONDS: float = float(os.getenv("DB_CONNECT_TIMEOUT_SECONDS") or "10.0")
    DB_COMMAND_TIMEOUT_SECONDS: float = float(os.getenv("DB_COMMAND_TIMEOUT_SECONDS") or "60.0")

    # Raw events support debugging; daily aggregates remain available for trends.
    TELEMETRY_RAW_RETENTION_DAYS: int = int(os.getenv("TELEMETRY_RAW_RETENTION_DAYS", "30"))
    TELEMETRY_MAINTENANCE_HOUR_UTC: int = int(os.getenv("TELEMETRY_MAINTENANCE_HOUR_UTC", "2"))

    # Redis
    # Default to localhost for dev. In production, use REDIS_URL environment variable.
    REDIS_URL: str = "redis://localhost:6379/0"
    # Temporary single-replica migration switch for already-open older clients.
    SOCKET_LEGACY_POLLING_ENABLED: bool = False

    # Telegram
    TELEGRAM_BOT_TOKEN: str = (os.getenv("TELEGRAM_BOT_TOKEN") or os.getenv("BOT_TOKEN") or "").strip().strip('"').strip("'")
    TELEGRAM_BOT_USERNAME: str = os.getenv("TELEGRAM_BOT_USERNAME") or "chess_matbot"
    # First Three is live after both services were deployed and verified.
    # Set false to pause new entries; existing entrants retain claim rights.
    ENGAGEMENT_CAMPAIGN_ENABLED: bool = True
    # Weekly 1000 GRAM tournament. Weeks before the first Monday never settle,
    # so deploying it can never pay out a week nobody was told about.
    WEEKLY_TOURNAMENT_ENABLED: bool = True
    WEEKLY_TOURNAMENT_FIRST_WEEK: str = "2026-11-30"
    SEND_RELEASE_BROADCAST: bool = False
    ADMIN_TELEGRAM_IDS: str | None = None
    ADMIN_TELEGRAM_ID: int = int(os.getenv("ADMIN_TELEGRAM_ID") or "0")
    PAYOUT_MNEMONIC: str = os.getenv("PAYOUT_MNEMONIC") or ""
    # Production withdrawals are opt-in. Development and tests can use the
    # deterministic mock path, but a production process must never do so.
    PAYOUTS_ENABLED: bool = (os.getenv("PAYOUTS_ENABLED", "false").lower() == "true")

    @property
    def is_development_or_testing(self) -> bool:
        return self.TESTING or self.ENV.strip().lower() in {"development", "dev", "test"}

    @property
    def admin_telegram_ids(self) -> set[int]:
        ids, _ = self._configured_admin_telegram_ids()
        if not ids and self.is_development_or_testing:
            return set(_LOCAL_ADMIN_TELEGRAM_IDS)
        return ids

    def _configured_admin_telegram_ids(self) -> tuple[set[int], str | None]:
        """Parse explicitly configured admin IDs without ever granting a fallback."""
        ids: set[int] = set()
        raw = os.getenv("ADMIN_TELEGRAM_IDS")
        if raw is None:
            raw = self.ADMIN_TELEGRAM_IDS
        legacy = os.getenv("ADMIN_TELEGRAM_ID")
        if legacy is None and self.ADMIN_TELEGRAM_ID:
            legacy = str(self.ADMIN_TELEGRAM_ID)

        if raw is not None:
            entries = [part.strip() for part in raw.split(",")]
            if not entries or any(not entry or not entry.isdigit() or int(entry) <= 0 for entry in entries):
                return set(), "malformed ADMIN_TELEGRAM_IDS"
            ids.update(int(entry) for entry in entries)

        if legacy is not None and legacy.strip():
            legacy_value = legacy.strip()
            if not legacy_value.isdigit() or int(legacy_value) <= 0:
                return set(), "malformed ADMIN_TELEGRAM_ID"
            ids.add(int(legacy_value))

        if not ids:
            return set(), "missing ADMIN_TELEGRAM_IDS"
        return ids, None

    @property
    def admin_telegram_ids_configuration_error(self) -> str | None:
        """Return a non-sensitive production configuration failure reason."""
        _, error = self._configured_admin_telegram_ids()
        return error

    # Security
    # In production, this MUST be set as an environment variable.
    SECRET_KEY: str = ""
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8 # 8 days
    # Railway routes public traffic through its edge before it reaches a
    # service.  Its documented proxy range is 100.0.0.0/8; this setting exists
    # so a future ingress can be added explicitly rather than trusting headers
    # from every direct client.
    TRUSTED_PROXY_CIDRS: str = os.getenv("TRUSTED_PROXY_CIDRS", "100.0.0.0/8")
    # Optional read-only bearer token (>=24 chars) scoped strictly to GET /api/v1/admin/player-metrics
    # for marketing/CMO KPI ingestion without exposing full admin write endpoints.
    METRICS_READ_TOKEN: str | None = os.getenv("METRICS_READ_TOKEN")

    # Frontend WebApp URL (Mini App client)
    WEBAPP_URL: str = os.getenv("WEBAPP_URL", "https://app.web3chess.online")
    BACKEND_URL: str = os.getenv("BACKEND_URL", "https://api.web3chess.online")

    # Payments
    STRIPE_SECRET_KEY: str | None = os.getenv("STRIPE_SECRET_KEY")
    STRIPE_WEBHOOK_SECRET: str | None = os.getenv("STRIPE_WEBHOOK_SECRET")
    STRIPE_MONTHLY_PRICE_ID: str = os.getenv("STRIPE_MONTHLY_PRICE_ID") or "price_1TsCQ1CE6UUeabcxHwGAPE2t"
    STRIPE_ANNUAL_PRICE_ID: str = os.getenv("STRIPE_ANNUAL_PRICE_ID") or "price_1TsGpMCE6UUeabcxh0AT9DMR"
    TON_API_KEY: str | None = os.getenv("TON_API_KEY")
    TON_CONSOLE_TOKEN: str | None = os.getenv("TON_CONSOLE_TOKEN")

    # Solvency alerting (see app/services/solvency_service.py).
    # OFF by default: the on-chain figure counts USDT only while the custody
    # wallet may hold other assets, so validate GET /admin/solvency against
    # reality before enabling autonomous alerts. When enabled, an alert fires
    # only after the USDT deficit exceeds the buffer for several consecutive
    # checks (sustained), so a transient dip or a TonAPI hiccup never triggers it.
    SOLVENCY_ALERTS_ENABLED: bool = True
    SOLVENCY_DEFICIT_BUFFER_CENTS: int = 5000          # $50 tolerance before a deficit counts
    SOLVENCY_CHECK_INTERVAL_SECONDS: int = 3600        # check hourly
    SOLVENCY_SUSTAINED_CHECKS: int = 3                 # consecutive deficits required to alert

    # Gas-float alerting. USDT payouts are jetton transfers that each burn ~0.05
    # TON of gas from the master wallet. If its native TON balance runs low,
    # withdrawals start failing (each failure already alerts + refunds the user).
    # This is a PROACTIVE early warning so the float can be topped up first.
    # Opt-in for consistency; strongly recommended once MASTER_WALLET is verified.
    GAS_FLOAT_ALERTS_ENABLED: bool = True
    GAS_FLOAT_MIN_TON: float = 2.0                     # warn when master TON balance drops below this
    GAS_FLOAT_CHECK_INTERVAL_SECONDS: int = 3600       # check hourly

    # Withdrawal velocity controls. Payouts are instant + irreversible from the
    # hot wallet, so a stolen session could otherwise drain a balance in one shot.
    # A rolling-24h per-user cap bounds the blast radius; withdrawals at/above the
    # review threshold are held for manual admin approval instead of auto-paid.
    WITHDRAWAL_DAILY_CAP_CENTS: int = 100000            # $1,000 per user per rolling 24h
    WITHDRAWAL_REVIEW_THRESHOLD_CENTS: int = 50000      # hold withdrawals >= $500 for admin review
    WITHDRAWAL_FEE_CENTS: int = int(os.getenv("WITHDRAWAL_FEE_CENTS", "150"))  # $1.50 flat fee per withdrawal

    # Per-withdrawal owner confirmation (second factor). Below-review-threshold
    # withdrawals are debited and HELD until the owner taps Confirm on a bot DM
    # (a stolen initData session can call the API, but cannot press an inline
    # button in the victim's private bot chat). Unconfirmed requests refund
    # after the TTL. Requires TELEGRAM_BOT_TOKEN — without a bot configured
    # (dev/tests) the legacy auto-pay path is used.
    WITHDRAWAL_CONFIRMATION_ENABLED: bool = (os.getenv("WITHDRAWAL_CONFIRMATION_ENABLED", "true").lower() != "false")
    WITHDRAWAL_CONFIRMATION_TTL_SECONDS: int = int(os.getenv("WITHDRAWAL_CONFIRMATION_TTL_SECONDS", "1800"))

    @property
    def payout_configuration_error(self) -> str | None:
        """Return a non-secret reason a real payout configuration is invalid."""
        words = [word for word in self.PAYOUT_MNEMONIC.strip().split() if word]
        if len(words) not in (12, 24):
            return "invalid_payout_mnemonic"
        if not self.MASTER_WALLET_ADDRESS:
            return "missing_master_wallet_address"
        if not self.USDT_MASTER:
            return "missing_usdt_master_address"
        return None

    # Sybil / account-farming resistance. Referral signup bonuses mint real
    # USDT balance, so they are the farmable surface:
    # - a referrer banks at most N signup bonuses per rolling 24h (excess
    #   unlocks later, it is deferred rather than forfeited);
    # - the recruit's 3 milestone games only count when they had enough moves
    #   to be real games (instant resigns don't qualify);
    # - accounts created from the same IP as their referrer get no referral
    #   attribution at all;
    # - N+ signups from one IP within 24h alert the Security system.
    REFERRAL_SIGNUP_BONUS_DAILY_CAP: int = int(os.getenv("REFERRAL_SIGNUP_BONUS_DAILY_CAP", "5"))
    REFERRAL_MILESTONE_MIN_MOVES: int = int(os.getenv("REFERRAL_MILESTONE_MIN_MOVES", "10"))
    SIGNUP_IP_CLUSTER_ALERT_THRESHOLD: int = int(os.getenv("SIGNUP_IP_CLUSTER_ALERT_THRESHOLD", "5"))

    # Gas grants (deposit "gas wall" fix): a user whose wallet holds USDT but
    # no native TON cannot pay jetton-transfer gas to deposit. On request the
    # platform sends a small TON splash from the master wallet, gated by
    # on-chain proof (wallet actually holds USDT and actually lacks TON),
    # a per-user/per-wallet cooldown, and a global daily cap on grants.
    GAS_GRANT_ENABLED: bool = (os.getenv("GAS_GRANT_ENABLED", "true").lower() != "false")
    GAS_GRANT_AMOUNT_NANOTON: int = int(os.getenv("GAS_GRANT_AMOUNT_NANOTON", "60000000"))        # 0.06 TON
    GAS_GRANT_MIN_USDT_UNITS: int = int(os.getenv("GAS_GRANT_MIN_USDT_UNITS", "5000000"))         # >= 5 USDT on-chain (6 decimals)
    GAS_GRANT_MAX_TON_BALANCE_NANO: int = int(os.getenv("GAS_GRANT_MAX_TON_BALANCE_NANO", "30000000"))  # < 0.03 TON = "no gas"
    GAS_GRANT_COOLDOWN_DAYS: int = int(os.getenv("GAS_GRANT_COOLDOWN_DAYS", "30"))
    GAS_GRANT_DAILY_GLOBAL_CAP: int = int(os.getenv("GAS_GRANT_DAILY_GLOBAL_CAP", "25"))

    # Web3 Wallets Configuration
    # A custody destination must be supplied explicitly by each environment.
    # A baked-in address can silently route deposits to an obsolete wallet.
    MASTER_WALLET_ADDRESS: str = ""
    COMPANY_WALLET_ADDRESS: str = ""  # Profit sweeps' only destination; must differ from MASTER_WALLET_ADDRESS.
    # Kept in custody above everything owed before profit may be swept out.
    PROFIT_SWEEP_RESERVE_CENTS: int = int(os.getenv("PROFIT_SWEEP_RESERVE_CENTS", "1000"))
    WEBHOOK_SECRET: str = os.getenv("WEBHOOK_SECRET") or "dev_webhook_secret"

    # Jetton Master Addresses
    USDT_MASTER: str = "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs"
    USDC_MASTER: str = "EQB-MPwrd1G6WKNkLz_VnV6WqBDd142KMQv-g1O-8QUA3728"
    BTC_MASTER: str = "EQDcBkGHmC4pTf34x3Gm05XvepO5w60DNxZ-XT4I6-UGG5L5"
    ETH_MASTER: str = "EQAvS52CoZckQWLNFa7_iZL3apL52yuTwa-hlgkdWkdYl7LA"

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
        "extra": "ignore"
    }

@lru_cache
def get_settings():
    settings = Settings()
    import sys
    # Automatically detect pytest execution and set TESTING flag
    if "pytest" in sys.modules:
        settings.TESTING = True

    # Safeguard: marketing website (web3chess.online) must never be used as the Mini App client URL
    if settings.WEBAPP_URL.rstrip("/") in ("https://web3chess.online", "http://web3chess.online"):
        settings.WEBAPP_URL = "https://app.web3chess.online"
        
    # Admin access must be explicitly configured outside local development and
    # tests. Never use fallback identities in a deployed environment.
    if not settings.is_development_or_testing:
        admin_configuration_error = settings.admin_telegram_ids_configuration_error
        if admin_configuration_error:
            raise ValueError(
                "Administrator configuration is invalid: "
                f"{admin_configuration_error}"
            )
        logger.info("Configured %d administrator account(s)", len(settings.admin_telegram_ids))

    # If not running in development or testing mode, enforce production security checks
    is_testing = settings.TESTING
    is_dev = settings.ENV == "development"
    is_sqlite = settings.DATABASE_URL.startswith("sqlite")
    
    if not is_testing and not is_dev and not is_sqlite:
        if not settings.MASTER_WALLET_ADDRESS:
            raise ValueError("MASTER_WALLET_ADDRESS must be set in production!")
        try:
            from tonsdk.utils import Address
            Address(settings.MASTER_WALLET_ADDRESS)
        except Exception as exc:
            raise ValueError("MASTER_WALLET_ADDRESS is invalid") from exc
        if not settings.SECRET_KEY or settings.SECRET_KEY == "":
            raise ValueError("SECRET_KEY environment variable must be set in production!")
        if not settings.WEBHOOK_SECRET or settings.WEBHOOK_SECRET == "dev_webhook_secret":
            raise ValueError("WEBHOOK_SECRET must be set to a secure custom value in production!")
        if settings.PAYOUTS_ENABLED and settings.payout_configuration_error:
            raise ValueError(
                f"Payouts are enabled but configuration is invalid: {settings.payout_configuration_error}"
            )
    return settings
