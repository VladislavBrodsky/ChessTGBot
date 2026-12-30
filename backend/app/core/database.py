import asyncio
import logging

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.core.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)

def normalize_database_url(url: str | None) -> str:
    """Normalize Postgres URLs (including postgres:// and postgresql://) to use asyncpg driver."""
    if not url:
        return ""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+asyncpg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return url

def _build_async_engine(url: str):
    """Build an async SQLAlchemy engine with driver-appropriate pooling and timeouts."""
    if url.startswith("sqlite"):
        return create_async_engine(url, echo=False)
    kwargs = {
        "echo": False,
        "pool_size": settings.DB_POOL_SIZE,
        "max_overflow": settings.DB_MAX_OVERFLOW,
        "pool_timeout": settings.DB_POOL_TIMEOUT_SECONDS,
        "pool_recycle": 300,
        "pool_pre_ping": True,
    }
    if url.startswith("postgresql+asyncpg"):
        # Fail fast on unreachable internal DB endpoints instead of stalling on asyncpg's 60s default.
        kwargs["connect_args"] = {
            "timeout": settings.DB_CONNECT_TIMEOUT_SECONDS,
            "command_timeout": settings.DB_COMMAND_TIMEOUT_SECONDS,
        }
    return create_async_engine(url, **kwargs)


DATABASE_URL = normalize_database_url(settings.DATABASE_URL)

engine = _build_async_engine(DATABASE_URL)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Read-only database replica configuration
DATABASE_READ_URL = normalize_database_url(settings.DATABASE_READ_URL or settings.DATABASE_URL)

if DATABASE_READ_URL == DATABASE_URL:
    read_engine = engine
    AsyncReadSessionLocal = AsyncSessionLocal
else:
    read_engine = _build_async_engine(DATABASE_READ_URL)
    AsyncReadSessionLocal = async_sessionmaker(read_engine, class_=AsyncSession, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session

async def get_read_db():
    async with AsyncReadSessionLocal() as session:
        yield session

async def init_db():
    # Import models here to avoid circular import with Base
    from app.models.gamification import Task, TaskType
    from app.models.broadcast import Broadcast  # noqa: F401 — registers table with Base
    from app.models.telemetry import TelemetryDailyRollup, TelemetryLog  # noqa: F401
    from app.models.stripe_event import StripeWebhookEvent  # noqa: F401
    
    is_sqlite = engine.url.drivername.startswith("sqlite")
    if is_sqlite:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            logger.info("Database schema: tables verified via SQLite Base metadata.")
    else:
        logger.info("Database schema: skipping create_all on PostgreSQL (managed by Alembic).")

    # Seed default tasks & achievements idempotently by ID with retry for container cold starts
    max_retries = 3
    for attempt in range(1, max_retries + 1):
        try:
            async with AsyncSessionLocal() as session:
                from sqlalchemy import select
                default_tasks = [
                    Task(id=1, title_key="daily_win", description_key="Win a chess match today", xp_reward=50, task_type=TaskType.WIN, target_count=1, is_daily=True, icon="trophy"),
                    Task(id=2, title_key="daily_play", description_key="Play 3 chess matches", xp_reward=30, task_type=TaskType.PLAY, target_count=3, is_daily=True, icon="gamepad"),
                    Task(id=3, title_key="daily_login", description_key="Login to the app", xp_reward=10, task_type=TaskType.LOGIN, target_count=1, is_daily=True, icon="sync"),
                    Task(id=4, title_key="daily_play_human", description_key="Play a match against a human opponent", xp_reward=60, task_type=TaskType.PLAY_HUMAN, target_count=1, is_daily=True, icon="users"),
                    Task(id=5, title_key="daily_win_2", description_key="Win 2 chess matches today", xp_reward=80, task_type=TaskType.WIN, target_count=2, is_daily=True, icon="award"),
                    Task(id=6, title_key="daily_play_5", description_key="Play 5 chess matches today", xp_reward=75, task_type=TaskType.PLAY, target_count=5, is_daily=True, icon="star"),
                    Task(id=7, title_key="daily_play_human_2", description_key="Play 2 matches against human opponents", xp_reward=90, task_type=TaskType.PLAY_HUMAN, target_count=2, is_daily=True, icon="shield"),
                    Task(id=101, title_key="ach_first_win", description_key="First Blood: Win your first chess match", xp_reward=50, task_type=TaskType.WIN, target_count=1, is_daily=False, icon="award"),
                    Task(id=102, title_key="ach_win_10", description_key="Novice Victor: Win 10 chess matches", xp_reward=100, task_type=TaskType.WIN, target_count=10, is_daily=False, icon="shield"),
                    Task(id=103, title_key="ach_play_25", description_key="Chess Enthusiast: Play 25 chess matches", xp_reward=200, task_type=TaskType.PLAY, target_count=25, is_daily=False, icon="book"),
                    Task(id=104, title_key="ach_refer_5", description_key="Network Builder: Invite 5 friends to FinChess", xp_reward=500, task_type=TaskType.REFER, target_count=5, is_daily=False, icon="users"),
                    Task(id=105, title_key="ach_refer_1", description_key="First Blood: Invite 1 friend to FinChess", xp_reward=150, task_type=TaskType.REFER, target_count=1, is_daily=False, icon="users"),
                    Task(id=106, title_key="ach_refer_3", description_key="Socializer: Invite 3 friends to FinChess", xp_reward=300, task_type=TaskType.REFER, target_count=3, is_daily=False, icon="users"),
                    Task(id=107, title_key="ach_refer_10", description_key="Network Titan: Invite 10 friends to FinChess", xp_reward=1000, task_type=TaskType.REFER, target_count=10, is_daily=False, icon="users"),
                    Task(id=108, title_key="ach_refer_25", description_key="Viral Master: Invite 25 friends to FinChess", xp_reward=2000, task_type=TaskType.REFER, target_count=25, is_daily=False, icon="users"),
                    Task(id=109, title_key="ach_win_50", description_key="Champion: Win 50 chess matches", xp_reward=500, task_type=TaskType.WIN, target_count=50, is_daily=False, icon="crown"),
                    Task(id=110, title_key="ach_play_100", description_key="Grandmaster: Play 100 chess matches", xp_reward=750, task_type=TaskType.PLAY, target_count=100, is_daily=False, icon="star"),
                    Task(id=111, title_key="ach_play_1", description_key="First Battle: Play your first chess match", xp_reward=50, task_type=TaskType.PLAY, target_count=1, is_daily=False, icon="gamepad"),
                    Task(id=112, title_key="ach_play_3", description_key="Warming Up: Play 3 chess matches", xp_reward=75, task_type=TaskType.PLAY, target_count=3, is_daily=False, icon="gamepad"),
                    Task(id=113, title_key="ach_play_5", description_key="Tactician: Play 5 chess matches", xp_reward=100, task_type=TaskType.PLAY, target_count=5, is_daily=False, icon="gamepad"),
                    Task(id=114, title_key="ach_play_50", description_key="Veteran: Play 50 chess matches", xp_reward=400, task_type=TaskType.PLAY, target_count=50, is_daily=False, icon="shield"),
                    Task(id=115, title_key="ach_play_200", description_key="Master: Play 200 chess matches", xp_reward=1000, task_type=TaskType.PLAY, target_count=200, is_daily=False, icon="crown"),
                    Task(id=116, title_key="ach_play_300", description_key="Legend: Play 300 chess matches", xp_reward=1500, task_type=TaskType.PLAY, target_count=300, is_daily=False, icon="award"),
                    Task(id=201, title_key="join_channel", description_key="Subscribe to official channel @chess_hub", xp_reward=150, task_type=TaskType.LOGIN, target_count=1, is_daily=False, icon="telegram"),
                    Task(id=202, title_key="join_chat", description_key="Subscribe to official chat @chesshub_chat", xp_reward=150, task_type=TaskType.LOGIN, target_count=1, is_daily=False, icon="telegram"),
                    Task(id=203, title_key="add_to_home_screen", description_key="Add App to your Home Screen", xp_reward=150, task_type=TaskType.LOGIN, target_count=1, is_daily=False, icon="home")
                ]
                
                seeded = 0
                updated = 0
                for task in default_tasks:
                    result = await session.execute(select(Task).where(Task.id == task.id))
                    existing_task = result.scalars().first()
                    if not existing_task:
                        session.add(task)
                        seeded += 1
                    else:
                        if existing_task.xp_reward != task.xp_reward or existing_task.target_count != task.target_count:
                            existing_task.xp_reward = task.xp_reward
                            existing_task.target_count = task.target_count
                            existing_task.title_key = task.title_key
                            existing_task.description_key = task.description_key
                            existing_task.task_type = task.task_type
                            existing_task.is_daily = task.is_daily
                            existing_task.icon = task.icon
                            session.add(existing_task)
                            updated += 1
                        
                if seeded > 0 or updated > 0:
                    await session.commit()
                    logger.info(
                        "Database seeding: %s default tasks seeded, %s updated successfully.",
                        seeded,
                        updated,
                    )
            break
        except Exception as e:
            if attempt == max_retries:
                raise
            logger.warning("Database seeding attempt %s failed: %s; retrying in 2s...", attempt, e)
            await asyncio.sleep(2)
