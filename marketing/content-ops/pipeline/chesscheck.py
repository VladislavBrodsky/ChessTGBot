"""Chess legality and tactical-claim verification (python-chess). A post that shows a position must be correct."""
from __future__ import annotations
import re
try:
    import chess
except ImportError:  # keep the rest of the pipeline importable; chess claims then fail closed
    chess = None

_PIECE_VALUES = {
    "P": 1.0, "N": 3.0, "B": 3.0, "R": 5.0, "Q": 9.0,
}

def _need():
    if chess is None:
        raise RuntimeError("python-chess is required to verify positions: pip install chess")

def parse_fen(fen: str):
    _need()
    board = chess.Board(fen)
    if not board.is_valid():
        raise ValueError(f"illegal position: {board.status().name}")
    return board

def play_line(fen: str, moves: list[str]):
    """Play SAN or UCI moves from fen; return (board, san_list). Raises ValueError on an illegal move."""
    board = parse_fen(fen)
    sans = []
    for token in moves:
        token = token.strip()
        try:
            move = board.parse_san(token)
        except ValueError:
            try:
                move = board.parse_uci(token)
            except ValueError as exc:
                raise ValueError(f"illegal move {token!r} in {board.fen()}") from exc
        if move not in board.legal_moves:
            raise ValueError(f"illegal move {token!r}")
        sans.append(board.san(move))
        board.push(move)
        if token.endswith("#") and not board.is_checkmate():
            raise ValueError(f"move {token!r} claimed '#' but position is not checkmate")
        if token.endswith("+") and not board.is_check():
            raise ValueError(f"move {token!r} claimed '+' but position is not check")
    return board, sans

def forced_mate(board, n: int) -> bool:
    """True if the side to move has a forced mate in at most n moves (exhaustive; use n <= 2)."""
    if n < 1:
        return False
    for move in list(board.legal_moves):
        board.push(move)
        try:
            if board.is_checkmate():
                return True
            if n > 1 and not board.is_game_over():
                replies = list(board.legal_moves)
                if replies and all(_after_reply(board, reply, n - 1) for reply in replies):
                    return True
        finally:
            board.pop()
    return False

def _after_reply(board, reply, n: int) -> bool:
    board.push(reply)
    try:
        return forced_mate(board, n)
    finally:
        board.pop()

def verify_puzzle(fen: str, solution: list[str], claim: str | None) -> list[str]:
    """Return a list of problems (empty = verified). claim: 'mate_in_1' | 'mate_in_2' | 'wins_material' | None."""
    problems: list[str] = []
    try:
        board, _ = play_line(fen, solution)
    except (ValueError, RuntimeError) as exc:
        return [str(exc)]
    start = parse_fen(fen)
    if claim in {"mate_in_1", "mate_in_2", "mate_in_3"} and not board.is_checkmate():
        problems.append("the listed solution line does not end in checkmate")
    if claim in {"mate_in_1", "mate_in_2"}:
        n = 1 if claim == "mate_in_1" else 2
        if not forced_mate(start, n):
            problems.append(f"{claim} is not a forced mate from the given position")
        # A mate-in-1 claim must not also be mate-in-0 trivial; a mate-in-2 must not be a mate-in-1.
        if n == 2 and forced_mate(start, 1):
            problems.append("claimed mate in 2 but mate in 1 exists")
    return problems


def evaluate_position_label(board, remaining_plies: int | None = None) -> tuple[int, str]:
    """Computes an honest (eval_pct, eval_label) for a board without inventing fake centipawn numbers."""
    _need()
    if board.is_checkmate():
        white_won = board.turn == chess.BLACK
        return (100 if white_won else 0, "#")
    if board.is_stalemate() or board.is_insufficient_material():
        return (50, "0.0")
    white_to_move = board.turn == chess.WHITE
    if forced_mate(board, 1):
        return (98, "M1") if white_to_move else (2, "-M1")
    if forced_mate(board, 2):
        return (95, "M2") if white_to_move else (5, "-M2")
    if remaining_plies is not None and remaining_plies > 0:
        moves_to_mate = (remaining_plies + 1) // 2
        if moves_to_mate <= 5:
            white_mates = white_to_move if (remaining_plies % 2 == 1) else (not white_to_move)
            return (92, f"M{moves_to_mate}") if white_mates else (8, f"-M{moves_to_mate}")
    # Exact material balance fallback (honest relative to board pieces)
    white_mat = sum(_PIECE_VALUES.get(p.symbol().upper(), 0.0) for p in board.piece_map().values() if p.color == chess.WHITE)
    black_mat = sum(_PIECE_VALUES.get(p.symbol().upper(), 0.0) for p in board.piece_map().values() if p.color == chess.BLACK)
    diff = round(white_mat - black_mat, 1)
    pct = max(10, min(90, 50 + int(diff * 5)))
    if abs(diff) < 0.05:
        return (50, "0.0")
    return (pct, f"+{diff:.1f}" if diff > 0 else f"{diff:.1f}")


def verify_prose_squares(start_fen: str, moves: list[str], text: str) -> list[str]:
    """Checks that every '<piece> on <sq>' or '<sq>-<piece>' claim in prose appears in the line."""
    _need()
    if not text:
        return []
    piece_map = {
        "king": chess.KING,
        "queen": chess.QUEEN,
        "rook": chess.ROOK,
        "bishop": chess.BISHOP,
        "knight": chess.KNIGHT,
        "pawn": chess.PAWN,
    }
    try:
        board = parse_fen(start_fen)
    except (ValueError, RuntimeError) as exc:
        return [str(exc)]
    states = [board.copy(stack=False)]
    for token in moves or []:
        t = token.strip()
        if not t:
            continue
        try:
            mv = board.parse_san(t)
        except ValueError:
            try:
                mv = board.parse_uci(t)
            except ValueError:
                break
        board.push(mv)
        states.append(board.copy(stack=False))

    problems: list[str] = []
    for pname, ptype in piece_map.items():
        for pat in (
            rf"\b{pname}\s+on\s+([a-h][1-8])\b",
            rf"\b([a-h][1-8])-{pname}\b",
        ):
            for m in re.finditer(pat, text, re.I):
                sq_name = m.group(1).lower()
                sq = chess.parse_square(sq_name)
                found = any(
                    (st.piece_at(sq) is not None and st.piece_at(sq).piece_type == ptype)
                    for st in states
                )
                if not found:
                    problems.append(
                        f"prose claims '{m.group(0)}' but no {pname} occupies {sq_name} during the line"
                    )
    return list(dict.fromkeys(problems))
