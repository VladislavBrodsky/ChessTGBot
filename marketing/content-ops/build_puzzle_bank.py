"""Build pipeline/puzzle_bank.json: verified mate puzzles from real games for the daily Telegram tactics slot.

Source: the Lichess puzzle database (https://database.lichess.org/#puzzles), released under CC0, so the positions can be
reused without attribution. Download `lichess_db_puzzle.csv.zst`, decompress it (or just its first frames), then:

    python build_puzzle_bank.py path/to/lichess_db_puzzle.csv [--mate1 700] [--mate2 500]

Every puzzle is replayed and checked with python-chess before it is kept:
- the opponent's setup move is played, and the position is mirrored when Black is to move, so every post reads "White to move";
- the claimed mate is forced (pipeline.chesscheck.verify_puzzle, the same check QA runs before a post can ship);
- a mate in 1 has exactly one mating move, so the reaction poll has exactly one right answer;
- the two poll distractors are legal, plausible (checks and captures first) and do not also solve the puzzle.
Copy is not stored here: pipeline/puzzle_bank.py writes it at post time, so wording can improve without a rebuild.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import sys
from pathlib import Path

import chess

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from pipeline import chesscheck  # noqa: E402

OUT = HERE / "pipeline" / "puzzle_bank.json"
CLAIMS = {"mateIn1": ("mate_in_1", 2, (600, 1800)), "mateIn2": ("mate_in_2", 4, (1000, 2300))}
PATTERNS = {  # Lichess theme -> the name a reader knows
    "backRankMate": "back-rank mate", "smotheredMate": "smothered mate", "anastasiaMate": "Anastasia's mate",
    "arabianMate": "Arabian mate", "hookMate": "hook mate", "bodenMate": "Boden's mate",
    "doubleBishopMate": "two-bishop mate", "dovetailMate": "dovetail mate", "killBoxMate": "kill-box mate",
    "vukovicMate": "Vukovic mate", "balestraMate": "balestra mate", "blindSwineMate": "blind swine mate",
    "cornerMate": "corner mate", "epauletteMate": "epaulette mate", "morphysMate": "Morphy's mate",
    "operaMate": "Opera mate", "pillsburysMate": "Pillsbury's mate", "swallowstailMate": "swallow's tail mate",
    "triangleMate": "triangle mate",
}
MOTIFS = ("sacrifice", "deflection", "attraction", "discoveredAttack", "doubleCheck", "quietMove", "clearance",
          "interference", "xRayAttack", "promotion", "underPromotion", "enPassant", "castling", "pin", "fork",
          "skewer", "exposedKing", "kingsideAttack", "queensideAttack", "capturingDefender", "intermezzo")
PHASES = ("opening", "middlegame", "endgame")


def _mirror_move(move: chess.Move) -> chess.Move:
    return chess.Move(chess.square_mirror(move.from_square), chess.square_mirror(move.to_square), move.promotion)


def _mates_in_one(board: chess.Board) -> list[chess.Move]:
    out = []
    for move in board.legal_moves:
        board.push(move)
        if board.is_checkmate():
            out.append(move)
        board.pop()
    return out


def _forces_mate_in_two(board: chess.Board, move: chess.Move) -> bool:
    """True if `move` (not itself mate) leaves Black no reply that avoids mate next move. Early-exits on a defence."""
    board.push(move)
    try:
        if board.is_checkmate():
            return False
        replies = list(board.legal_moves)
        if not replies:
            return False  # stalemate
        for reply in replies:
            board.push(reply)
            mated = any(True for _ in _mates_in_one(board)) if not board.is_game_over() else False
            board.pop()
            if not mated:
                return False
        return True
    finally:
        board.pop()


def _distractors(board: chess.Board, key: chess.Move, claim: str, seed: int) -> list[chess.Move] | None:
    """Two plausible wrong first moves: checks, then captures, then moves by the key's piece type, never a solution."""
    king = board.king(chess.BLACK)
    key_piece = board.piece_type_at(key.from_square)

    def score(move: chess.Move) -> tuple:
        near_king = chess.square_distance(move.to_square, king) <= 2 if king is not None else False
        same_piece = board.piece_type_at(move.from_square) == key_piece
        return (board.gives_check(move), board.is_capture(move), same_piece, near_king,
                -int(hashlib.sha1(f"{seed}:{move.uci()}".encode()).hexdigest()[:4], 16))

    picked: list[chess.Move] = []
    for move in sorted((m for m in board.legal_moves if m != key), key=score, reverse=True):
        if move.to_square == key.to_square and move.promotion != key.promotion and move.from_square == key.from_square:
            continue  # an under-promotion twin of the answer is not a fair distractor
        board.push(move)
        mate = board.is_checkmate()
        board.pop()
        if mate:
            continue
        if claim == "mate_in_2" and _forces_mate_in_two(board, move):
            continue
        picked.append(move)
        if len(picked) == 2:
            return picked
    return None


def build_one(row: dict) -> dict | None:
    themes = row["Themes"].split()
    tag = next((t for t in CLAIMS if t in themes), None)
    if tag is None:
        return None
    claim, plies, (low, high) = CLAIMS[tag]
    moves = row["Moves"].split()
    if len(moves) != plies:
        return None
    rating, plays, popularity, deviation = int(row["Rating"]), int(row["NbPlays"]), int(row["Popularity"]), int(row["RatingDeviation"])
    if not (low <= rating <= high and plays >= 500 and popularity >= 85 and deviation <= 90):
        return None
    board = chess.Board(row["FEN"])
    setup = chess.Move.from_uci(moves[0])
    if setup not in board.legal_moves:
        return None
    board.push(setup)
    game_move = board.fullmove_number
    line = [chess.Move.from_uci(m) for m in moves[1:]]
    mirrored = board.turn == chess.BLACK
    if mirrored:
        board = board.mirror()
        line = [_mirror_move(m) for m in line]
    board.fullmove_number = game_move
    fen = board.fen()
    probe = board.copy()
    solution = []
    for move in line:
        if move not in probe.legal_moves:
            return None
        solution.append(probe.san(move))
        probe.push(move)
    if chesscheck.verify_puzzle(fen, solution, claim):
        return None
    key = line[0]
    if claim == "mate_in_1" and len(_mates_in_one(board)) != 1:
        return None
    if claim == "mate_in_2" and not _forces_mate_in_two(board, key):
        return None  # the reveal says every reply runs into mate: the key itself must force it
    seed = int(hashlib.sha1(row["PuzzleId"].encode()).hexdigest()[:8], 16)
    wrong = _distractors(board, key, claim, seed)
    if wrong is None:
        return None
    king = board.king(chess.BLACK)
    opening = (row.get("OpeningTags") or "").split()
    return {
        "id": row["PuzzleId"],
        "fen": fen,
        "solution": solution,
        "claim": claim,
        "rating": rating,
        "move": game_move,
        "mirrored": mirrored,
        "phase": next((p for p in PHASES if p in themes), "middlegame"),
        "pattern": next((PATTERNS[t] for t in themes if t in PATTERNS), None),
        "motifs": [t for t in MOTIFS if t in themes],
        "opening": opening[0].replace("_", " ") if opening else None,
        "key_piece": chess.piece_name(board.piece_type_at(key.from_square)),
        "king_square": chess.square_name(king) if king is not None else None,
        "distractors": [board.san(m) for m in wrong],
        "pieces": len(board.piece_map()),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("csv", type=Path)
    parser.add_argument("--mate1", type=int, default=700, help="mate-in-1 puzzles to keep")
    parser.add_argument("--mate2", type=int, default=500, help="mate-in-2 puzzles to keep")
    args = parser.parse_args()
    want = {"mate_in_1": args.mate1, "mate_in_2": args.mate2}
    kept: dict[str, list[dict]] = {"mate_in_1": [], "mate_in_2": []}
    seen_fens: set[str] = set()
    with args.csv.open(newline="") as handle:
        for row in csv.DictReader(handle):
            if all(len(kept[c]) >= n for c, n in want.items()):
                break
            tag = next((t for t in CLAIMS if t in row["Themes"].split()), None)
            if tag is None or len(kept[CLAIMS[tag][0]]) >= want[CLAIMS[tag][0]]:
                continue
            try:
                puzzle = build_one(row)
            except (ValueError, KeyError):
                continue
            if puzzle is None:
                continue
            board_key = " ".join(puzzle["fen"].split()[:4])
            if board_key in seen_fens:
                continue
            seen_fens.add(board_key)
            kept[puzzle["claim"]].append(puzzle)
    puzzles = kept["mate_in_1"] + kept["mate_in_2"]
    bank = {
        "source": "Lichess puzzle database (CC0), https://database.lichess.org/#puzzles",
        "note": "Generated by build_puzzle_bank.py. Positions are mirrored to White-to-move where needed; every entry is "
                "re-verified by QA before a post ships.",
        "counts": {claim: len(items) for claim, items in kept.items()},
        "puzzles": puzzles,
    }
    OUT.write_text(json.dumps(bank, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(json.dumps(bank["counts"]), "->", OUT)


if __name__ == "__main__":
    main()
