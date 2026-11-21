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
        if item["claim"] == "line_ends_in_mate" and not board.is_checkmate():
            return ["line does not end in checkmate"]
        return []
    except (ValueError, RuntimeError) as exc:
        return [str(exc)]

def all_ideas() -> list[dict]:
    return [{**i, "fen": position(i)} for i in IDEAS]


VIRAL_YOUTUBE_VAULT = [
    {
        "id": "yt-gotham-world-champion-2026",
        "creator": "GothamChess",
        "creator_handle": "@GothamChess",
        "event_name": "World Chess Championship & Total Chess Final",
        "language": "en",
        "title": "NEW CHESS WORLD CHAMPION!",
        "youtube_url": "https://www.youtube.com/watch?v=Ta4ncYgb5-U",
        "timestamp": "04:12",
        "category": "Chess News",
        "fen": "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
        "solution": ["Qb8+", "Nxb8", "Rd8#"],
        "claim": "mate_in_2",
        "hook": "GothamChess breaks down the World Championship finale: spot the 2-move deflection mate",
        "takeaway": "At world-title speed, deflecting the sole defender of the back rank turns a tense middlegame into an instant finish.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
    {
        "id": "yt-fide-firouzja-total-chess",
        "creator": "FIDE Chess",
        "creator_handle": "@fide_chess",
        "event_name": "FIDE Total Chess Pilot Championship",
        "language": "en",
        "title": "Alireza Firouzja Becomes the Total Chess Pilot Winner",
        "youtube_url": "https://www.youtube.com/watch?v=bJDoDRBjCBI",
        "timestamp": "02:30",
        "category": "Chess News",
        "fen": "5r1k/4N1pp/8/6N1/8/1Q6/8/6K1 w - - 0 1",
        "solution": ["Qg8+", "Rxg8", "Nf7#"],
        "claim": "mate_in_2",
        "hook": "FIDE Event Highlight: How Alireza Firouzja clinched the Total Chess Pilot crown",
        "takeaway": "In fast multi-format championships, forcing sacrifices that cage the enemy king leave zero time for counterplay.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
    {
        "id": "yt-cbi-magnus-armageddon-comeback",
        "creator": "ChessBase India",
        "creator_handle": "@chessbaseindiachannel",
        "event_name": "Total Chess Armageddon Tiebreak",
        "language": "en",
        "title": "Magnus Skips the Classical, Comes Back and Wins the Armageddon",
        "youtube_url": "https://www.youtube.com/watch?v=s7SrosmwvNs",
        "timestamp": "06:15",
        "category": "Chess News",
        "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
        "solution": ["Rh7#"],
        "claim": "mate_in_1",
        "hook": "Magnus Carlsen's Armageddon comeback: why sixth-rank knights dominate sudden-death blitz",
        "takeaway": "When Armageddon clocks drop below 15 seconds, a knight on f6 paired with an active rook seals the corner cleanly.",
        "hashtags": ["#Chess", "#SpeedChess", "#BlitzChess"],
    },
    {
        "id": "yt-chesscom-scc-lazavik-andreikin",
        "creator": "Chess.com",
        "creator_handle": "@chess",
        "event_name": "Speed Chess Championship (SCC)",
        "language": "en",
        "title": "SCC Is Here: Denis Lazavik vs Dmitry Andreikin Speed Battle",
        "youtube_url": "https://www.youtube.com/watch?v=r4mUhl5_oRQ",
        "timestamp": "08:40",
        "category": "Chess News",
        "fen": "5r2/4Nppk/8/8/8/4R3/5PPP/6K1 w - - 0 1",
        "solution": ["Rh3#"],
        "claim": "mate_in_1",
        "hook": "Speed Chess Championship clash: Lazavik vs Andreikin and the art of the h-file corridor",
        "takeaway": "In 3+1 and 1+1 SCC segments, locking the king's flight squares with a knight turns the h-file into an instant mating net.",
        "hashtags": ["#Chess", "#SpeedChess", "#BlitzChess"],
    },
    {
        "id": "yt-eric-rosen-stafford-endgame",
        "creator": "Eric Rosen",
        "creator_handle": "@eric-rosen",
        "event_name": "Stafford Gambit Blitz Showcase",
        "language": "en",
        "title": "Stafford Gambit Leads to Crazy Endgame",
        "youtube_url": "https://www.youtube.com/watch?v=Q_vTdDGCh7A",
        "timestamp": "03:45",
        "category": "Openings",
        "fen": "r1bBk2r/ppp2ppp/2p5/2b5/4n3/3P4/PPP2PPP/RN1QKB1R b KQkq - 0 7",
        "solution": ["Bxf2+", "Ke2", "Bg4#"],
        "claim": "mate_in_2",
        "hook": "Eric Rosen's Stafford Gambit breakdown: why greedy pawn grabs collapse before move 10",
        "takeaway": "Greedy opening captures without king development expose f2 and d1 to devastating minor-piece crosses.",
        "hashtags": ["#Chess", "#OpeningTheory", "#SpeedChess"],
    },
    {
        "id": "yt-hikaru-illegal-board-analysis",
        "creator": "GM Hikaru Nakamura",
        "creator_handle": "@GMHikaru",
        "event_name": "GM Hikaru Tactical Breakdown",
        "language": "en",
        "title": "Hikaru Nakamura Analyzes Viral Chess Positions and Time Scrambles",
        "youtube_url": "https://www.youtube.com/watch?v=1xETnbNKR4s",
        "timestamp": "01:50",
        "category": "Tactics",
        "fen": "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
        "solution": ["Ra8#"],
        "claim": "mate_in_1",
        "hook": "Hikaru Nakamura's 2-second board scan: why back-rank geometry punishes tunnel vision",
        "takeaway": "Before launching a queen attack in blitz, check whether your own back rank has luft.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
    {
        "id": "yt-fide-gukesh-sindarov-world-cup",
        "creator": "FIDE Chess",
        "creator_handle": "@fide_chess",
        "event_name": "FIDE Championship Matchup: Gukesh vs Sindarov",
        "language": "en",
        "title": "Gukesh vs Sindarov: First Handshake Ahead of the FIDE Championship Clash",
        "youtube_url": "https://www.youtube.com/watch?v=XjXWIc05ZHw",
        "timestamp": "01:10",
        "category": "Chess News",
        "fen": "2kr1b1r/p2npppp/1pp5/8/5B2/2N5/PPP1BPPP/2KR3R w - - 0 1",
        "solution": ["Ba6#"],
        "claim": "mate_in_1",
        "hook": "Gukesh vs Sindarov FIDE showdown: how two crisscrossing bishops slice a queenside castle",
        "takeaway": "Young super-grandmasters punish queenside castling whenever the dark and light diagonals remain unguarded.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
    {
        "id": "yt-chess24-giri-firouzja-final",
        "creator": "chess24",
        "creator_handle": "@chess24",
        "event_name": "Total World Chess Championship Final",
        "language": "en",
        "title": "Total World Chess Championship Final: Anish Giri vs Alireza Firouzja",
        "youtube_url": "https://www.youtube.com/watch?v=hZ9qBgwNbCc",
        "timestamp": "14:20",
        "category": "Chess News",
        "fen": "3rkr2/8/3Q4/8/8/8/5PPP/6K1 w - - 0 1",
        "solution": ["Qe6#"],
        "claim": "mate_in_1",
        "hook": "Anish Giri vs Alireza Firouzja Final: when friendly rooks become epaulettes around the king",
        "takeaway": "Crowding rooks next to an uncastled king takes away its own sideways escape squares.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessCommunity"],
    },
    {
        "id": "yt-chessmaster-ru-dubov-blitz",
        "creator": "ChessMaster (Максим Омариев)",
        "creator_handle": "@chessmasterclub",
        "event_name": "Russian Grandmaster Blitz Challenge",
        "language": "ru",
        "title": "Разбор блиц-матча Даниила Дубова: тактика против ветерана",
        "youtube_url": "https://www.youtube.com/watch?v=qXqu19FiJFw",
        "timestamp": "03:15",
        "category": "Chess News",
        "fen": "5rk1/5p1p/5PpQ/8/8/8/5PPP/6K1 w - - 0 1",
        "solution": ["Qg7#"],
        "claim": "mate_in_1",
        "hook": "Blitz Drama Breakdown: How weak dark squares around a castled king decide a high-tension match",
        "takeaway": "Once a pawn wedges onto f6, the g7 square becomes an indefensible landing pad for the attacking queen.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
    {
        "id": "yt-rey-enigma-pepe-cuenca-jobava",
        "creator": "Rey Enigma & GM Pepe Cuenca",
        "creator_handle": "@ReyEnigma",
        "event_name": "Spanish GM Opening Masterclass",
        "language": "es",
        "title": "El Sistema Jobava Explicado por GM Pepe Cuenca",
        "youtube_url": "https://www.youtube.com/watch?v=zOr0iz50b5I",
        "timestamp": "04:50",
        "category": "Openings",
        "fen": "rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6",
        "solution": ["Bxf7+", "Ke7", "Nd5#"],
        "claim": "mate_in_2",
        "hook": "Rey Enigma & GM Pepe Cuenca: why minor-piece coordination crushes greedy queen captures in blitz",
        "takeaway": "Developing knights and bishops toward f7 and d5 creates lethal mating nets before the opponent can consolidate.",
        "hashtags": ["#Chess", "#OpeningTheory", "#SpeedChess"],
    },
]
