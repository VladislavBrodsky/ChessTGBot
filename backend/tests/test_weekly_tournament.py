import json
from datetime import datetime, timedelta
from types import SimpleNamespace

import pytest
from sqlalchemy import select

from app.core.config import get_settings
from app.models.game_history import GameHistory
from app.models.gram_reward import GramReward
from app.models.user import User
from app.models.weekly_tournament import WeeklyTournament
from app.services import gram_rewards
from app.services import weekly_tournament as wt

WEEK = datetime(2026, 11, 30)  # a Monday
OLD = WEEK - timedelta(days=30)


def _g(i, w, b, winner="w", at=None, moves=40, result="checkmate"):
    return SimpleNamespace(id=i, white_player_id=w, black_player_id=b, winner=winner, result_type=result,
                           total_moves=moves, ended_at=at or WEEK + timedelta(hours=1, minutes=i), created_at=None)


def test_prizes_sum_to_pool_and_week_window():
    assert sum(wt.PRIZES_GRAM) == 1000 and len(wt.PRIZES_GRAM) == 10
    assert wt.week_window(datetime(2026, 12, 3, 15)) == (WEEK, WEEK + timedelta(days=7))
    assert wt.week_window(WEEK) == (WEEK, WEEK + timedelta(days=7))


def test_scoring_caps_and_account_age():
    users = {1: SimpleNamespace(created_at=OLD), 2: SimpleNamespace(created_at=OLD),
             3: SimpleNamespace(created_at=WEEK)}  # 3 is too new
    games = [_g(i, 1, 2) for i in range(5)]          # pair cap: only 3 count
    games += [_g(10, 1, 3), _g(11, 3, 2, winner=None, result="draw")]
    rows = wt.score_games(games, users)
    assert rows[1]["games"] == 4 and rows[1]["wins"] == 4 and rows[1]["score"] == 12
    assert rows[2]["games"] == 4 and rows[2]["draws"] == 1 and rows[2]["score"] == 1
    assert 3 not in rows


def test_daily_cap_and_min_games_to_place():
    users = {tid: SimpleNamespace(created_at=OLD) for tid in range(1, 40)}
    games = [_g(i, 1, 100 + i) for i in range(20)]
    users.update({100 + i: SimpleNamespace(created_at=OLD) for i in range(20)})
    rows = wt.score_games(games, users)
    assert rows[1]["games"] == wt.MAX_GAMES_PER_DAY
    placed = wt.rank_rows(rows)
    assert [r["telegram_id"] for r in placed] == [1]  # opponents each played once
    assert placed[0]["prize_nano"] == 300 * gram_rewards.NANO_GRAM


def test_display_window_before_first_week(monkeypatch):
    monkeypatch.setattr(get_settings(), "WEEKLY_TOURNAMENT_FIRST_WEEK", "2026-11-30")
    assert wt.display_window(datetime(2026, 11, 27, 12)) == (WEEK, WEEK + timedelta(days=7))
    assert wt.display_window(datetime(2026, 12, 9)) == (WEEK + timedelta(days=7), WEEK + timedelta(days=14))


@pytest.mark.asyncio
async def test_tick_never_settles_weeks_before_launch(monkeypatch):
    monkeypatch.setattr(get_settings(), "WEEKLY_TOURNAMENT_FIRST_WEEK", "2026-11-30")
    assert await wt.tick(datetime(2026, 11, 30, 1)) is None  # previous week predates launch


def test_ledger_bounds_by_kind():
    import asyncio
    with pytest.raises(ValueError):
        asyncio.run(gram_rewards.credit_reward(None, None, 5 * gram_rewards.NANO_GRAM, "k", "task", "t"))
    with pytest.raises(ValueError):
        asyncio.run(gram_rewards.credit_reward(None, None, 301 * gram_rewards.NANO_GRAM, "k", gram_rewards.TOURNAMENT_PRIZE_KIND, "t"))


def test_approval_nonce_requires_admin(monkeypatch):
    settings = get_settings()
    admin = sorted(settings.admin_telegram_ids)[0]
    nonce = wt.approval_nonce(7, admin)
    assert wt.verify_approval(7, admin, nonce)
    assert not wt.verify_approval(8, admin, nonce)
    assert not wt.verify_approval(7, 999_000_111, wt.approval_nonce(7, 999_000_111))


@pytest.mark.asyncio
async def test_settle_and_approve_pays_once(db_session):
    if not hasattr(db_session, "bind") or db_session.bind is None:
        pytest.skip("needs a real test database")
    week = datetime(2026, 11, 2)
    players = [User(telegram_id=919000 + i, first_name=f"P<{i}>", created_at=week - timedelta(days=30)) for i in range(7)]
    db_session.add_all(players)
    await db_session.flush()
    n = 0
    # Player 0 beats everyone once; others play a round robin of draws.
    for opp in players[1:]:
        n += 1
        db_session.add(GameHistory(game_id=f"wt{n}", white_player_id=players[0].telegram_id, black_player_id=opp.telegram_id,
                                   winner="w", result_type="checkmate", total_moves=40, game_type="online",
                                   created_at=week + timedelta(hours=n), ended_at=week + timedelta(hours=n, minutes=5)))
    for i, a in enumerate(players[1:], start=1):
        for b in players[i + 1:]:
            n += 1
            db_session.add(GameHistory(game_id=f"wt{n}", white_player_id=a.telegram_id, black_player_id=b.telegram_id,
                                       winner=None, result_type="draw", total_moves=40, game_type="online",
                                       created_at=week + timedelta(hours=n), ended_at=week + timedelta(hours=n, minutes=5)))
    first_id, first_tid = players[0].id, players[0].telegram_id
    await db_session.commit()

    row = await wt.settle_week(db_session, week)
    assert row is not None and row.status == "awaiting_approval"
    assert await wt.settle_week(db_session, week) is None  # idempotent
    winners = json.loads(row.winners_json)
    assert winners[0]["telegram_id"] == first_tid and winners[0]["amount_nano"] == 300 * gram_rewards.NANO_GRAM
    row_id = row.id
    assert "&lt;" in wt.approval_message(row)  # names are HTML-escaped

    admin = sorted(get_settings().admin_telegram_ids)[0]
    message, done = await wt.approve(db_session, row_id, admin)
    assert done, message
    again, _ = await wt.approve(db_session, row_id, admin)
    assert "Already handled" in again
    credits = (await db_session.execute(select(GramReward).where(GramReward.source_kind == "tournament_prize"))).scalars().all()
    assert len(credits) == len(winners)
    assert sum(c.amount_nano for c in credits) == sum(w["amount_nano"] for w in winners)
    assert await gram_rewards.earned_gram_nano(db_session, first_id) == 300 * gram_rewards.NANO_GRAM
    assert (await db_session.get(WeeklyTournament, row_id)).status == "paid"
