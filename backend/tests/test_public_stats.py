"""Unit and HTTP integration tests for GET /api/v1/public/stats."""

import json
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.v1.endpoints.public_stats import (
    CACHE_CONTROL_HEADER,
    REDIS_CACHE_KEY,
    reset_public_stats_cache,
)
from app.core.database import get_read_db
from app.main import app


class _ScalarResult:
    def __init__(self, value: int):
        self._value = value

    def scalar_one(self) -> int:
        return self._value


class _CountingReadSession:
    """Minimal AsyncSession stub that counts aggregate queries deterministically."""

    def __init__(self, games_count: int, puzzles_count: int):
        self.games_count = games_count
        self.puzzles_count = puzzles_count
        self.execute_calls = 0

    async def execute(self, _stmt):
        self.execute_calls += 1
        # Odd calls query GameHistory count, even calls query SolvedPuzzle count.
        if self.execute_calls % 2 == 1:
            return _ScalarResult(self.games_count)
        return _ScalarResult(self.puzzles_count)


@pytest.fixture(autouse=True)
def _clear_stats_cache():
    reset_public_stats_cache()
    yield
    reset_public_stats_cache()
    app.dependency_overrides.pop(get_read_db, None)


def _mock_session_manager(redis_client=None, use_memory: bool = True):
    mgr = MagicMock()
    mgr.redis = redis_client
    mgr._use_memory = use_memory
    return mgr


@pytest.mark.asyncio
async def test_public_stats_returns_non_pii_counts_and_cache_headers():
    fake_db = _CountingReadSession(games_count=412, puzzles_count=1285)

    async def _override_read_db():
        yield fake_db

    app.dependency_overrides[get_read_db] = _override_read_db

    with patch("app.services.session_manager.SessionManager", return_value=_mock_session_manager()):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            res = await client.get("/api/v1/public/stats")

    assert res.status_code == 200
    assert res.headers.get("cache-control") == CACHE_CONTROL_HEADER
    body = res.json()
    assert set(body.keys()) == {"completed_games", "puzzles_solved"}
    assert body == {"completed_games": 412, "puzzles_solved": 1285}
    assert fake_db.execute_calls == 2


@pytest.mark.asyncio
async def test_public_stats_memory_cache_avoids_repeat_db_queries():
    fake_db = _CountingReadSession(games_count=250, puzzles_count=900)

    async def _override_read_db():
        yield fake_db

    app.dependency_overrides[get_read_db] = _override_read_db

    with patch("app.services.session_manager.SessionManager", return_value=_mock_session_manager()):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            first = await client.get("/api/v1/public/stats")
            second = await client.get("/api/v1/public/stats")

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json() == {"completed_games": 250, "puzzles_solved": 900}
    assert fake_db.execute_calls == 2

    reset_public_stats_cache()
    fake_db.games_count = 255
    with patch("app.services.session_manager.SessionManager", return_value=_mock_session_manager()):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            third = await client.get("/api/v1/public/stats")

    assert third.status_code == 200
    assert third.json() == {"completed_games": 255, "puzzles_solved": 900}
    assert fake_db.execute_calls == 4


@pytest.mark.asyncio
async def test_public_stats_uses_redis_cache_and_falls_back_on_redis_error():
    fake_db = _CountingReadSession(games_count=777, puzzles_count=333)

    async def _override_read_db():
        yield fake_db

    app.dependency_overrides[get_read_db] = _override_read_db

    # 1. Redis hit bypasses DB completely.
    redis_hit = AsyncMock()
    redis_hit.get.return_value = json.dumps(
        {"completed_games": 1500, "puzzles_solved": 4200}
    ).encode("utf-8")

    with patch(
        "app.services.session_manager.SessionManager",
        return_value=_mock_session_manager(redis_client=redis_hit, use_memory=False),
    ):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            res = await client.get("/api/v1/public/stats")

    assert res.status_code == 200
    assert res.json() == {"completed_games": 1500, "puzzles_solved": 4200}
    redis_hit.get.assert_awaited_once_with(REDIS_CACHE_KEY)
    assert fake_db.execute_calls == 0

    # 2. Redis error degrades gracefully to DB without returning 500.
    reset_public_stats_cache()
    redis_broken = AsyncMock()
    redis_broken.get.side_effect = RuntimeError("redis down")
    redis_broken.set.side_effect = RuntimeError("redis down")

    with patch(
        "app.services.session_manager.SessionManager",
        return_value=_mock_session_manager(redis_client=redis_broken, use_memory=False),
    ):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            res = await client.get("/api/v1/public/stats")

    assert res.status_code == 200
    assert res.json() == {"completed_games": 777, "puzzles_solved": 333}
    assert fake_db.execute_calls == 2


@pytest.mark.asyncio
async def test_public_stats_rejects_mutations():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        res = await client.post("/api/v1/public/stats", json={})

    assert res.status_code in {404, 405}


@pytest.mark.asyncio
async def test_public_stats_executes_real_sqlalchemy_counts():
    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
    from app.models.game_history import GameHistory
    from app.models.gamification import SolvedPuzzle

    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(GameHistory.__table__.create)
        await conn.run_sync(SolvedPuzzle.__table__.create)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    async with session_factory() as session:
        session.add_all([
            GameHistory(game_id="g-1", white_player_id=1, black_player_id=2, result_type="checkmate"),
            GameHistory(game_id="g-2", white_player_id=1, black_player_id=2, result_type="draw"),
            SolvedPuzzle(user_id=1, puzzle_id=101),
            SolvedPuzzle(user_id=2, puzzle_id=102),
            SolvedPuzzle(user_id=2, puzzle_id=103),
        ])
        await session.commit()

    async def _override_read_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_read_db] = _override_read_db
    try:
        with patch("app.services.session_manager.SessionManager", return_value=_mock_session_manager()):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                res = await client.get("/api/v1/public/stats")
    finally:
        await engine.dispose()

    assert res.status_code == 200
    assert res.json() == {"completed_games": 2, "puzzles_solved": 3}
