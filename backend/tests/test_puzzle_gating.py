import pytest
from app.crud import user as user_crud
from app.models.gamification import SolvedPuzzle
from sqlalchemy import select

@pytest.mark.asyncio
async def test_puzzle_gating_and_progression(client, db_session):
    # Skip if using mock session to prevent database exceptions
    if hasattr(db_session, "users"):
        return

    # 1. Sync Test User
    import json
    from urllib.parse import quote
    telegram_id = 999111222
    init_data = f"user={quote(json.dumps({'id': telegram_id, 'first_name': 'PuzzleTester'}))}"
    
    # Sync first to create user
    response = await client.post(
        "/api/v1/users/sync",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200

    # Get user_id from DB using telegram_id
    db_user_stmt = select(user_crud.User).where(user_crud.User.telegram_id == telegram_id)
    db_user_res = await db_session.execute(db_user_stmt)
    db_user = db_user_res.scalars().first()


    # 2. Verify levels structure
    response = await client.get(
        "/api/v1/gamification/academy/puzzles",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    puzzles = response.json()
    assert len(puzzles) == 100

    # Level 1 is free and unlocked
    assert puzzles[0]["id"] == 1
    assert not puzzles[0]["is_premium_locked"]
    assert not puzzles[0]["is_xp_locked"]
    assert not puzzles[0]["is_sequential_locked"]

    # Level 2 is free but sequential locked (since Level 1 is unsolved)
    assert puzzles[1]["id"] == 2
    assert not puzzles[1]["is_premium_locked"]
    assert not puzzles[1]["is_xp_locked"]
    assert puzzles[1]["is_sequential_locked"]

    # Level 11 is XP locked (cost = 200 XP)
    assert puzzles[10]["id"] == 11
    assert not puzzles[10]["is_premium_locked"]
    assert puzzles[10]["is_xp_locked"]
    assert puzzles[10]["xp_cost"] == 200
    assert puzzles[10]["is_sequential_locked"]

    # Level 29 is XP locked (cost = 200 + 18 * 50 = 1100 XP)
    assert puzzles[28]["id"] == 29
    assert not puzzles[28]["is_premium_locked"]
    assert puzzles[28]["is_xp_locked"]
    assert puzzles[28]["xp_cost"] == 1100
    assert puzzles[28]["is_sequential_locked"]

    # Level 30 is Premium locked
    assert puzzles[29]["id"] == 30
    assert puzzles[29]["is_premium_locked"]
    assert not puzzles[29]["is_xp_locked"]
    assert puzzles[29]["is_sequential_locked"]

    # 3. Access locked Level 2 directly (should fail with 403)
    response = await client.get(
        "/api/v1/gamification/academy/puzzles/2",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 403
    assert "solve the previous tactical level first" in response.json()["detail"]

    # 4. Solve Level 1
    response = await client.post(
        "/api/v1/gamification/academy/puzzles/1/verify",
        headers={"X-Telegram-Init-Data": init_data},
        json={"move": "g5f7"}
    )
    assert response.status_code == 200

    # Now verify Level 2 is unlocked sequentially
    response = await client.get(
        "/api/v1/gamification/academy/puzzles",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    puzzles = response.json()
    assert puzzles[0]["is_solved"]
    assert not puzzles[1]["is_sequential_locked"]

    # Access Level 2 details directly (should succeed now)
    response = await client.get(
        "/api/v1/gamification/academy/puzzles/2",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    assert response.json()["id"] == 2

    # 5. Let's solve puzzles 2 to 10 using DB session to fast-forward
    # Lock/Refetch the user model
    db_user_stmt = select(user_crud.User).where(user_crud.User.telegram_id == telegram_id)
    db_user_res = await db_session.execute(db_user_stmt)
    db_user = db_user_res.scalars().first()

    for i in range(2, 11):
        sp = SolvedPuzzle(user_id=db_user.id, puzzle_id=i)
        db_session.add(sp)
    await db_session.commit()

    # Now level 11 should be XP-locked but NOT sequential locked
    response = await client.get(
        "/api/v1/gamification/academy/puzzles",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    puzzles = response.json()
    assert not puzzles[10]["is_sequential_locked"]
    assert puzzles[10]["is_xp_locked"]

    # 6. Attempt to unlock level 11 without enough XP (should fail with 400)
    response = await client.post(
        "/api/v1/gamification/academy/puzzles/11/unlock",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 400
    assert "Insufficient XP" in response.json()["detail"]

    # 7. Grant user enough XP (e.g. 500 XP) and unlock
    db_user.xp = 500
    db_session.add(db_user)
    await db_session.commit()

    response = await client.post(
        "/api/v1/gamification/academy/puzzles/11/unlock",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["new_xp"] == 300  # 500 - 200 = 300 XP

    # Level 11 is now unlocked
    response = await client.get(
        "/api/v1/gamification/academy/puzzles",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    puzzles = response.json()
    assert not puzzles[10]["is_xp_locked"]
    assert not puzzles[10]["is_sequential_locked"]

    # But level 12 is sequential locked (since 11 is unsolved)
    assert puzzles[11]["is_sequential_locked"]

    # 8. Grant user Premium and check that everything is unlocked
    db_user.is_premium = True
    db_user.premium_tier = "premium"
    from datetime import datetime, timedelta, timezone
    db_user.premium_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30)
    db_session.add(db_user)
    await db_session.commit()

    response = await client.get(
        "/api/v1/gamification/academy/puzzles",
        headers={"X-Telegram-Init-Data": init_data}
    )
    assert response.status_code == 200
    puzzles = response.json()
    # Level 12 has sequential lock (still unsolved 11) but no premium/XP lock
    assert not puzzles[11]["is_premium_locked"]
    assert not puzzles[11]["is_xp_locked"]
    assert puzzles[11]["is_sequential_locked"]

    # Level 30 has sequential lock but no premium lock!
    assert not puzzles[29]["is_premium_locked"]
    assert puzzles[29]["is_sequential_locked"]


def test_all_puzzle_solutions_are_uci_and_valid_lengths():
    """Every puzzle move must be UCI-shaped, Stage 1 single-move, Stages 2-5 multi-move odd ply counts."""
    import re
    from app.core.puzzles import CHESS_PUZZLES
    for p in CHESS_PUZZLES:
        sol = p["solution"]
        if p["id"] <= 20:
            assert len(sol) == 1, f"Stage 1 puzzle {p['id']} must stay 1 move"
        else:
            assert len(sol) in (3, 5), f"Stage 2-5 puzzle {p['id']} must be multi-move (3 or 5 plies)"
        for uci in sol:
            assert re.fullmatch(r"[a-h][1-8][a-h][1-8][qrbn]?", uci.strip().lower()), f"Bad UCI in {p['id']}: {uci}"


@pytest.mark.asyncio
async def test_multi_move_incremental_verify_and_ungated_daily(client, db_session):
    """Verify server-side incremental multi-move checks award 0 XP until final ply,
    reject tampered prefixes, and allow brand-new users to solve the un-gated Daily Challenge."""
    if hasattr(db_session, "users"):
        return

    import json
    from urllib.parse import quote
    from app.core.puzzles import CHESS_PUZZLES, get_daily_puzzle
    from app.services import player_tracking

    telegram_id = 999333444
    init_data = f"user={quote(json.dumps({'id': telegram_id, 'first_name': 'DailySolver'}))}"
    sync_res = await client.post("/api/v1/users/sync", headers={"X-Telegram-Init-Data": init_data})
    assert sync_res.status_code == 200
    await client.get("/api/v1/gamification/academy/state", headers={"X-Telegram-Init-Data": init_data})

    # 1. Un-gated Daily Challenge works with 0 levels solved and non-VIP status
    daily_res = await client.get("/api/v1/gamification/academy/daily", headers={"X-Telegram-Init-Data": init_data})
    assert daily_res.status_code == 200
    daily_meta = daily_res.json()
    daily_sol = get_daily_puzzle()["solution"]
    assert daily_meta["move_count"] == len(daily_sol)
    assert not daily_meta["already_solved"]

    # Trying to jump to final move without valid prior_moves fails with 400
    skip_res = await client.post(
        "/api/v1/gamification/academy/daily/verify",
        headers={"X-Telegram-Init-Data": init_data},
        json={"move": daily_sol[-1], "move_index": len(daily_sol) - 1, "prior_moves": []},
    )
    assert skip_res.status_code == 400

    # Hint works at move_index 0
    hint_res = await client.get("/api/v1/gamification/academy/daily/hint?move_index=0", headers={"X-Telegram-Init-Data": init_data})
    assert hint_res.status_code == 200
    assert hint_res.json()["from"] == daily_sol[0][:2]

    # Step through intermediate plies: status == continue and 0 XP awarded yet
    db_user = (await db_session.execute(select(user_crud.User).where(user_crud.User.telegram_id == telegram_id))).scalars().first()
    start_xp = db_user.xp
    prior = []
    for idx in range(0, len(daily_sol) - 1, 2):
        step_res = await client.post(
            "/api/v1/gamification/academy/daily/verify",
            headers={"X-Telegram-Init-Data": init_data},
            json={"move": daily_sol[idx], "move_index": idx, "prior_moves": prior},
        )
        assert step_res.status_code == 200
        body = step_res.json()
        assert body["status"] == "continue"
        assert body["reply_move"] == daily_sol[idx + 1]
        prior = [*prior, daily_sol[idx], daily_sol[idx + 1]]
        await db_session.refresh(db_user)
        assert db_user.xp == start_xp

    # Final move completes daily challenge and awards 75 XP
    final_res = await client.post(
        "/api/v1/gamification/academy/daily/verify",
        headers={"X-Telegram-Init-Data": init_data},
        json={"move": daily_sol[-1], "move_index": len(daily_sol) - 1, "prior_moves": prior},
    )
    assert final_res.status_code == 200
    final_body = final_res.json()
    assert final_body["status"] == "success"
    assert final_body["solved"] is True
    assert final_body["already_solved"] is False
    assert final_body["new_xp"] == start_xp + 75

    # Re-submitting same day does not double-award XP
    dup_res = await client.post(
        "/api/v1/gamification/academy/daily/verify",
        headers={"X-Telegram-Init-Data": init_data},
        json={"move": daily_sol[-1], "move_index": len(daily_sol) - 1, "prior_moves": prior},
    )
    assert dup_res.status_code == 200
    assert dup_res.json()["already_solved"] is True
    assert dup_res.json()["new_xp"] == start_xp + 75

    # Daily challenge solve counts toward WAEP
    metrics = await player_tracking.pilot_metrics(db_session)
    assert metrics["waep_7d"] >= 1

    # 2. Verify sequential multi-move puzzle (Level 21) enforces incremental verification for VIP user
    db_user.is_premium = True
    db_user.premium_tier = "premium"
    from datetime import datetime, timedelta, timezone
    db_user.premium_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30)
    for pid in range(1, 21):
        db_session.add(SolvedPuzzle(user_id=db_user.id, puzzle_id=pid))
    await db_session.commit()

    p21_sol = CHESS_PUZZLES[20]["solution"]
    assert len(p21_sol) == 3
    m1 = await client.post(
        "/api/v1/gamification/academy/puzzles/21/verify",
        headers={"X-Telegram-Init-Data": init_data},
        json={"move": p21_sol[0], "move_index": 0, "prior_moves": []},
    )
    assert m1.status_code == 200
    assert m1.json()["status"] == "continue"
    assert m1.json()["reply_move"] == p21_sol[1]
    assert (await db_session.execute(select(SolvedPuzzle).where(SolvedPuzzle.user_id == db_user.id, SolvedPuzzle.puzzle_id == 21))).scalars().first() is None

    m2 = await client.post(
        "/api/v1/gamification/academy/puzzles/21/verify",
        headers={"X-Telegram-Init-Data": init_data},
        json={"move": p21_sol[2], "move_index": 2, "prior_moves": p21_sol[:2]},
    )
    assert m2.status_code == 200
    assert m2.json()["status"] == "success"
    assert m2.json()["solved"] is True
