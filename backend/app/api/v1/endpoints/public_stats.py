"""Read-only, non-PII public platform aggregate stats for the marketing website.

Consumed by `website/src/lib/public-stats.ts` via Next.js ISR (`GET /api/v1/public/stats`).
Returns only integer aggregate counts (`completed_games`, `puzzles_solved`) with a 5-minute
in-process + Redis cache so public traffic never hammers Postgres.
"""

import asyncio
import json
import logging
import time
from typing import Optional

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_read_db
from app.models.game_history import GameHistory
from app.models.gamification import SolvedPuzzle

logger = logging.getLogger(__name__)

router = APIRouter()

CACHE_TTL_SECONDS = 300
REDIS_CACHE_KEY = "public_stats:v1"
CACHE_CONTROL_HEADER = f"public, max-age={CACHE_TTL_SECONDS}, stale-while-revalidate=60"

_memory_cache: Optional[tuple[float, dict[str, int]]] = None
_cache_lock = asyncio.Lock()


class PublicStatsResponse(BaseModel):
    completed_games: int
    puzzles_solved: int


def reset_public_stats_cache() -> None:
    """Clear the process-local stats cache (primarily for tests)."""
    global _memory_cache
    _memory_cache = None


def _parse_cached_payload(raw: object) -> Optional[dict[str, int]]:
    if not raw:
        return None
    try:
        text = raw.decode("utf-8") if isinstance(raw, (bytes, bytearray)) else str(raw)
        parsed = json.loads(text)
        if not isinstance(parsed, dict):
            return None
        games = int(parsed["completed_games"])
        puzzles = int(parsed["puzzles_solved"])
        if games < 0 or puzzles < 0:
            return None
        return {"completed_games": games, "puzzles_solved": puzzles}
    except (ValueError, TypeError, KeyError, json.JSONDecodeError):
        return None


async def _read_redis_cache() -> Optional[dict[str, int]]:
    try:
        from app.services.session_manager import SessionManager

        session_mgr = SessionManager()
        if not session_mgr.redis or session_mgr._use_memory:
            return None
        raw = await session_mgr.redis.get(REDIS_CACHE_KEY)
        return _parse_cached_payload(raw)
    except Exception as exc:
        logger.debug("Public stats Redis read failed, falling back to DB: %s", exc)
        return None


async def _write_redis_cache(payload: dict[str, int]) -> None:
    try:
        from app.services.session_manager import SessionManager

        session_mgr = SessionManager()
        if not session_mgr.redis or session_mgr._use_memory:
            return
        await session_mgr.redis.set(
            REDIS_CACHE_KEY,
            json.dumps(payload),
            ex=CACHE_TTL_SECONDS,
        )
    except Exception as exc:
        logger.debug("Public stats Redis write failed (non-fatal): %s", exc)


@router.get("/stats", response_model=PublicStatsResponse)
async def get_public_stats(
    response: Response,
    db: AsyncSession = Depends(get_read_db),
) -> PublicStatsResponse:
    """Return cached, non-PII aggregate counts of completed games and solved puzzles."""
    global _memory_cache

    response.headers["Cache-Control"] = CACHE_CONTROL_HEADER

    now = time.monotonic()
    if _memory_cache is not None and now < _memory_cache[0]:
        return PublicStatsResponse(**_memory_cache[1])

    async with _cache_lock:
        now = time.monotonic()
        if _memory_cache is not None and now < _memory_cache[0]:
            return PublicStatsResponse(**_memory_cache[1])

        cached = await _read_redis_cache()
        if cached is not None:
            _memory_cache = (time.monotonic() + CACHE_TTL_SECONDS, cached)
            return PublicStatsResponse(**cached)

        games_result = await db.execute(select(func.count(GameHistory.id)))
        puzzles_result = await db.execute(select(func.count(SolvedPuzzle.id)))

        payload = {
            "completed_games": int(games_result.scalar_one() or 0),
            "puzzles_solved": int(puzzles_result.scalar_one() or 0),
        }

        _memory_cache = (time.monotonic() + CACHE_TTL_SECONDS, payload)
        await _write_redis_cache(payload)
        return PublicStatsResponse(**payload)
