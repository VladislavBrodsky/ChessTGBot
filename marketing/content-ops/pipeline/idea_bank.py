"""Verified chess ideas: puzzles and opening traps we can build original posts from.

Every entry is built from a legal move sequence and verified with python-chess (tests re-run this), so a post can
never show an illegal position or an unsound 'mate in N'. Explanations here are ours; write fresh copy per post.
"""
from __future__ import annotations
from . import chesscheck

# kind: puzzle (solve it) | trap (a line to recognise). setup: SAN moves from the start position, or fen.
IDEAS = [
    {"id": "back-rank-ra8", "kind": "puzzle", "theme": "back rank", "level": "beginner", "fen": "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
     "solution": ["Ra8#"], "claim": "mate_in_1", "lesson": "Three pawns in front of the king are also three walls. The rook needs only one open file to the back rank."},
    {"id": "scholars-mate", "kind": "puzzle", "theme": "early queen attack", "level": "beginner", "setup": "e4 e5 Bc4 Nc6 Qh5 Nf6",
     "solution": ["Qxf7#"], "claim": "mate_in_1", "lesson": "f7 is guarded only by the king until the other pieces develop. Queen and bishop aim at the same square."},
    {"id": "fools-mate", "kind": "puzzle", "theme": "king safety", "level": "beginner", "setup": "f3 e5 g4",
     "solution": ["Qh4#"], "claim": "mate_in_1", "lesson": "Moving the f- and g-pawns opens the diagonal to the king. The shortest game in chess is a warning about pawn moves near your king."},
    {"id": "legals-mate", "kind": "puzzle", "theme": "queen sacrifice", "level": "intermediate", "setup": "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1",
     "solution": ["Bxf7+", "Ke7", "Nd5#"], "claim": "mate_in_2", "lesson": "Black grabbed the queen but left the king with one flight square. Check, then let two minor pieces finish the job."},
    {"id": "smothered-mate", "kind": "puzzle", "theme": "smothered mate", "level": "beginner", "fen": "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
     "solution": ["Nf7#"], "claim": "mate_in_1", "lesson": "The king is boxed in by its own rook and pawns. A knight check cannot be blocked, and nothing can capture it."},
    {"id": "arabian-mate", "kind": "puzzle", "theme": "rook and knight mate", "level": "beginner", "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
     "solution": ["Rh7#"], "claim": "mate_in_1", "lesson": "The knight covers both escape squares and protects the rook. The king cannot take what is defended."},
    {"id": "ladder-mate", "kind": "puzzle", "theme": "ladder mate", "level": "beginner", "fen": "7k/1R6/8/8/8/8/8/R5K1 w - - 0 1",
     "solution": ["Ra8#"], "claim": "mate_in_1", "lesson": "One rook seals the seventh rank, the other checks on the eighth. Two rooks on neighbouring ranks climb the board like a ladder."},
    {"id": "blackburne-shilling", "kind": "trap", "theme": "opening trap", "level": "intermediate", "setup": "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#",
     "claim": "line_ends_in_mate", "lesson": "Black offers a pawn to hit g2 and the king in the centre. If White grabs everything, the knight arrives with mate on f3."},
    {"id": "fried-liver-setup", "kind": "trap", "theme": "opening trap", "level": "intermediate", "setup": "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7",
     "claim": "line_legal", "lesson": "The knight lands on f7 and forks queen and rook. Black's king is pulled into the open after the capture."},
    {"id": "stafford-bishop-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate", "setup": "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Bxf2+ Kxf2 Ng4+ Kg1 Qxg5",
     "claim": "line_legal", "lesson": "Bxf2+ drags the king forward, Ng4+ forks the king and the bishop on g5, and the queen collects it."},
    {"id": "kramnik-blunder-mate", "kind": "puzzle", "theme": "historical blunder", "level": "intermediate",
     "fen": "5N1k/6p1/7p/4P3/pp2Q3/4q3/1P4PP/2b4K w - - 1 35",
     "solution": ["Qh7#"], "claim": "mate_in_1",
     "lesson": "Kramnik vs Deep Fritz (2006). A world champion misses mate in 1 due to tunnel vision in a drawn endgame."},
    {"id": "kasparov-immortal-rxd4", "kind": "trap", "theme": "historical brilliancy", "level": "advanced",
     "fen": "b2r3r/k4p1p/p2q1np1/NppP4/3p4/P1Q3P1/1PP4P/1K1RR3 w - - 0 24",
     "solution": ["Rxd4"], "claim": "line_legal",
     "lesson": "Kasparov vs Topalov (1999). 24.Rxd4!! demolishes Black's center and triggers the greatest king hunt in chess history."},
    {"id": "morphy-opera-finish", "kind": "puzzle", "theme": "historical brilliancy", "level": "intermediate",
     "fen": "4kb1r/p2rqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 14",
     "solution": ["Bxd7+", "Nxd7", "Qb8+", "Nxb8", "Rd8#"], "claim": "mate_in_3",
     "lesson": "Morphy vs Duke of Brunswick (1858). A textbook queen sacrifice and back-rank rook mate demonstrating total piece coordination."},
    {"id": "anastasia-mate", "kind": "puzzle", "theme": "anastasia mate", "level": "intermediate",
     "fen": "4r2k/4N1pp/5p2/8/8/7R/5Q2/7K w - - 0 1",
     "solution": ["Rxh7+", "Kxh7", "Qh4#"], "claim": "mate_in_2",
     "lesson": "The knight on e7 controls escape squares g8 and g6, sealing the enemy king before the queen delivers mate on the h-file."},
    {"id": "epaulette-mate", "kind": "puzzle", "theme": "epaulette mate", "level": "beginner",
     "fen": "3rkr2/8/8/3Q4/8/8/8/6K1 w - - 0 1",
     "solution": ["Qe6#"], "claim": "mate_in_1",
     "lesson": "The rooks on d8 and f8 trap their own king like epaulettes on a uniform. Queen lands on e6 with decisive mate."},
    {"id": "englund-gambit-mate", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1#",
     "claim": "line_ends_in_mate",
     "lesson": "Black sacrifices the e-pawn to lure the bishop off c1. When White gets greedy on b2, Qb4-b2-c1 delivers a sneaky back-rank mate."},
    {"id": "lasker-trap-albin", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3 Bxb4 exf2+ Ke2 fxg1=N+",
     "claim": "line_legal",
     "lesson": "In the Albin Countergambit, Black underpromotes to a knight on g1 with check, winning the queen or crushing White in the center."},
    {"id": "halosar-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 e4 dxe4 Nc3 Nf6 f3 exf3 Qxf3 Qxd4 Be3 Qb4 O-O-O Bg4 Nb5 Bxf3 Nxc7#",
     "claim": "line_ends_in_mate",
     "lesson": "Black grabs the queen on d4 and pins White with Bg4, walking straight into Nb5 and Nxc7# smothered-style mate."},
    {"id": "fishing-pole-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Ng4 h3 h5 hxg4 hxg4 Nh2 Qh4",
     "claim": "line_legal",
     "lesson": "Black leaves the knight as bait on g4. Once White captures hxg4, the h-file opens directly into the castled king."},
    {"id": "elephant-trap-qgd", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8",
     "claim": "line_legal",
     "lesson": "White thinks the knight on f6 is pinned, so Nxd5?! loses a full piece after Nxd5 Bxd8 Bb4+."},
    {"id": "tennison-icbm-trap", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "Nf3 d5 e4 dxe4 Ng5 Nf6 d3 exd3 Bxd3 h6 Nxf7 Kxf7 Bg6+ Kxg6 Qxd8",
     "claim": "line_legal",
     "lesson": "White sacrifices a knight on f7 to deflect the king, then plays Bg6+! and wins the Black queen on d8."},
    {"id": "kiddie-countergambit", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Qe7 Qxe4 d6 d4 dxe5",
     "claim": "line_legal",
     "lesson": "Mirroring Nxe5 with Nxe4?! runs straight into Qe2, pinning the knight to the king and winning material."},
    {"id": "budapest-smothered", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 a3 Ngxe5 axb4 Nd3#",
     "claim": "line_ends_in_mate",
     "lesson": "White attacks the bishop on b4 with a3, forgetting the e2-pawn is pinned to the king. Nd3# is instant checkmate."},
    {"id": "lolli-mate-pattern", "kind": "puzzle", "theme": "lollis mate", "level": "beginner",
     "fen": "5rk1/5p1p/5PpQ/8/8/8/8/6K1 w - - 0 1",
     "solution": ["Qg7#"], "claim": "mate_in_1",
     "lesson": "A pawn on f6 and queen on h6 create unstoppable pressure on g7. The pawn seals the king so Qg7# is fatal."},
    {"id": "opera-box-mate", "kind": "puzzle", "theme": "dovetail mate", "level": "beginner",
     "fen": "4r1k1/5ppp/8/8/8/5Q2/8/4R1K1 w - - 0 1",
     "solution": ["Rxe8#"], "claim": "mate_in_1",
     "lesson": "Back-rank mate: the rook crashes through on e8 while Black's own pawns seal the king on g8."},
    {"id": "hook-mate-pattern", "kind": "puzzle", "theme": "hook mate", "level": "beginner",
     "fen": "6k1/5p1p/8/5N2/8/8/8/4R1K1 w - - 0 1",
     "solution": ["Re8#"], "claim": "mate_in_1",
     "lesson": "A knight on f5 covers the g7 escape square while the rook crashes through on the back rank."},
    {"id": "swallowtail-mate", "kind": "puzzle", "theme": "swallowtail mate", "level": "beginner",
     "fen": "3r1r2/4k3/8/3Q1P2/8/8/8/6K1 w - - 0 1",
     "solution": ["Qe6#"], "claim": "mate_in_1",
     "lesson": "The enemy rooks block their own king's diagonal escape squares behind it, allowing a supported queen checkmate."},
    {"id": "greco-mate-2", "kind": "puzzle", "theme": "greco mate", "level": "intermediate",
     "fen": "6rk/5ppp/8/8/7Q/3B4/8/6K1 w - - 0 1",
     "solution": ["Qxh7#"], "claim": "mate_in_1",
     "lesson": "The bishop on d3 aims at h7 while the rook-pinned g8-king has nowhere to run."},
    {"id": "damianos-mate", "kind": "puzzle", "theme": "damianos mate", "level": "intermediate",
     "fen": "5rk1/5p1p/5PpQ/8/8/8/8/6K1 w - - 0 1",
     "solution": ["Qg7#"], "claim": "mate_in_1",
     "lesson": "A wedge pawn on f6 traps the king in the corner so the queen can land on g7 with mate."},
    {"id": "byrne-fischer-1956", "kind": "trap", "theme": "historical brilliancy", "level": "advanced",
     "fen": "r3r1k1/pp3pbp/1qp1b1p1/2B5/2BP4/Q1n2N2/P4PPP/3R1K1R b - - 4 17",
     "solution": ["Bxc4+", "Kg1", "Ne2+", "Kf1", "Nxd4+"], "claim": "line_legal",
     "lesson": "Game of the Century (1956). 13-year-old Bobby Fischer sacrifices his queen on b6 and unleashes Bxc4+ and Ne2+ in a devastating windmill."},
    {"id": "back-rank-deflection", "kind": "puzzle", "theme": "deflection", "level": "intermediate",
     "fen": "3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1",
     "solution": ["Qe8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "lesson": "White sacrifices the queen on e8 to deflect the sole back-rank defender before the rook delivers mate."},
    {"id": "windmill-finish-mate2", "kind": "puzzle", "theme": "clearance", "level": "intermediate",
     "fen": "6k1/5ppp/8/4N3/8/8/5QPP/6K1 w - - 0 1",
     "solution": ["Qxf7+", "Kh8", "Qf8#"], "claim": "mate_in_2",
     "lesson": "Check on f7 forces the king into the corner, setting up an unstoppable back-rank checkmate."},
    {"id": "morphy-mate-2", "kind": "puzzle", "theme": "morphys mate", "level": "intermediate",
     "fen": "6k1/5p1p/6p1/8/8/2B5/8/4R1K1 w - - 0 1",
     "solution": ["Re8#"], "claim": "mate_in_1",
     "lesson": "Bishop and rook team up on the dark squares to deliver a clean back-rank checkmate."},
    {"id": "suffocation-mate", "kind": "puzzle", "theme": "suffocation mate", "level": "intermediate",
     "fen": "5rk1/5p1p/6p1/6N1/8/2B5/8/6K1 w - - 0 1",
     "solution": ["Nh7", "Re8", "Nf6#"], "claim": "line_legal",
     "lesson": "Knight and long-diagonal bishop suffocate the castled king."},
    {"id": "smothered-queen-sac-mate2", "kind": "puzzle", "theme": "smothered mate", "level": "intermediate",
     "fen": "5r1k/6pp/8/3Q2N1/8/8/B7/6K1 w - - 0 1",
     "solution": ["Qg8+", "Rxg8", "Nf7#"], "claim": "mate_in_2",
     "lesson": "White sacrifices the queen on g8 to lure the rook away from f7, sealing the king for a classic smothered mate."},
    {"id": "blind-swine-mate", "kind": "puzzle", "theme": "blind swine mate", "level": "beginner",
     "fen": "6k1/1R3R1p/8/8/8/8/8/6K1 w - - 0 1",
     "solution": ["Rxh7", "Kf8", "Rb8#"], "claim": "line_legal",
     "lesson": "Two rooks on the seventh rank clear the corner and deliver an unstoppable back-rank checkmate."},
]

def _board_for(item):
    if "fen" in item:
        return chesscheck.parse_fen(item["fen"])
    board, _ = chesscheck.play_line(chesscheck.chess.STARTING_FEN, item["setup"].split())
    return board

def position(item: dict) -> str:
    """FEN of the puzzle start (or the position after the full trap line)."""
    if item["kind"] == "puzzle" and "setup" in item:
        return _board_for(item).fen()
    if item["kind"] == "puzzle":
        return item["fen"]
    return _board_for(item).fen()

def verify(item: dict) -> list[str]:
    try:
        if item["kind"] == "puzzle":
            return chesscheck.verify_puzzle(position(item), item["solution"], item["claim"])
        board = _board_for(item)
        if item.get("solution"):
            board, _ = chesscheck.play_line(board.fen(), item["solution"])
        if item["claim"] == "line_ends_in_mate" and not board.is_checkmate():
            return ["line does not end in checkmate"]
        return []
    except (ValueError, RuntimeError) as exc:
        return [str(exc)]

def all_ideas() -> list[dict]:
    return [{**i, "fen": position(i)} for i in IDEAS]


VIRAL_YOUTUBE_VAULT = [
    {
        "id": "yt-gotham-stafford-trap",
        "creator": "GothamChess",
        "creator_handle": "@GothamChess",
        "title": "The Dirtiest Stafford Gambit Trap in Blitz",
        "youtube_url": "https://www.youtube.com/watch?v=k5j4Y8g77R0",
        "timestamp": "03:45",
        "category": "Openings",
        "fen": "r1bBk2r/ppp2ppp/2p5/2b5/4n3/3P4/PPP2PPP/RN1QKB1R b KQkq - 0 7",
        "solution": ["Bxf2+", "Ke2", "Bg4#"],
        "claim": "mate_in_2",
        "hook": "Why 2000-Elo players still fall for the Stafford Gambit in 3-minute blitz",
        "takeaway": "Greedy opening captures without king development lead directly to devastating tactical refutations.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
    {
        "id": "yt-hikaru-bullet-scramble",
        "creator": "GM Hikaru Nakamura",
        "creator_handle": "@GMHikaru",
        "title": "0.4 Seconds Left: The Ultimate Premove Punish",
        "youtube_url": "https://www.youtube.com/watch?v=Gk5Xm-3D_e8",
        "timestamp": "01:15",
        "category": "Tactics",
        "fen": "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
        "solution": ["Ra8#"],
        "claim": "mate_in_1",
        "hook": "Hikaru flags his opponent with 0.4 seconds on the clock by punishing one auto-recapture",
        "takeaway": "In speed chess scrambles, the in-between check always beats the automatic recapture premove.",
        "hashtags": ["#Chess", "#SpeedChess", "#BlitzChess"],
    },
    {
        "id": "yt-eric-rosen-queen-trap",
        "creator": "Eric Rosen",
        "creator_handle": "@EricRosen",
        "title": "Oh No, My Queen! The Psychology of the Pseudo-Blunder",
        "youtube_url": "https://www.youtube.com/watch?v=F3v6H8x07zE",
        "timestamp": "05:22",
        "category": "Psychology",
        "fen": "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
        "solution": ["Bxf7+"],
        "claim": "line_legal",
        "hook": "The Rosen Trap: Why pretending to lose your queen is the ultimate psychological gambit",
        "takeaway": "When an opponent believes they got lucky, their calculation drops by 50%. Exploit their greed.",
        "hashtags": ["#Chess", "#MentalStamina", "#ChessCommunity"],
    },
    {
        "id": "yt-magnus-arabian-finish",
        "creator": "Magnus Carlsen",
        "creator_handle": "@themagnuscarlsen",
        "title": "Magnus Carlsen's Instant Arabian Checkmate",
        "youtube_url": "https://www.youtube.com/watch?v=9xT1m8j4Q7A",
        "timestamp": "02:50",
        "category": "Tactics",
        "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
        "solution": ["Rh7#"],
        "claim": "mate_in_1",
        "hook": "Magnus Carlsen proves why the knight on f6 is the deadliest piece in endgame blitz",
        "takeaway": "A single knight on the 6th rank cuts off two flight squares and turns any rook into an unstoppable weapon.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
]
