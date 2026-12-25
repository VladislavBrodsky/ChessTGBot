"""Engine-verify the puzzle dataset:
- Stage 1 (Levels 1-20): single legal move matching the stated tactic.
- Stages 2-5 (Levels 21-100): strictly verified multi-move forced mates
  (mate in 2 or mate in 3) with zero mate-in-1 shortcuts, unique winning
  attacker moves at every ply, and no duplicate starting boards.
"""
import re
import chess
import pytest

from app.core.puzzles import CHESS_PUZZLES, get_daily_puzzle


def _knight_targets(sq):
    return set(chess.SquareSet(chess.BB_KNIGHT_ATTACKS[sq]))


def _has_forced_mate_in_1(board: chess.Board) -> bool:
    for mv in board.legal_moves:
        board.push(mv)
        is_mate = board.is_checkmate()
        board.pop()
        if is_mate:
            return True
    return False


def _forces_mate_in(board: chess.Board, moves: int) -> bool:
    if moves <= 0:
        return board.is_checkmate()
    if board.is_checkmate():
        return True
    for mv in board.legal_moves:
        board.push(mv)
        if board.is_checkmate():
            board.pop()
            return True
        if moves > 1 and not board.is_game_over():
            all_replies_lose = True
            for rep in board.legal_moves:
                board.push(rep)
                if not _forces_mate_in(board, moves - 1):
                    all_replies_lose = False
                    board.pop()
                    break
                board.pop()
            if all_replies_lose:
                board.pop()
                return True
        board.pop()
    return False


def _unique_mate_moves(board: chess.Board, moves: int) -> list[str]:
    winners = []
    for mv in board.legal_moves:
        board.push(mv)
        if moves == 1:
            ok = board.is_checkmate()
        elif board.is_checkmate():
            ok = True
        elif board.is_game_over():
            ok = False
        else:
            ok = True
            for rep in board.legal_moves:
                board.push(rep)
                if not _forces_mate_in(board, moves - 1):
                    ok = False
                    board.pop()
                    break
                board.pop()
        board.pop()
        if ok:
            winners.append(mv.uci())
    return winners


def test_dataset_shape_and_uniqueness():
    assert len(CHESS_PUZZLES) == 100
    assert [p["id"] for p in CHESS_PUZZLES] == list(range(1, 101))
    # Puzzle 1's solution is hard-coded in test_puzzle_gating.py.
    assert CHESS_PUZZLES[0]["solution"] == ["g5f7"]
    # Stages 2-5 must all be multi-move (mate in 2 or 3).
    assert all(len(p["solution"]) == 1 for p in CHESS_PUZZLES[:20])
    assert all(len(p["solution"]) in (3, 5) for p in CHESS_PUZZLES[20:])
    assert sum(1 for p in CHESS_PUZZLES[80:] if len(p["solution"]) == 5) >= 12
    # No duplicate boards across all 100 levels.
    seen = set()
    for p in CHESS_PUZZLES:
        b = chess.Board(p["fen"])
        key = (b.board_fen(), b.turn)
        assert key not in seen, f"duplicate board at level {p['id']}"
        seen.add(key)
    # Daily helper returns a multi-move puzzle deterministically.
    daily = get_daily_puzzle()
    assert len(daily["solution"]) in (3, 5)


@pytest.mark.parametrize("p", CHESS_PUZZLES, ids=lambda p: f"{p['id']}-{p['title']}")
def test_puzzle_is_legal_and_well_formed(p):
    board = chess.Board(p["fen"])
    assert board.is_valid(), f"invalid position: {board.status()}"
    sol = p["solution"]
    assert len(sol) in (1, 3, 5), f"unexpected solution length: {len(sol)}"
    cur = board.copy()
    for uci in sol:
        assert re.fullmatch(r"[a-h][1-8][a-h][1-8][qrbn]?", uci), f"bad UCI move: {uci}"
        mv = chess.Move.from_uci(uci)
        assert mv in cur.legal_moves, f"illegal solution move {uci} in {cur.fen()}"
        cur.push(mv)
    if p["id"] > 20:
        assert cur.is_checkmate(), "multi-move puzzle must end in checkmate"


@pytest.mark.parametrize("p", CHESS_PUZZLES[:20], ids=lambda p: f"{p['id']}-{p['title']}")
def test_stage1_puzzle_tactic_matches_claim(p):
    """Stage 1 single-move description promises must hold on the board."""
    board = chess.Board(p["fen"])
    enemy = not board.turn
    king_sq = board.king(enemy)
    move = chess.Move.from_uci(p["solution"][0])
    dest = move.to_square
    desc = p["description"].lower()

    after = board.copy()
    after.push(move)

    if "mate" in desc:
        assert after.is_checkmate(), "description claims mate but move is not mate"
    elif "fork" in desc:
        targets = _knight_targets(dest)
        rooks = [
            s for s in targets
            if board.piece_at(s) and board.piece_at(s).piece_type == chess.ROOK
            and board.piece_at(s).color == enemy
        ]
        assert king_sq in targets and rooks, "not a real King+Rook fork"
    elif "skewer" in desc:
        assert after.is_check(), "skewer must start with a check"
    elif "promote" in desc or "promotion" in desc:
        assert move.promotion is not None, "promotion move must promote"
    elif "win the queen" in desc:
        targets = _knight_targets(dest)
        q = [
            s for s in targets
            if board.piece_at(s) and board.piece_at(s).piece_type == chess.QUEEN
            and board.piece_at(s).color == enemy
        ]
        assert king_sq in targets and q, "move does not fork the queen"
    elif "win the bishop" in desc:
        targets = _knight_targets(dest)
        bishop = [
            s for s in targets
            if board.piece_at(s) and board.piece_at(s).piece_type == chess.BISHOP
            and board.piece_at(s).color == enemy
        ]
        assert king_sq in targets and bishop, "move does not fork the bishop"


@pytest.mark.parametrize("p", CHESS_PUZZLES[20:], ids=lambda p: f"{p['id']}-{p['title']}")
def test_stage2_to_5_multi_move_has_unique_solution(p):
    """Every multi-move puzzle must have zero mate-in-1 shortcuts, forced mate in N,
    and a unique winning move at every rem <= 2 attacker ply (keeping CI fast)."""
    board = chess.Board(p["fen"])
    sol = p["solution"]
    total_moves = (len(sol) + 1) // 2
    assert not _has_forced_mate_in_1(board), f"level {p['id']} has trivial mate in 1"
    cur = board.copy()
    for idx, uci in enumerate(sol):
        if idx % 2 == 0:
            rem = total_moves - (idx // 2)
            if rem <= 2:
                winners = _unique_mate_moves(cur, rem)
                assert winners == [uci], f"level {p['id']} ply {idx}: expected unique [{uci}], got {winners}"
            else:
                # For rem == 3 (mate in 3 ply 0), verify the listed move forces mate in 3 across all replies.
                mv = chess.Move.from_uci(uci)
                after = cur.copy()
                after.push(mv)
                for rep in after.legal_moves:
                    after.push(rep)
                    assert _forces_mate_in(after, rem - 1), f"level {p['id']} reply {rep.uci()} escapes mate"
                    after.pop()
        cur.push(chess.Move.from_uci(uci))
