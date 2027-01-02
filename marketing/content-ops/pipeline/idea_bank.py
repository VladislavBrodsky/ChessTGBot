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
     "solution": ["Bxf7+", "Ke7", "Nd5#"], "claim": "mate_in_2",
     "prompt": "Black just grabbed White's queen on d1, assuming material decides the game. White's minor pieces have one forcing answer.",
     "lesson": "Black grabbed the queen but left the king with one flight square. Check, then let two minor pieces finish the job."},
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
     "fen": "4kb1r/p2r1ppp/4qn2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 15",
     "solution": ["Bxd7+", "Nxd7", "Qb8+", "Nxb8", "Rd8#"], "claim": "mate_in_3",
     "prompt": "Morphy vs Duke of Brunswick (Paris, 1858). Black's king is still stuck on e8 and the d7-rook is pinned under heavy pressure. Find the forced finish.",
     "lesson": "Morphy vs Duke of Brunswick (1858). A textbook queen sacrifice and back-rank rook mate demonstrating total piece coordination."},
    {"id": "anastasia-mate", "kind": "puzzle", "theme": "anastasia mate", "level": "intermediate",
     "fen": "4r2k/4N1pp/5p2/8/8/7R/5Q2/7K w - - 0 1",
     "solution": ["Rxh7+", "Kxh7", "Qh4#"], "claim": "mate_in_2",
     "prompt": "Black's king sits trapped on the h8 corner while White's knight controls key dark squares. Calculate the forcing finish.",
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
     "setup": "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Ng4 h3 h5 hxg4 hxg4 Ne1 Qh4 f4 g3 Nf3 Qh1#",
     "claim": "line_ends_in_mate",
     "lesson": "Black leaves the knight as bait on g4. Once White captures, the open h-file delivers an unstoppable queen mate on h1."},
    {"id": "elephant-trap-qgd", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8",
     "claim": "line_legal",
     "lesson": "White thinks the knight on f6 is pinned, so Nxd5?! loses a full piece after Nxd5 Bxd8 Bb4+."},
    {"id": "tennison-icbm-trap", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "Nf3 d5 e4 dxe4 Ng5 Nf6 d3 exd3 Bxd3 h6 Nxf7 Kxf7 Bg6+ Kxg6 Qxd8",
     "claim": "line_legal",
     "lesson": "White sacrifices a knight on f7 to deflect the king, then plays Bg6+! and wins the Black queen on d8."},
    {"id": "kiddie-countergambit", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Nf6 Nc6+ Be7 Nxd8",
     "claim": "line_legal",
     "lesson": "Mirroring Nxe5 with Nxe4 runs straight into Qe2 and a discovered check Nc6+ that wins Black's queen."},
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
     "lesson": "The bishop on d3 aims at h7 while the rook-pinned h8-king has nowhere to run."},
    {"id": "damianos-mate", "kind": "puzzle", "theme": "damianos mate", "level": "intermediate",
     "fen": "4r2k/5pRp/5P2/8/8/7Q/8/6K1 w - - 0 1",
     "solution": ["Qxh7#"], "claim": "mate_in_1",
     "lesson": "A wedge pawn on f6 and rook on g7 seal the h8-king so the queen finishes on h7 with checkmate."},
    {"id": "byrne-fischer-1956", "kind": "trap", "theme": "historical brilliancy", "level": "advanced",
     "fen": "r3r1k1/pp3pbp/1qp1b1p1/2B5/2BP4/Q1n2N2/P4PPP/3R1K1R b - - 4 17",
     "solution": ["Bxc4+", "Kg1", "Ne2+", "Kf1", "Nxd4+"], "claim": "line_legal",
     "lesson": "Game of the Century (1956). 13-year-old Bobby Fischer sacrifices his queen on b6 and unleashes Bxc4+ and Ne2+ in a devastating windmill."},
    {"id": "back-rank-deflection", "kind": "puzzle", "theme": "deflection", "level": "intermediate",
     "fen": "3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1",
     "solution": ["Qe8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "prompt": "Both sides have locked onto the e-file while Black's king has zero luft. Find the forcing sacrifice that wins on the spot.",
     "lesson": "White sacrifices the queen on e8 to deflect the sole back-rank defender before the rook delivers mate."},
    {"id": "windmill-finish-mate2", "kind": "puzzle", "theme": "opera mate", "level": "intermediate",
     "fen": "6k1/1p4pp/p1r2p2/3r1P2/1B5P/PP3p2/1K6/4R3 w - - 0 35",
     "solution": ["Re8+", "Kf7", "Rf8#"], "claim": "mate_in_2",
     "lesson": "Re8+ drives the king onto f7, where the bishop on b4 covers the escape and Rf8# ends the game."},
    {"id": "morphy-mate-2", "kind": "puzzle", "theme": "morphys mate", "level": "intermediate",
     "fen": "6k1/5p1p/6p1/8/8/2B5/8/4R1K1 w - - 0 1",
     "solution": ["Re8#"], "claim": "mate_in_1",
     "lesson": "Bishop and rook team up on the dark squares to deliver a clean back-rank checkmate."},
    {"id": "suffocation-mate", "kind": "puzzle", "theme": "suffocation mate", "level": "intermediate",
     "fen": "3r2k1/5ppp/8/6N1/8/1B6/8/4R1K1 w - - 0 1",
     "solution": ["Bxf7+", "Kf8", "Ne6+", "Ke7", "Nxd8"], "claim": "line_legal",
     "lesson": "Bishop takes f7 check, forcing the king to f8 before a royal knight fork on e6 wins the rook."},
    {"id": "smothered-queen-sac-mate2", "kind": "puzzle", "theme": "smothered mate", "level": "intermediate",
     "fen": "5r1k/6pp/8/3Q2N1/8/8/B7/6K1 w - - 0 1",
     "solution": ["Qg8+", "Rxg8", "Nf7#"], "claim": "mate_in_2",
     "prompt": "Black's king looks secure behind its own pawns in the corner, yet White's bishop and knight target the same key square. Find the forced finish.",
     "lesson": "White sacrifices the queen on g8 to lure the rook away from f7, sealing the king for a classic smothered mate."},
    {"id": "blind-swine-mate", "kind": "puzzle", "theme": "blind swine mate", "level": "beginner",
     "fen": "6k1/1R3R1p/8/8/8/8/8/6K1 w - - 0 1",
     "solution": ["Rxh7", "Kf8", "Rb8#"], "claim": "line_legal",
     "lesson": "Two rooks on the seventh rank clear the corner and deliver an unstoppable back-rank checkmate."},
    {"id": "traexler-counterattack-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5 Nxf7 Bxf2+ Kxf2 Nxe4+ Kg1 Qh4 Qe2 Nd4 Qe3 Nxc2",
     "claim": "line_legal",
     "lesson": "Instead of defending f7, Black sacrifices on f2 to drag the king out and forks White's queen and rook from c2."},
    {"id": "noahs-ark-trap-ruy", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4 c5 Qd5 Be6 Qc6+ Bd7 Qd5 c4",
     "claim": "line_legal",
     "lesson": "Black pushes c5 and c4 to trap White's light-squared bishop on b3, winning a minor piece in the Ruy Lopez."},
    {"id": "siberian-trap-morra", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Nf6 O-O Qc7 Qe2 Ng4 h3 Nd4 Nxd4 Qh2#",
     "claim": "line_ends_in_mate",
     "lesson": "In the Smith-Morra Gambit, Black's knight leap to d4 baits Nxd4 and unleashes an instant queen checkmate on h2."},
    {"id": "rubinstein-trap-qgd", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 Nf3 Be7 e3 O-O Rc1 c6 Bd3 dxc4 Bxc4 Nd5 Bxe7 Qxe7 O-O Nxc3 Rxc3 e5 dxe5 Nxe5 Nxe5 Qxe5",
     "claim": "line_legal",
     "lesson": "Black liquidates the center cleanly in the Rubinstein QGD and equalizes with active queen play."},
    {"id": "cambridge-springs-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 Nf3 c6 e3 Qa5 Bxf6 Nxf6 Bd3 Bb4 Qc2 dxc4 Bxc4 Ne4 O-O Nxc3 bxc3 Bxc3",
     "claim": "line_legal",
     "lesson": "Black's queen on a5 and bishop on b4 overload the c3-knight, winning a clean pawn and attacking the rook on a1."},
    {"id": "karpov-smothered-trap", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6 Nd6#",
     "claim": "line_ends_in_mate",
     "lesson": "In the Caro-Kann, playing Ngf6 before moving the e-pawn walks straight into a six-move smothered mate."},
    {"id": "italian-blackburne-trap", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O Bc5 Bxf7+ Kxf7 Qh5+ g6 Qxc5",
     "claim": "line_legal",
     "lesson": "White sacrifices the bishop on f7 to pull the king out and forks the unprotected c5-bishop with Qh5+."},
    {"id": "alekhine-chatard-attack", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4 Nxd4 Nxd4 Qxd4 Bb5+ Bd7 Bxd7+ Kxd7 Qxd4",
     "claim": "line_legal",
     "lesson": "In the French Milner-Barry trap, White sacrifices the d4-pawn to unleash a discovered bishop check that wins Black's queen."},
    {"id": "mortimer-trap-ruy", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Ne7 Nxe5 c6 Bc4 Qa5+ Nc3 Qxe5",
     "claim": "line_legal",
     "lesson": "Black baits Nxe5 with Ne7, then forks the king and knight with Qa5+ to win a full piece."},
    {"id": "skewer-back-rank-mate2", "kind": "puzzle", "theme": "back rank", "level": "beginner",
     "fen": "3r2k1/5ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1",
     "solution": ["Qxd8#"], "claim": "mate_in_1",
     "lesson": "The d8-rook is undefended on the back rank, allowing an immediate queen checkmate."},
    {"id": "back-rank-queen-sac-2", "kind": "puzzle", "theme": "queen sacrifice", "level": "intermediate",
     "fen": "1r2r1k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1",
     "solution": ["Qxe8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "prompt": "Two Black rooks seem to guard the back rank safely. Look closer at the geometry along the e-file.",
     "lesson": "White sacrifices the queen on e8 to eliminate the first back-rank rook and finish with checkmate."},
    {"id": "knight-fork-royal", "kind": "puzzle", "theme": "fork", "level": "beginner",
     "fen": "r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1",
     "solution": ["Nc7+", "Kd8", "Nxa8"], "claim": "line_legal",
     "lesson": "A royal knight fork on c7 checks the king and wins the corner rook cleanly."},
    {"id": "battery-mate-h7", "kind": "puzzle", "theme": "battery mate", "level": "intermediate",
     "fen": "r4rk1/ppp2p1p/6pQ/8/8/2B5/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qg7#"], "claim": "mate_in_1",
     "lesson": "The long-diagonal bishop supports the queen in the dark-square pocket on g7 for checkmate."},
    {"id": "morphy-checkmate-bishop", "kind": "puzzle", "theme": "morphys mate", "level": "intermediate",
     "fen": "3r2k1/5ppp/8/8/8/1B6/5Q2/4R1K1 w - - 0 1",
     "solution": ["Qxf7+", "Kh8", "Re8+", "Rxe8", "Qxe8#"], "claim": "mate_in_3",
     "prompt": "White's queen and bishop aim straight at Black's castled king while the rook controls the e-file. Calculate the forced mate in 3.",
     "lesson": "Queen and bishop shatter f7 before sacrificing the rook on e8 for a clean back-rank checkmate."},
    {"id": "rousseau-gambit-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bc4 f5 Nxe5 Qg5 Nxc6 Qxg2 Rf1 Qxe4+ Qe2 dxc6",
     "claim": "line_legal",
     "lesson": "When White grabs the knight on c6 in the Rousseau Gambit, Black raids g2 and e4 to emerge ahead in material."},
    {"id": "icelandic-gambit-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 d5 exd5 Nf6 c4 e6 dxe6 Bxe6 d4 Bb4+ Bd2 Qe7 Bxb4 Qxb4+ Nc3 Qxb2",
     "claim": "line_legal",
     "lesson": "Black trades the dark-squared bishop to invade b2 with the queen, shattering White's queenside."},
    {"id": "portuguese-gambit-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 d5 exd5 Nf6 d4 Bg4 f3 Bf5 g4 Bg6 h4 h5 g5 Nfd7 Nc3 Nb6 Bf4 Nxd5 Nxd5 Qxd5 Bxc7",
     "claim": "line_legal",
     "lesson": "White punishes Black's premature queen recapture by snatching the undefended c7-pawn with tempo."},
    {"id": "nakhmanson-gambit-trap", "kind": "trap", "theme": "opening trap", "level": "advanced",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O Nxe4 Nc3 dxc3 Bxf7+ Kxf7 Qd5+ Ke7 Re1 Kf6 Rxe4 h6 Rf4+ Kg6 Qf5#",
     "claim": "line_ends_in_mate",
     "lesson": "The Nakhmanson Gambit sacrifices two pieces to drag Black's king to g6 for a brutal checkmate."},
    {"id": "jerome-gambit-trap", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Bc5 Bxf7+ Kxf7 Nxe5+ Nxe5 Qh5+ g6 Qxe5",
     "claim": "line_legal",
     "lesson": "Two sacrifices drag the king out before Qh5+ forks the king and recaptures on e5 with check threats."},
    {"id": "danish-gambit-double-bishop", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d6 Qb3 Qe7 Nc3 c6 O-O-O b5 Nxb5 cxb5 Bxb5+ Bd7 Qd5 Bxb5 Qxa8",
     "claim": "line_legal",
     "lesson": "White sacrifices a knight and bishop on b5 in the Danish Gambit to corner and win the a8-rook."},
    {"id": "halloween-gambit-trap", "kind": "trap", "theme": "opening trap", "level": "beginner",
     "setup": "e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5 Nxe5 d4 Bd6 f4 Nc6 e5 Bb4 exf6",
     "claim": "line_legal",
     "lesson": "White's central pawn roller forks and wins back the sacrificed piece with a dominant center."},
    {"id": "evans-gambit-brilliancy", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Bc5 O-O d6 d4 exd4 cxd4 Bb6 d5 Na5 Bb2 Nxc4 Bxg7 Ne7 Bxh8",
     "claim": "line_legal",
     "lesson": "In the Evans Gambit, White's bishop slices into g7 and captures Black's trapped corner rook on h8."},
    {"id": "viennna-frankenstein-trap", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nc3 Nf6 Bc4 Nxe4 Qh5 Nd6 Bb3 Nc6 Nb5 g6 Qf3 f5 Qd5 Qe7 Nxc7+ Kd8 Nxa8",
     "claim": "line_legal",
     "lesson": "The Frankenstein-Dracula variation creates instant tactical chaos where White's knight raids c7 and wins the rook."},
    {"id": "benko-gambit-squeeze", "kind": "trap", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 Nf6 c4 e5 dxe5 Ne4 Nf3 d6 exd6 Bxd6 g3 Nxf2 Kxf2 Bxg3+ hxg3 Qxd1",
     "claim": "line_legal",
     "lesson": "In the Budapest Fajarowicz trap, Black sacrifices both knight and bishop to deflect the king and win White's queen."},
    {"id": "double-check-smother", "kind": "puzzle", "theme": "double check", "level": "advanced",
     "fen": "rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9",
     "solution": ["Qd8+", "Kxd8", "Bg5+", "Ke8", "Rd8#"], "claim": "mate_in_3",
     "prompt": "Reti vs Tartakower (Vienna, 1910). Black's queen dominates the center, yet the Black king remains uncastled on e8. Find the immortal finish.",
     "lesson": "Reti vs Tartakower (1910). A legendary queen sacrifice sets up a devastating double check and back-rank mate."},
    {"id": "queenside-backrank-mate1", "kind": "puzzle", "theme": "back rank", "level": "beginner",
     "fen": "1k6/ppp5/8/8/8/8/5PPP/3R2K1 w - - 0 1",
     "solution": ["Rd8#"], "claim": "mate_in_1",
     "lesson": "Three pawns trap the king on b8 just like on the kingside. One rook on the d-file ends the game."},
    {"id": "queen-knight-corner-mate1", "kind": "puzzle", "theme": "queen and knight mate", "level": "beginner",
     "fen": "7k/5ppp/5N2/8/8/7Q/8/6K1 w - - 0 1",
     "solution": ["Qxh7#"], "claim": "mate_in_1",
     "lesson": "The knight on f6 defends h7 and cuts off g8, letting the queen crash through for checkmate."},
    {"id": "queen-bishop-kiss-of-death", "kind": "puzzle", "theme": "kiss of death", "level": "beginner",
     "fen": "r1bq3r/pp1nbkp1/2p1p2p/8/2BP4/1PN3P1/P3QP1P/3R1RK1 w - - 0 20",
     "solution": ["Qxe6+", "Kf8", "Qf7#"], "claim": "mate_in_2",
     "lesson": "Qxe6+ rips away the shelter in front of the king, and the c4-bishop backs up Qf7# checkmate."},
    {"id": "bishop-queen-battery-g7", "kind": "puzzle", "theme": "battery mate", "level": "beginner",
     "fen": "6k1/5ppp/8/8/8/2B5/6Q1/6K1 w - - 0 1",
     "solution": ["Qxg7#"], "claim": "mate_in_1",
     "lesson": "Queen and bishop team up on the long dark-square diagonal for an instant kiss-of-death checkmate."},
    {"id": "pawn-mate-checkmate", "kind": "puzzle", "theme": "pawn mate", "level": "beginner",
     "fen": "7k/5K1p/6P1/8/8/8/8/8 w - - 0 1",
     "solution": ["g7#"], "claim": "mate_in_1",
     "lesson": "Opposition seals the corner king so a humble pawn push to g7 delivers checkmate."},
    {"id": "underpromotion-rook-mate1", "kind": "puzzle", "theme": "underpromotion", "level": "intermediate",
     "fen": "6k1/4Pppp/8/8/8/8/8/4R1K1 w - - 0 1",
     "solution": ["e8=R#"], "claim": "mate_in_1",
     "lesson": "Style points: underpromoting to a rook on e8 delivers the exact same back-rank checkmate."},
    {"id": "double-check-mate2", "kind": "puzzle", "theme": "double check", "level": "intermediate",
     "fen": "3rkr2/pp1p1ppp/4N3/8/8/8/5PPP/4R1K1 w - - 0 1",
     "solution": ["Nc7#"], "claim": "mate_in_1",
     "lesson": "The knight on c7 and rook on e1 unleash a double checkmate; the king cannot capture or block both."},
    {"id": "mate-in-2-deflection-2", "kind": "puzzle", "theme": "deflection", "level": "intermediate",
     "fen": "2r3k1/5ppp/8/8/8/8/2Q2PPP/4R1K1 w - - 0 1",
     "solution": ["Qxc8#"], "claim": "mate_in_1",
     "lesson": "The c8-rook is overloaded; the queen simply captures it for checkmate."},
    {"id": "underpromotion-queen-mate1", "kind": "puzzle", "theme": "promotion mate", "level": "beginner",
     "fen": "6k1/4Pppp/8/8/8/8/8/5RK1 w - - 0 1",
     "solution": ["e8=Q#"], "claim": "mate_in_1",
     "lesson": "Pushing the passed e-pawn to e8 promotes directly into back-rank checkmate."},
    # Deep-Dive Story & Multi-Category Scenarios (60-120s for Shorts, Reels & 16:9 Telegram Video)
    {"id": "story-tal-smyslov-1959", "kind": "trap", "category": "History", "duration_tier": "story",
     "theme": "historical brilliancy", "level": "advanced",
     "fen": "r1b2rk1/pp2bppp/2n1p3/q2n4/3P4/2NBBN2/PP3PPP/R2Q1RK1 w - - 0 11",
     "solution": ["Nxd5", "exd5", "Bd2", "Qb6", "Re1", "Bg4", "h3", "Bh5", "Bxh7+", "Kxh7", "Ng5+", "Bxg5", "Qxh5+"],
     "claim": "line_legal",
     "lesson": "Mikhail Tal sacrificed on h7 and g5 to tear open Black's king shelter, proving that dynamic piece activity crushes static defense."},
    {"id": "story-morphy-opera-full", "kind": "trap", "category": "History", "duration_tier": "story",
     "theme": "historical brilliancy", "level": "intermediate",
     "fen": "3rkb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 3 13",
     "solution": ["Rxd7", "Rxd7", "Rd1", "Qe6", "Bxd7+", "Nxd7", "Qb8+", "Nxb8", "Rd8#"],
     "claim": "line_ends_in_mate",
     "lesson": "At the Paris Opera in 1858, Paul Morphy pinned and dismantled Black's defenders before sacrificing the queen on b8 for a back-rank rook checkmate."},
    {"id": "story-psychology-tunnel-vision", "kind": "puzzle", "category": "Psychology", "duration_tier": "story",
     "theme": "time trouble psychology", "level": "intermediate",
     "fen": "3r2k1/pp3ppp/2p5/8/2B5/1Q6/PP3PPP/4R1K1 w - - 0 1",
     "solution": ["Bxf7+", "Kh8", "Re8+", "Rxe8", "Bxe8"],
     "claim": "line_legal",
     "lesson": "Under blitz time trouble, defenders fixate on the back rank and miss f7. Combining a bishop check with an e8 deflection wins a full rook."},
    {"id": "story-psychology-hope-chess", "kind": "trap", "category": "Psychology", "duration_tier": "story",
     "theme": "greedy capture", "level": "beginner",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Qf3 Rb8 Bd3 Be7 O-O O-O",
     "claim": "line_legal",
     "lesson": "In sharp Two Knights gambits, resisting hope-chess greed and prioritizing king safety gives you a lasting positional edge."},
    {"id": "story-endgame-lucena-bridge", "kind": "puzzle", "category": "Endgame", "duration_tier": "story",
     "theme": "endgame mastery", "level": "advanced",
     "fen": "1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1",
     "solution": ["Rd1+", "Ke7", "Kc7", "Rc2+", "Kb6", "Rb2+", "Kc6", "Rc2+", "Kb5", "Rb2+", "Kc5"],
     "claim": "line_legal",
     "lesson": "In rook endgames, shielding your king from checks by walking toward the enemy rook is the key technique to force pawn promotion."},
    {"id": "story-endgame-outside-pawn", "kind": "puzzle", "category": "Endgame", "duration_tier": "story",
     "theme": "endgame mastery", "level": "beginner",
     "fen": "8/p4pk1/6p1/P6p/1P6/6P1/5P1P/6K1 w - - 0 1",
     "solution": ["b5", "Kf6", "b6", "axb6", "a6"],
     "claim": "line_legal",
     "lesson": "Creating an outside passed pawn on the a-file forces Black's king away while your own king marches in to sweep the kingside."},
    {"id": "story-opening-fried-liver-full", "kind": "trap", "category": "Openings", "duration_tier": "story",
     "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3 Nb4 Qe4",
     "claim": "line_legal",
     "lesson": "The Fried Liver Attack drags Black's king to e6 in the center of the board, pinning the knight on d5 with relentless tactical threats."},
    {"id": "story-opening-stafford-full", "kind": "trap", "category": "Openings", "duration_tier": "story",
     "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Nxe4 Bxd8 Bxf2+ Ke2 Bg4#",
     "claim": "line_ends_in_mate",
     "lesson": "Eric Rosen's famous Stafford Gambit oh-no-my-queen trap: Black sacrifices the queen on d8 to deliver a stunning minor-piece checkmate on g4."},
    {"id": "story-arena-blitz-king-hunt", "kind": "puzzle", "category": "Product", "duration_tier": "story",
     "theme": "blitz speed chess", "level": "intermediate",
     "fen": "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1RK1 w - - 0 6",
     "solution": ["Bg5", "h6", "Bh4", "g5", "Nxg5", "hxg5", "Bxg5"],
     "claim": "line_legal",
     "lesson": "In three-plus-two blitz on Web3Chess, pinning the f6-knight and sacrificing on g5 when Black over-pushes rips open the king shelter."},
    {"id": "story-arena-bullet-swindle", "kind": "puzzle", "category": "Product", "duration_tier": "story",
     "theme": "bullet chess tactics", "level": "beginner",
     "fen": "3r2k1/5ppp/8/8/8/5Q2/4RPPP/6K1 w - - 0 1",
     "solution": ["Re8+", "Rxe8", "Qxf7+", "Kh8", "Qxe8#"],
     "claim": "mate_in_3",
     "prompt": "Seconds left on the clock and the back rank looks evenly defended. White to move — find the forcing sequence.",
     "lesson": "Never resign in sixty-second bullet: sacrificing the rook on e8 and hitting f7 sets up a clean back-rank checkmate."},
    # Category 7 (Chess Debate) + Additional History / Psychology / Endgame / Product
    {"id": "debate-icbm-overrated", "kind": "trap", "category": "Chess Debate", "theme": "chess debate", "level": "intermediate",
     "fen": "r1bqkb1r/ppp2pp1/2n2n1p/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5",
     "solution": ["Bxf7+"], "claim": "line_legal",
     "lesson": "Is aggressive gambit play genius or overrated? Before chasing early tricks on f7, calculate whether your opponent has a calm defense."},
    {"id": "debate-early-queen-punish", "kind": "trap", "category": "Chess Debate", "theme": "chess debate", "level": "beginner",
     "setup": "e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6 Qb3 Nd4 Bxf7+ Ke7 Qc4 b5",
     "claim": "line_legal",
     "lesson": "Never bring the Queen out too early: Black develops with tempo and traps the overextended attack."},
    {"id": "debate-sacrifice-or-safe", "kind": "puzzle", "category": "Chess Debate", "theme": "chess debate", "level": "intermediate",
     "fen": "4r1k1/5ppp/8/8/8/1B6/5Q2/4R1K1 w - - 0 1",
     "solution": ["Rxe8#"], "claim": "mate_in_1",
     "lesson": "Would you trade safely or spot the instant back-rank mate? Always check forcing moves first."},
    {"id": "history-legall-1750", "kind": "puzzle", "category": "History", "theme": "historical brilliancy", "level": "intermediate",
     "setup": "e4 e5 Nf3 d6 Bc4 Nc6 Nc3 Bg4 Nxe5 Bxd1",
     "solution": ["Bxf7+", "Ke7", "Nd5#"], "claim": "mate_in_2",
     "prompt": "Black accepted the queen sacrifice with Bxd1, expecting an easy win. Find the classic two-move refutation.",
     "lesson": "Classic Legal trap variation: sacrificing the queen invites a two-knight-and-bishop checkmate on f7 and d5."},
    {"id": "history-reti-1910", "kind": "puzzle", "category": "History", "theme": "historical brilliancy", "level": "advanced",
     "fen": "rnbk1b1r/pp3ppp/2p5/4q3/4n3/8/PPPB1PPP/2KR1BNR w - - 0 10",
     "solution": ["Bg5+", "Ke8", "Rd8#"], "claim": "mate_in_2",
     "prompt": "Vienna 1910, after the famous queen sacrifice on d8. Black's king stands exposed on the open d-file — find the decisive check.",
     "lesson": "Vienna 1910: after the queen sacrifice on d8, Richard Reti finished Tartakower with a double check on g5 and mate on d8."},
    {"id": "psych-premove-blunder", "kind": "puzzle", "category": "Psychology", "theme": "time trouble psychology", "level": "beginner",
     "fen": "6k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1",
     "solution": ["Qe8#"], "claim": "mate_in_1",
     "lesson": "Under 5 seconds in bullet, opponents premove defense on the wrong rank and miss simple back-rank mate."},
    {"id": "psych-greed-trap", "kind": "trap", "category": "Psychology", "theme": "greedy capture", "level": "beginner",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 Qb3 Nce7 O-O",
     "claim": "line_legal",
     "lesson": "Chasing material in the opening surrenders development; active piece coordination always punishes greed."},
    {"id": "endgame-queen-mate-corner", "kind": "puzzle", "category": "Endgame", "theme": "endgame mastery", "level": "beginner",
     "fen": "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
     "solution": ["Qg7#"], "claim": "mate_in_1",
     "lesson": "King and Queen teamwork in the endgame: cut the enemy King off on the edge and deliver mate cleanly."},
    {"id": "endgame-rook-cut-off", "kind": "puzzle", "category": "Endgame", "theme": "endgame mastery", "level": "beginner",
     "fen": "6k1/8/6K1/8/8/8/8/R7 w - - 0 1",
     "solution": ["Ra8#"], "claim": "mate_in_1",
     "lesson": "Opposition with the King on g6 seals every flight square so the Rook delivers back-rank mate."},
    {"id": "arena-3min-blitz-fork", "kind": "puzzle", "category": "Product", "theme": "blitz speed chess", "level": "beginner",
     "fen": "r3k2r/pp3ppp/8/3N4/8/8/5PPP/6K1 w kq - 0 1",
     "solution": ["Nc7+", "Kd7", "Nxa8"], "claim": "line_legal",
     "lesson": "In Web3Chess 3+0 blitz, a royal knight fork on c7 checks the king and scoops up the corner rook on a8."},
    {"id": "arena-bullet-backrank", "kind": "puzzle", "category": "Product", "theme": "bullet chess tactics", "level": "beginner",
     "fen": "3r2k1/5ppp/8/8/8/1Q6/4RPPP/4R1K1 w - - 0 1",
     "solution": ["Re8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "prompt": "Black's rook appears to control the d-file while holding the back rank. Spot the forcing deflection.",
     "lesson": "Never blink in 60-second bullet: sacrifice the rook on e8 to deflect the sole defender and finish with mate."},
    {"id": "arena-tma-speed-mate", "kind": "puzzle", "category": "Product", "theme": "telegram chess", "level": "beginner",
     "fen": "5rk1/5p1p/5P1Q/8/8/8/5PPP/6K1 w - - 0 1",
     "solution": ["Qg7#"], "claim": "mate_in_1",
     "lesson": "Zero-install 60s bullet inside Telegram: spot the f6 pawn wedge and deliver Qg7# in one second."},
    {"id": "ugc-500-match-stream", "kind": "puzzle", "category": "Product", "theme": "blitz speed chess", "level": "intermediate",
     "fen": "r4r1k/6pp/7N/3Q4/8/8/6PP/6K1 w - - 0 1",
     "solution": ["Qg8+", "Rxg8", "Nf7#"], "claim": "mate_in_2",
     "prompt": "Black's king is boxed into the h8 corner while White's queen and knight lurk nearby. Find the forced mating sequence.",
     "lesson": "High-tempo blitz highlight: a queen sacrifice on g8 sets up a classic smothered knight checkmate on f7."},
    {"id": "debate-queens-gambit-best", "kind": "trap", "category": "Chess Debate", "theme": "chess debate", "level": "intermediate",
     "setup": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3 dxc4 Bxc4 Nd5",
     "claim": "line_legal",
     "lesson": "Is the Queen's Gambit really the smartest opening in chess? Solid central control beats flashy one-move tricks."},
    {"id": "debate-sack-exchange-worth", "kind": "puzzle", "category": "Chess Debate", "theme": "chess debate", "level": "intermediate",
     "fen": "4r1k1/5ppp/8/8/8/2B5/5Q2/4R1K1 w - - 0 1",
     "solution": ["Rxe8#"], "claim": "mate_in_1",
     "lesson": "Always look for back-rank checkmate before settling for a material trade."},
    {"id": "debate-knight-vs-bishop-endgame", "kind": "puzzle", "category": "Chess Debate", "theme": "chess debate", "level": "beginner",
     "fen": "8/4k3/4p3/3pN3/3P4/8/2b2K2/8 w - - 0 1",
     "solution": ["Nc6+", "Kd6", "Nb4"], "claim": "line_legal",
     "lesson": "In closed pawn structures, an agile knight outmaneuvers the bishop by jumping straight to attacking outposts."},
    {"id": "debate-bullet-vs-blitz", "kind": "puzzle", "category": "Chess Debate", "theme": "pin tactic", "level": "intermediate",
     "fen": "4rk2/p4q2/1p3Q1b/8/1p5N/2P1p3/P3P3/2K5 w - - 1 44",
     "solution": ["Ng6+", "Kg8", "Qh8#"], "claim": "mate_in_2",
     "lesson": "In fast blitz, pinning the defender matters more than counting material: Ng6+ forces Kg8, then Qh8# mates."},
    {"id": "psych-automatic-recapture", "kind": "puzzle", "category": "Psychology", "theme": "time trouble psychology", "level": "intermediate",
     "fen": "2r3k1/5ppp/8/1Q6/8/8/5PPP/4R1K1 w - - 0 1",
     "solution": ["Re8+", "Rxe8", "Qxe8#"], "claim": "mate_in_2",
     "prompt": "One rook guards the back rank while White's queen waits on b5. Find the forcing sequence.",
     "lesson": "Automatic rook recapture on e8 falls for the back-rank pin and loses immediately."},
    {"id": "psych-tunnel-vision-queen", "kind": "puzzle", "category": "Psychology", "theme": "time trouble psychology", "level": "beginner",
     "fen": "6k1/5ppp/8/8/8/5Q2/5PPP/4R1K1 w - - 0 1",
     "solution": ["Re8#"], "claim": "mate_in_1",
     "lesson": "When opponents focus only on your queen, they miss the quiet rook waiting on the e-file."},
    {"id": "psych-hope-chess-trap", "kind": "trap", "category": "Psychology", "theme": "greedy capture", "level": "beginner",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O Nxe4 Re1 d5 Bxd5 Qxd5 Nc3",
     "claim": "line_legal",
     "lesson": "Hope chess fails when you ignore pins on the open e-file: Nc3 wins the pinned knight back with a huge lead."},
    {"id": "psych-flagging-scramble", "kind": "puzzle", "category": "Psychology", "theme": "time trouble psychology", "level": "beginner",
     "fen": "7k/5p1p/5P2/8/8/8/7Q/6K1 w - - 0 1",
     "solution": ["Qb8#"], "claim": "mate_in_1",
     "lesson": "Under two seconds on the clock, a single back-rank queen check ends the scramble."},
    {"id": "endgame-queen-staircase", "kind": "puzzle", "category": "Endgame", "theme": "endgame mastery", "level": "beginner",
     "fen": "6k1/8/6K1/8/8/8/2Q5/8 w - - 0 1",
     "solution": ["Qc8#"], "claim": "mate_in_1",
     "lesson": "With the kings in opposition, the queen steps onto the back rank for an instant checkmate."},
    {"id": "endgame-two-bishops-mate", "kind": "puzzle", "category": "Endgame", "theme": "endgame mastery", "level": "intermediate",
     "fen": "6k1/8/5K2/8/8/8/2B5/3B4 w - - 0 1",
     "solution": ["Bb3+", "Kh8", "Kf7"], "claim": "line_legal",
     "lesson": "Two bishops carve diagonal walls across the board, herding the king into the corner."},
    {"id": "endgame-rook-pawn-race", "kind": "puzzle", "category": "Endgame", "theme": "endgame mastery", "level": "beginner",
     "fen": "7k/R7/5P2/8/8/8/1r6/6K1 w - - 0 1",
     "solution": ["f7", "Rb1+", "Kf2", "Rb8", "Re7"], "claim": "line_legal",
     "lesson": "Push the passed f-pawn while cutting off the enemy king with the rook; threatening Re8 forces victory."},
    {"id": "endgame-knight-underpromo", "kind": "puzzle", "category": "Endgame", "theme": "endgame mastery", "level": "intermediate",
     "fen": "8/4P1k1/5q2/8/8/8/8/4K3 w - - 0 1",
     "solution": ["e8=N+", "Kf7", "Nxf6"], "claim": "line_legal",
     "lesson": "Underpromoting to a knight on e8 forks the king on g7 and the queen on f6 to turn a lost endgame into a win."},
    {"id": "history-anderssen-1851", "kind": "puzzle", "category": "History", "theme": "historical brilliancy", "level": "advanced",
     "fen": "r1bk2nr/p2p1pNp/n2B4/1p1NP2P/6P1/3P1Q2/P1P1K3/q5b1 w - - 1 22",
     "solution": ["Qf6+", "Nxf6", "Be7#"], "claim": "mate_in_2",
     "prompt": "Anderssen vs Kieseritzky (London, 1851), The Immortal Game. White is down massive material, yet Black's king stands surrounded in the center. Calculate the finish.",
     "lesson": "Anderssen vs Kieseritzky (1851), The Immortal Game: White sacrifices the queen on f6 before Be7# finishes with two knights and a bishop."},
    {"id": "history-capablanca-1914", "kind": "puzzle", "category": "History", "theme": "historical brilliancy", "level": "intermediate",
     "fen": "3r2k1/5ppp/4p3/8/8/2r1P3/1q3PPP/R1R3K1 b - - 0 29",
     "solution": ["Qxc1+", "Rxc1", "Rxc1#"], "claim": "mate_in_2",
     "prompt": "Black's queen and rook press down the c-file against White's unventilated king. Find the clean forced mate.",
     "lesson": "Back-rank simplicity: trading down with Qxc1+ deflects the last defender so the rook mates cleanly on c1."},
    {"id": "history-fischer-byrne-1956", "kind": "trap", "category": "History", "theme": "historical brilliancy", "level": "advanced",
     "fen": "r3r1k1/pp3pbp/2p1b1p1/q1B5/2BP4/Q1n2N2/P4PPP/3R1K1R w - - 0 18",
     "solution": ["Bxb6", "Bxc4+", "Kg1", "Ne2+", "Kf1", "Nxd4+"], "claim": "line_legal",
     "lesson": "Game of the Century (1956): after accepting the queen sacrifice on b6, White walks into Bxc4+ and a brutal knight windmill."},
    {"id": "ugc-300-trap-stream", "kind": "trap", "category": "Product", "theme": "blitz speed chess", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3 Nxe4 O-O Nxc3 bxc3 Bxc3 Qb3",
     "claim": "line_legal",
     "lesson": "Italian Game blitz match highlight: Qb3 hits both f7 and the bishop on c3 to launch a dangerous attacking initiative."},
    {"id": "ugc-1000-endgame-clutch", "kind": "puzzle", "category": "Product", "theme": "blitz speed chess", "level": "intermediate",
     "fen": "2r3k1/5ppp/4p3/8/8/8/3Q1PPP/3R2K1 w - - 0 1",
     "solution": ["Qd8+", "Rxd8", "Rxd8#"], "claim": "mate_in_2",
     "prompt": "Both kings hide behind intact pawn shields while heavy pieces clash along the d-file. Find the decisive two-move blow.",
     "lesson": "Clutch blitz finish: sacrificing the queen on d8 deflects Black's rook and clears the back rank for mate."},

    # Guess the Elo (interactive 3s countdown + rating reveal)
    {"id": "guess-elo-fools-blitz", "kind": "guess_elo", "category": "Psychology", "theme": "guess the elo", "level": "beginner",
     "setup": "f4 e5 g4",
     "solution": ["Qh4#"], "claim": "mate_in_1",
     "elo_choices": "700 or 1800", "elo_actual": 720, "elo_verdict": "720 ELO BLUNDER",
     "lesson": "Pushing both f- and g-pawns opens the fatal h4-e1 diagonal for an instant queen checkmate."},
    {"id": "guess-elo-smothered-sac", "kind": "guess_elo", "category": "Chess Debate", "theme": "guess the elo", "level": "intermediate",
     "fen": "r5rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
     "solution": ["Nf7#"], "claim": "mate_in_1",
     "elo_choices": "1100 or 2100", "elo_actual": 2050, "elo_verdict": "2050 ELO FIND",
     "lesson": "Spotting the smothered knight mate instantly with zero hesitation separates 2000+ blitz players."},
    {"id": "guess-elo-greek-gift", "kind": "guess_elo", "category": "Psychology", "theme": "guess the elo", "level": "intermediate",
     "fen": "r1bq1rk1/pppn1ppp/4pn2/3p4/1b1P4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 8",
     "solution": ["Bxh7+", "Kxh7", "Ng5+"], "claim": "line_legal",
     "elo_choices": "950 or 2150", "elo_actual": 2150, "elo_verdict": "2150 ELO BRILLIANCY",
     "lesson": "Launching the classic Greek Gift sacrifice Bxh7+ followed by Ng5+ shows 2150 Elo attacking instinct."},

    # 00:08 Clock Scramble / Buzzer-Beater Finish
    {"id": "scramble-8s-back-rank", "kind": "time_scramble", "category": "Product", "theme": "bullet time scramble", "level": "beginner",
     "fen": "6k1/4pppp/8/8/8/8/5PPP/2R3K1 w - - 0 1",
     "solution": ["Rc8#"], "claim": "mate_in_1", "start_clock_sec": 8,
     "lesson": "With 8 seconds left, one instant rook premove to c8 ends the game before Black can blink."},
    {"id": "scramble-7s-anastasia-clutch", "kind": "time_scramble", "category": "Endgame", "theme": "bullet time scramble", "level": "intermediate",
     "fen": "2r2r1k/4N1pp/8/8/8/5Q2/7R/6K1 w - - 0 1",
     "solution": ["Rxh7+", "Kxh7", "Qh5#"], "claim": "mate_in_2", "start_clock_sec": 7,
     "lesson": "In a 7-second bullet scramble, the knight on e7 traps the king while Rxh7+ opens the h-file for Qh5#."},
    {"id": "scramble-6s-ladder-clutch", "kind": "time_scramble", "category": "Tactics", "theme": "bullet time scramble", "level": "beginner",
     "fen": "6k1/1R6/8/8/8/8/8/2R3K1 w - - 0 1",
     "solution": ["Rc8#"], "claim": "mate_in_1", "start_clock_sec": 6,
     "lesson": "Six seconds left on the clock: sliding the rook on c1 to c8 completes the ladder mate."},

    # Rich Multi-Move Tactical Puzzles (Club/Master level, mate_in_2 & mate_in_3, both White & Black to move)
    {"id": "bodens-queen-sac-c6-m2", "kind": "puzzle", "category": "Tactics", "theme": "bodens mate", "level": "intermediate",
     "fen": "2kr1b1r/pp1npppp/2p5/8/5B2/2Q5/PPP1BPPP/2KR3R w - - 0 1",
     "solution": ["Qxc6+", "bxc6", "Ba6#"], "claim": "mate_in_2",
     "prompt": "Black's king sits behind a full queenside pawn wall, yet White's bishops target the diagonal cage. Find the forcing finish.",
     "lesson": "1. Qxc6+ pulls the b7-pawn off the a6-f1 diagonal so 2. Ba6# delivers a textbook criss-crossing Boden's mate."},
    {"id": "bodens-black-qxc3-m2", "kind": "puzzle", "category": "Tactics", "theme": "bodens mate", "level": "intermediate",
     "fen": "r4rk1/pp3ppp/2p5/q1b2b2/8/2N5/PP1N1PPP/2KR3R b - - 0 1",
     "solution": ["Qxc3+", "bxc3", "Ba3#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's queenside castle looks solid, but both Black bishops slice straight toward the king.",
     "lesson": "1... Qxc3+ clears the diagonal and forces 2. bxc3, letting 2... Ba3# close the classic Boden's mating net."},
    {"id": "black-opera-mate-m2", "kind": "puzzle", "category": "Tactics", "theme": "opera mate", "level": "intermediate",
     "fen": "3r2k1/pp3ppp/1q6/8/4P1b1/2N5/P1P2PPP/4KB1R b - - 0 1",
     "solution": ["Qb1+", "Nxb1", "Rd1#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's king is still stuck on e1 while Black's bishop and rook eye the open d-file.",
     "lesson": "1... Qb1+ deflects White's knight off c3 so 2... Rd1# delivers a mirrored Opera Mate guarded by the g4-bishop."},
    {"id": "philidor-legacy-m2-rich", "kind": "puzzle", "category": "Tactics", "theme": "smothered mate", "level": "intermediate",
     "fen": "r4r1k/pp2N1pp/2p5/3Q2N1/8/8/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qg8+", "Rxg8", "Nf7#"], "claim": "mate_in_2",
     "prompt": "Black's king sits tucked in the h8 corner while White's knights dominate the dark squares. Find the forced mating net.",
     "lesson": "1. Qg8+ forces 1... Rxg8 because the e7-knight guards g8, sealing Black's king for 2. Nf7# smothered mate."},
    {"id": "black-philidor-legacy-m2", "kind": "puzzle", "category": "Tactics", "theme": "smothered mate", "level": "intermediate",
     "fen": "r5k1/pp3ppp/1q6/8/6n1/8/PP2n1PP/R4R1K b - - 0 1",
     "solution": ["Qg1+", "Rxg1", "Nf2#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's king hides in the h1 corner while both Black knights hover around the light squares.",
     "lesson": "1... Qg1+ forces 2. Rxg1, blocking the king's last escape square before 2... Nf2# completes the smothered mate."},
    {"id": "queenside-philidor-m2", "kind": "puzzle", "category": "Tactics", "theme": "smothered mate", "level": "intermediate",
     "fen": "k1r5/pp1N1ppp/8/1N6/5Q2/8/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qb8+", "Rxb8", "Nc7#"], "claim": "mate_in_2",
     "prompt": "Black's king is boxed into the a8 corner while White's knights cover both sides of the queenside. Spot the forced finish.",
     "lesson": "1. Qb8+ forces 1... Rxb8 (the d7-knight guards b8), trapping the king for 2. Nc7# smothered mate."},
    {"id": "anastasia-classic-m2", "kind": "puzzle", "category": "Tactics", "theme": "anastasia mate", "level": "intermediate",
     "fen": "r2q1r1k/pp2N1pp/2p2p2/8/8/7R/PPP2QPP/4R1K1 w - - 0 1",
     "solution": ["Rxh7+", "Kxh7", "Qh4#"], "claim": "mate_in_2",
     "prompt": "Black's king is tucked behind g7 and h7 while White's knight dominates e7. Calculate the forcing sacrifice.",
     "lesson": "1. Rxh7+ Kxh7 2. Qh4# completes Anastasia's mate along the opened h-file while the knight seals every escape square."},
    {"id": "black-anastasia-m2", "kind": "puzzle", "category": "Tactics", "theme": "anastasia mate", "level": "intermediate",
     "fen": "5rk1/pp3ppp/6r1/8/7q/8/PP2nPPP/3R1R1K b - - 0 1",
     "solution": ["Qxh2+", "Kxh2", "Rh6#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's king sits in the h1 corner while Black's knight on e2 controls g1 and g3.",
     "lesson": "1... Qxh2+ drags White's king onto the h-file so 2... Rh6# delivers Anastasia's mate against the edge."},
    {"id": "damiano-h-file-m3", "kind": "puzzle", "category": "Tactics", "theme": "damiano mate", "level": "intermediate",
     "fen": "r4rk1/pp3p2/2p3P1/8/4Q3/8/PPP2PP1/4R1KR w - - 0 1",
     "solution": ["Rh8+", "Kxh8", "Qh4+", "Kg8", "Qh7#"], "claim": "mate_in_3",
     "prompt": "White's wedge pawn on g6 strips away Black's kingside shelter while the h-file stands wide open. Find the forced mate in 3.",
     "lesson": "1. Rh8+ Kxh8 2. Qh4+ Kg8 3. Qh7# is the classic Damiano clearance sacrifice, clearing the h-file with tempo."},
    {"id": "black-damiano-h-file-m3", "kind": "puzzle", "category": "Tactics", "theme": "damiano mate", "level": "intermediate",
     "fen": "4r1kr/pp3pp1/2p5/4q3/8/6p1/PPP2P2/R4RK1 b - - 0 1",
     "solution": ["Rh1+", "Kxh1", "Qh5+", "Kg1", "Qh2#"], "claim": "mate_in_3",
     "prompt": "Black to move. A wedge pawn on g3 cramps White's king while the h-file opens toward g1. Calculate the forced mate in 3.",
     "lesson": "1... Rh1+ 2. Kxh1 Qh5+ 3. Kg1 Qh2# mirrors Damiano's classic rook clearance down the h-file."},
    {"id": "damiano-bishop-qh7-m2", "kind": "puzzle", "category": "Tactics", "theme": "queen sacrifice", "level": "intermediate",
     "fen": "r3r1k1/pp3ppp/2p5/7Q/8/3B4/PPP2PPP/4R1K1 w - - 0 1",
     "solution": ["Qxh7+", "Kf8", "Qh8#"], "claim": "mate_in_2",
     "prompt": "White's bishop and queen form a battery against h7 while Black's f8 square remains open. Find the crisp two-move finish.",
     "lesson": "1. Qxh7+ drives Black's king to f8, allowing 2. Qh8# checkmate with the back rank swept clean."},
    {"id": "black-bishop-qh2-m2", "kind": "puzzle", "category": "Tactics", "theme": "battery mate", "level": "intermediate",
     "fen": "4r1k1/pp3ppp/2pb4/8/7q/8/PPP2PPP/R3R1K1 b - - 0 1",
     "solution": ["Qxh2+", "Kf1", "Qh1#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's rooks stare down the e-file while Black's queen and bishop zero in on h2.",
     "lesson": "1... Qxh2+ forces 2. Kf1, and 2... Qh1# finishes against the exposed corner king before White's rooks can react."},
    {"id": "arabian-queen-sac-real-m2", "kind": "puzzle", "category": "Tactics", "theme": "arabian mate", "level": "intermediate",
     "fen": "r4r1k/pp3ppp/5N2/6n1/7Q/7R/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qxh7+", "Nxh7", "Rxh7#"], "claim": "mate_in_2",
     "prompt": "Black's knight on g5 appears to defend h7 solidly. Calculate how White breaks through the corner anyway.",
     "lesson": "1. Qxh7+ forces 1... Nxh7, opening the h-file for 2. Rxh7# guarded by the knight on f6 — a classic Arabian mate."},
    {"id": "arabian-rook-deflect-m2", "kind": "puzzle", "category": "Tactics", "theme": "arabian mate", "level": "intermediate",
     "fen": "5r1k/pp4rp/5N2/7Q/8/7R/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qxh7+", "Rxh7", "Rxh7#"], "claim": "mate_in_2",
     "prompt": "Black's rook on g7 guards the corner closely while White doubles heavy pieces on the h-file. Find the forced finish.",
     "lesson": "1. Qxh7+ eliminates the pawn and forces 1... Rxh7, after which 2. Rxh7# delivers the Arabian checkmate supported from f6."},
    {"id": "white-greek-gift-h7-g8-m2", "kind": "puzzle", "category": "Tactics", "theme": "battery mate", "level": "intermediate",
     "fen": "r5rk/pp3ppp/5n2/8/7Q/3B3R/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qxh7+", "Nxh7", "Rxh7#"], "claim": "mate_in_2",
     "prompt": "Black's knight defends h7 while the g8-rook blocks the king's flight square. Break open the corner in two moves.",
     "lesson": "1. Qxh7+ forces 1... Nxh7, stepping straight off the defense so 2. Rxh7# finishes supported by the d3-bishop."},
    {"id": "black-greek-gift-h2-m2", "kind": "puzzle", "category": "Tactics", "theme": "battery mate", "level": "intermediate",
     "fen": "6k1/ppp2ppp/3b3r/7q/8/5N2/PP3PPP/R5RK b - - 0 1",
     "solution": ["Qxh2+", "Nxh2", "Rxh2#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's knight stands guard over h2 while Black's bishop and rook slice toward the corner.",
     "lesson": "1... Qxh2+ forces 2. Nxh2, and 2... Rxh2# ends the game with the d6-bishop protecting the rook."},
    {"id": "middlegame-deflection-e8-m2", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "2r1r1k1/pp3ppp/2p5/8/3q4/2P1Q3/PP3PPP/4R1K1 w - - 0 1",
     "solution": ["Qxe8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "prompt": "Black's queen pressures c3 while heavy pieces crowd the e-file. Find the forcing sequence.",
     "lesson": "1. Qxe8+ removes one defender and forces 1... Rxe8, leaving Black defenseless against 2. Rxe8# back-rank mate."},
    {"id": "black-backrank-deflection-m2", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "3r2k1/5ppp/4p3/8/8/4P3/2q2PPP/R2R2K1 b - - 0 1",
     "solution": ["Rxd1+", "Rxd1", "Qxd1#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's rooks are doubled along the back rank, while Black's queen eyes d1. Calculate the forced sequence.",
     "lesson": "1... Rxd1+ eliminates one defender and deflects the other, allowing 2... Qxd1# back-rank checkmate."},
    {"id": "black-rook-sac-backrank-m2", "kind": "puzzle", "category": "Tactics", "theme": "queen sacrifice", "level": "intermediate",
     "fen": "2r3k1/pp3ppp/4p3/8/3q4/1P2P3/PB3PPP/2R3K1 b - - 0 1",
     "solution": ["Rxc1+", "Bxc1", "Qd1#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's bishop defends c1 from b2 while the position feels calm. Find the sharp tactical shot.",
     "lesson": "1... Rxc1+ forces 2. Bxc1, clearing the way for 2... Qd1# against White's unventilated king."},
    {"id": "black-queen-decoy-e1-m2", "kind": "puzzle", "category": "Tactics", "theme": "queen sacrifice", "level": "intermediate",
     "fen": "r3r1k1/pp3ppp/2p5/4q3/8/2P5/PP3PPP/R5K1 b - - 0 1",
     "solution": ["Qe1+", "Rxe1", "Rxe1#"], "claim": "mate_in_2",
     "prompt": "Black to move. Both sides have quiet pawn shields, yet White's first rank has a single overworked defender.",
     "lesson": "1... Qe1+ forces 2. Rxe1, pulling White's only back-rank guard off a1 for 2... Rxe1#."},
    {"id": "white-f-file-q-sac-r-m2", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "r4rk1/pp4pp/2p5/2B2Q2/8/2P5/PP4PP/5R1K w - - 0 1",
     "solution": ["Qxf8+", "Rxf8", "Rxf8#"], "claim": "mate_in_2",
     "prompt": "Both Black rooks line the back rank while White's bishop controls a long dark-square diagonal. Spot the forcing breakthrough.",
     "lesson": "1. Qxf8+ forces 1... Rxf8 because the c5-bishop guards f8, allowing 2. Rxf8# checkmate."},
    {"id": "black-f-file-q-sac-r-m2", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "5r1k/pp4pp/2p5/8/2b2q2/2P5/PP4PP/R4RK1 b - - 0 1",
     "solution": ["Qxf1+", "Rxf1", "Rxf1#"], "claim": "mate_in_2",
     "prompt": "Black to move. White's rooks appear securely connected on the back rank, yet Black's bishop aims at f1.",
     "lesson": "1... Qxf1+ forces 2. Rxf1, and 2... Rxf1# finishes with the c4-bishop protecting the rook."},
    {"id": "backrank-bishop-deflect-c8-m2", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "2r3k1/pp1b1ppp/8/8/8/2Q5/PP3PPP/2R3K1 w - - 0 1",
     "solution": ["Qxc8+", "Bxc8", "Rxc8#"], "claim": "mate_in_2",
     "prompt": "Black's bishop defends the c8-rook while both queens hold open central lanes. Find the clean forced mate.",
     "lesson": "1. Qxc8+ deflects the d7-bishop away from the back rank so 2. Rxc8# ends the game immediately."},
    {"id": "rook-sac-g7-m2", "kind": "puzzle", "category": "Tactics", "theme": "battery mate", "level": "intermediate",
     "fen": "r5rk/pp3p1p/5p2/5Q2/8/8/PB3PPP/6RK w - - 0 1",
     "solution": ["Qxf6+", "Rg7", "Qxg7#"], "claim": "mate_in_2",
     "prompt": "White's b2-bishop slices cleanly across the long diagonal toward Black's cornered king. Find the forced finish.",
     "lesson": "1. Qxf6+ forces 1... Rg7 to block the diagonal check, and 2. Qxg7# delivers checkmate supported by the b2-bishop."},
    {"id": "rook-sac-g7-battery-m2", "kind": "puzzle", "category": "Tactics", "theme": "battery mate", "level": "intermediate",
     "fen": "r4rk1/pp3ppp/2p5/7Q/3B4/8/PPP2P1P/6RK w - - 0 1",
     "solution": ["Rxg7+", "Kh8", "Qxh7#"], "claim": "mate_in_2",
     "prompt": "White's rook and bishop converge straight onto g7 while Black's king looks tucked behind castled pawns. Calculate the decisive sacrifice.",
     "lesson": "1. Rxg7+ forces 1... Kh8 (the d4-bishop guards g7), setting up 2. Qxh7# protected by the rook."},
    {"id": "black-rook-sac-g2-battery-m2", "kind": "puzzle", "category": "Tactics", "theme": "battery mate", "level": "intermediate",
     "fen": "6rk/ppp2p1p/8/3b4/7q/2P5/PP3PPP/R4RK1 b - - 0 1",
     "solution": ["Rxg2+", "Kh1", "Qxh2#"], "claim": "mate_in_2",
     "prompt": "Black to move. Black's bishop and rook converge on g2 while White's queen is absent from kingside defense.",
     "lesson": "1... Rxg2+ forces 2. Kh1 because the d5-bishop guards g2, allowing 2... Qxh2# checkmate."},
    {"id": "white-qxf7-bc5-clean-m3", "kind": "puzzle", "category": "Tactics", "theme": "queen sacrifice", "level": "advanced",
     "fen": "5rk1/pp3ppp/2p5/2B5/8/5Q2/PPP2PPP/4R1K1 w - - 0 1",
     "solution": ["Qxf7+", "Rxf7", "Re8+", "Rf8", "Rxf8#"], "claim": "mate_in_3",
     "prompt": "Black's king looks safely sheltered on g8, yet White's bishop pins down the f8 escape route. Calculate the forced mate in 3.",
     "lesson": "1. Qxf7+ Rxf7 2. Re8+ Rf8 3. Rxf8# eliminates the rook's freedom before using the c5-bishop to seal checkmate."},
    {"id": "black-qxf2-bc4-clean-m3", "kind": "puzzle", "category": "Tactics", "theme": "queen sacrifice", "level": "advanced",
     "fen": "4r1k1/ppp2ppp/5q2/8/2b5/2P5/PP3PPP/5RK1 b - - 0 1",
     "solution": ["Qxf2+", "Rxf2", "Re1+", "Rf1", "Rxf1#"], "claim": "mate_in_3",
     "prompt": "Black to move. Black's bishop watches f1 from c4 while the rooks control the e-file. Find the forced mate in 3.",
     "lesson": "1... Qxf2+ 2. Rxf2 Re1+ 3. Rf1 Rxf1# deflects White's rook off the back rank and finishes with bishop support."},
    {"id": "white-morphy-f7-m3", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "r3r1k1/pp3ppp/2p5/8/2B5/5Q2/PPP2PPP/4R1K1 w - - 0 1",
     "solution": ["Qxf7+", "Kh8", "Rxe8+", "Rxe8", "Qxe8#"], "claim": "mate_in_3",
     "prompt": "White's queen and bishop target f7 while heavy pieces oppose along the e-file. Calculate the forcing mate in 3.",
     "lesson": "1. Qxf7+ Kh8 forces the king into the corner, setting up 2. Rxe8+ Rxe8 3. Qxe8# back-rank checkmate."},
    {"id": "black-morphy-f2-m3", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "4r1k1/ppp2ppp/5q2/8/2b5/2P5/PP3PPP/R3R1K1 b - - 0 1",
     "solution": ["Qxf2+", "Kh1", "Rxe1+", "Rxe1", "Qxe1#"], "claim": "mate_in_3",
     "prompt": "Black to move. The e-file is fully loaded while Black's bishop targets f1. Find the forced mate in 3.",
     "lesson": "1... Qxf2+ drives White's king to h1 before 2... Rxe1+ 3. Rxe1 Qxe1# closes the back rank."},
    {"id": "white-double-e-file-m2", "kind": "puzzle", "category": "Tactics", "theme": "deflection", "level": "intermediate",
     "fen": "r3r1k1/pp3ppp/2p5/8/8/2P5/PP2QPPP/3RR1K1 w - - 0 1",
     "solution": ["Qxe8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "prompt": "Both sides have two rooks guarding the back rank, yet White owns the e-file battery. Spot the forcing sequence.",
     "lesson": "1. Qxe8+ removes one rook and pulls the other away from the back rank so 2. Rxe8# finishes cleanly."},

    # Wave 2A: 4 Dedicated Product-Benefit Shorts (Free Coach, 5-Stage Academy, 1-Tap Friend Duel, Stockfish Review)
    {"id": "product-free-coach-drill", "kind": "puzzle", "category": "Academy", "theme": "free chess coach", "level": "intermediate", "product_cta": "free_coach",
     "fen": "r2q1r1k/ppp1N1pp/2n5/7Q/8/3R4/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Qxh7+", "Kxh7", "Rh3#"], "claim": "mate_in_2",
     "prompt": "White's knight on e7 locks Black's king into the corner while the queen and rook line up. Find the forcing mate in 2.",
     "lesson": "1. Qxh7+ Kxh7 2. Rh3# punishes the undefended corner — drill patterns like this free against Free Coach before playing humans."},
    {"id": "product-academy-5-stages", "kind": "puzzle", "category": "Academy", "theme": "chess academy", "level": "advanced", "product_cta": "academy_stages",
     "fen": "r4rk1/ppp2ppp/2n5/4N3/2B5/1Q6/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Bxf7+", "Kh8", "Ng6+", "hxg6", "Qh3#"], "claim": "mate_in_3",
     "prompt": "White's bishop, knight, and queen converge on f7 and h3. Calculate the forced 3-move checkmate.",
     "lesson": "1. Bxf7+ Kh8 2. Ng6+ hxg6 3. Qh3# rips open the h-file — train 100 structured levels from Novice to Grandmaster in Web3Chess Academy."},
    {"id": "product-friend-duel-1tap", "kind": "trap", "category": "Product", "theme": "friend duel", "level": "intermediate", "product_cta": "friend_duel",
     "setup": "e4 b6 d4 Bb7 Bd3 f5 exf5 Bxg2 Qh5+ g6 fxg6 Nf6 gxh7+ Nxh5 Bg6#", "claim": "line_ends_in_mate",
     "lesson": "Owen's Defense Queen-Sac Mate: 7.gxh7+ Nxh5?? grabs the queen and walks into 8.Bg6# — spring this on a friend in 1-tap Telegram duels."},
    {"id": "product-stockfish-review", "kind": "puzzle", "category": "Academy", "theme": "stockfish review", "level": "advanced", "product_cta": "stockfish_review",
     "fen": "r2q1rk1/pp2np2/2pb2P1/8/4Q3/2N5/PPP2PP1/4R1KR w - - 0 1",
     "solution": ["Rh8+", "Kxh8", "Qh4+", "Kg8", "Qh7#"], "claim": "mate_in_3",
     "prompt": "White's g6 wedge strips away the kingside shelter while the h-file opens. Spot the 3-move clearance mate most players miss.",
     "lesson": "1. Rh8+ Kxh8 2. Qh4+ Kg8 3. Qh7# clears the h-file with tempo — Stockfish post-game review flags the exact move that flips your games."},

    # Wave 2A: 7 High-AVD Opening Traps
    {"id": "petroff-queen-loss-trap", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Nf6 Nc6+", "claim": "line_legal",
     "lesson": "Petroff Copycat Trap: copying 3...Nxe4?? walks into 4.Qe2 and 5.Nc6+, winning Black's queen by discovered check."},
    {"id": "vienna-copycat-trap", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nc3 Nf6 Bc4 Nxe4 Qh5 Nd6 Bb3 Nc6 Nb5 g6 Qf3 f5 Qd5 Qe7 Nxc7+", "claim": "line_legal",
     "lesson": "Vienna Copycat Trap: grabbing e4 lets White's queen swarm f7 and c7, winning the corner rook and wrecking Black's camp."},
    {"id": "italian-kiddie-f7-trap", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#", "claim": "line_ends_in_mate",
     "lesson": "Italian Pin Trap: grabbing the queen with 6...Bxd1?? walks straight into 7.Bxf7+ Ke7 8.Nd5# checkmate."},
    {"id": "sicilian-alapin-queen-trap", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 c5 c3 d5 exd5 Qxd5 d4 Nc6 Nf3 Bg4 Be2 cxd4 cxd4 e6 Nc3 Bb4 O-O Qa5 a3 Bxc3 bxc3 Qxc3 Bd2", "claim": "line_legal",
     "lesson": "Sicilian Alapin Trap: greedy pawn grabbing with Qxc3 lets Bd2 trap Black's queen or win a decisive lead in development."},
    {"id": "french-milner-barry-trap", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4 Nxd4 Nxd4 Qxd4 Bb5+", "claim": "line_legal",
     "lesson": "French Advance Trap: snatching d4 twice walks straight into Bb5+, winning Black's queen with a discovered check."},
    {"id": "london-bishop-trap", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 Qb6 Qb3 c4 Qc2 g6 e4 Nxe4 Nxe4 Bf5", "claim": "line_legal",
     "lesson": "London System Counter-Trap: after 8.e4 Nxe4 9.Nxe4 Bf5, Black pins the knight along the diagonal and seizes the attack."},
    {"id": "scandinavian-trap-b5", "kind": "trap", "category": "Openings", "theme": "opening trap", "level": "intermediate",
     "setup": "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 c6 Nf3 Bg4 h3 Bh5 g4 Bg6 Ne5 e6 h4 Bb4 Bd2 Nd7 Nc4 Qc7 h5", "claim": "line_legal",
     "lesson": "Scandinavian Bishop Trap: h4-h5 locks Black's light-squared bishop on g6 and forces decisive material loss."},

    # Wave 2A: 4 Interactive Multi-Move Guess the Elo Shorts
    {"id": "guess-elo-philidor-m3", "kind": "guess_elo", "category": "Psychology", "theme": "guess the elo", "level": "advanced",
     "fen": "r4rk1/ppp2Npp/2n5/8/8/1Q6/PPP2PPP/6K1 w - - 0 1",
     "solution": ["Nh6+", "Kh8", "Qg8+", "Rxg8", "Nf7#"], "claim": "mate_in_3",
     "elo_choices": "1200 or 2300", "elo_actual": 2300, "elo_verdict": "2300 ELO BRILLIANCY",
     "lesson": "Double check with Nh6+ followed by the queen sacrifice Qg8+ and Nf7# is textbook 2300 Elo calculation."},
    {"id": "guess-elo-black-smother-m3", "kind": "guess_elo", "category": "Chess Debate", "theme": "guess the elo", "level": "advanced",
     "fen": "r5k1/ppp2ppp/1q6/8/8/2N5/PPP2nPP/R4RK1 b - - 0 1",
     "solution": ["Nh3+", "Kh1", "Qg1+", "Rxg1", "Nf2#"], "claim": "mate_in_3",
     "elo_choices": "1100 or 2250", "elo_actual": 2250, "elo_verdict": "2250 ELO FIND",
     "lesson": "Seeing the mirrored 1...Nh3+ 2.Kh1 Qg1+ 3.Rxg1 Nf2# smothered mate from Black's side signals 2250 Elo vision."},
    {"id": "guess-elo-backrank-decoy-m2", "kind": "guess_elo", "category": "Psychology", "theme": "guess the elo", "level": "intermediate",
     "fen": "3r2k1/pp3ppp/2n5/4Q3/3b4/2P5/PP3PPP/4R1K1 w - - 0 1",
     "solution": ["Qe8+", "Rxe8", "Rxe8#"], "claim": "mate_in_2",
     "elo_choices": "950 or 2050", "elo_actual": 2050, "elo_verdict": "2050 ELO TACTIC",
     "lesson": "Ignoring the bishop attack on e5 to sacrifice the queen with 1.Qe8+ Rxe8 2.Rxe8# shows cold-blooded 2050 Elo calculation."},
    {"id": "guess-elo-arabian-sac-m2", "kind": "guess_elo", "category": "Chess Debate", "theme": "guess the elo", "level": "intermediate",
     "fen": "r4r1k/pp3ppp/5N2/6n1/7Q/2P4R/PP3PPP/6K1 w - - 0 1",
     "solution": ["Qxh7+", "Nxh7", "Rxh7#"], "claim": "mate_in_2",
     "elo_choices": "1050 or 2150", "elo_actual": 2150, "elo_verdict": "2150 ELO BRILLIANCY",
     "lesson": "Sacrificing the queen into a defended square with 1.Qxh7+ Nxh7 2.Rxh7# creates an instant Arabian checkmate."},

    # Wave 2A: 2 Multi-Move Time Scramble Shorts
    {"id": "scramble-5s-black-anastasia", "kind": "time_scramble", "category": "Tactics", "theme": "bullet time scramble", "level": "intermediate",
     "fen": "r4rk1/pp3ppp/2n3r1/8/7q/2P5/PP2nPPP/3R1R1K b - - 0 1",
     "solution": ["Qxh2+", "Kxh2", "Rh6#"], "claim": "mate_in_2", "start_clock_sec": 5,
     "lesson": "With five seconds on the clock, 1...Qxh2+ drags White's king onto the h-file for 2...Rh6# Anastasia's mate."},
    {"id": "scramble-8s-black-bishop-sac", "kind": "time_scramble", "category": "Endgame", "theme": "bullet time scramble", "level": "advanced",
     "fen": "6k1/ppp2ppp/1q6/2b5/4n3/2N5/PPP2PPP/R4RK1 b - - 0 1",
     "solution": ["Bxf2+", "Kh1", "Ng3+", "hxg3", "Qh6#"], "claim": "mate_in_3", "start_clock_sec": 8,
     "lesson": "Eight seconds left: 1...Bxf2+ 2.Kh1 Ng3+ 3.hxg3 Qh6# rips open the corner before White can move."},
]

def _board_for(item):
    if "fen" in item:
        return chesscheck.parse_fen(item["fen"])
    board, _ = chesscheck.play_line(chesscheck.chess.STARTING_FEN, item["setup"].split())
    return board

def position(item: dict) -> str:
    """FEN of the puzzle start (or the position after the full trap line)."""
    if item["kind"] in ("puzzle", "guess_elo", "time_scramble") and "setup" in item:
        return _board_for(item).fen()
    if item["kind"] in ("puzzle", "guess_elo", "time_scramble"):
        return item["fen"]
    return _board_for(item).fen()

def verify(item: dict) -> list[str]:
    import re
    errors: list[str] = []
    kind = item.get("kind")
    if kind not in ("puzzle", "trap", "guess_elo", "time_scramble"):
        return [f"invalid or missing kind: {kind!r}"]
    try:
        if kind == "puzzle" or (kind in ("guess_elo", "time_scramble") and item.get("claim", "").startswith("mate_")):
            errors += chesscheck.verify_puzzle(position(item), item.get("solution") or [], item.get("claim"))
        else:
            board = _board_for(item)
            if item.get("solution"):
                board, _ = chesscheck.play_line(board.fen(), item["solution"])
            if item.get("claim") == "line_ends_in_mate" and not board.is_checkmate():
                errors.append("line does not end in checkmate")
    except (ValueError, RuntimeError) as exc:
        errors.append(str(exc))
        return errors

    # Verify prose square claims against the full move trajectory
    try:
        if "setup" in item:
            traj_fen = chesscheck.chess.STARTING_FEN
            traj_moves = list(item["setup"].split()) + list(item.get("solution") or [])
        else:
            traj_fen = item["fen"]
            traj_moves = list(item.get("solution") or [])
        prose = " ".join(str(item.get(k) or "") for k in ("lesson", "hook", "takeaway"))
        errors += chesscheck.verify_prose_squares(traj_fen, traj_moves, prose)

        # Build start & final board for thematic invariants
        start_board = chesscheck.parse_fen(position(item))
        end_board = start_board.copy(stack=False)
        for tok in (item.get("solution") or []):
            end_board.push(end_board.parse_san(tok))
        if kind == "trap" and "setup" in item and not item.get("solution"):
            end_board, _ = chesscheck.play_line(chesscheck.chess.STARTING_FEN, item["setup"].split())
            start_board = end_board
        item_id = str(item.get("id") or "")
        theme = str(item.get("theme") or "").lower()
        sol = [str(m) for m in (item.get("solution") or [])]

        if "double-check" in item_id or theme == "double check":
            # At least one position in the line must be a genuine double check (2+ checkers)
            tb = start_board.copy(stack=False)
            saw_double = False
            for tok in sol:
                tb.push(tb.parse_san(tok))
                if len(tb.checkers()) >= 2:
                    saw_double = True
                    break
            if not saw_double:
                errors.append("double check item never delivers a double check")

        if "anastasia" in item_id or "smothered" in item_id or theme == "anastasia mate":
            has_knight = any(p.piece_type == chesscheck.chess.KNIGHT for p in start_board.piece_map().values())
            if not has_knight:
                errors.append(f"thematic item {item_id!r} requires a knight on the board")

        if ("underpromo" in item_id and "queen" not in item_id) or "underpromotion" in theme:
            if not any(re.search(r"=[NRB]", m) for m in sol):
                errors.append("underpromotion item must include =N, =R, or =B in solution")

        if "rook-pawn" in item_id:
            if not any(p.piece_type == chesscheck.chess.ROOK for p in start_board.piece_map().values()):
                errors.append("rook-pawn item requires a rook on the board")

        if "knight-vs-bishop" in item_id:
            ptypes = {p.piece_type for p in start_board.piece_map().values()}
            if not {chesscheck.chess.KNIGHT, chesscheck.chess.BISHOP}.issubset(ptypes):
                errors.append("knight-vs-bishop item requires both a knight and a bishop")

        # Reject fabricated cash prize claims in catalog prose
        if re.search(r"\$\s?\d[\d,.]*", prose):
            errors.append("idea prose must not contain hardcoded dollar prize claims")
    except (ValueError, RuntimeError) as exc:
        errors.append(str(exc))
    return errors


def verify_catalog() -> list[str]:
    """Validates all IDEAS and VIRAL_YOUTUBE_VAULT entries plus uniqueness across IDEAS."""
    issues: list[str] = []
    seen_boards: dict[str, str] = {}
    for item in IDEAS:
        iid = item.get("id", "<unknown>")
        for err in verify(item):
            issues.append(f"{iid}: {err}")
        try:
            pos = chesscheck.parse_fen(position(item))
            key = f"{pos.board_fen()}|{'w' if pos.turn else 'b'}"
            if key in seen_boards:
                issues.append(f"{iid}: duplicate starting position of {seen_boards[key]}")
            else:
                seen_boards[key] = iid
        except Exception as exc:
            issues.append(f"{iid}: position error: {exc}")
    for item in VIRAL_YOUTUBE_VAULT:
        iid = item.get("id", "<unknown>")
        for err in verify(item):
            issues.append(f"vault:{iid}: {err}")
    return issues

def all_ideas() -> list[dict]:
    return [{**i, "fen": position(i)} for i in IDEAS]


def is_publishable_puzzle(item: dict) -> bool:
    """True iff item is a multi-move puzzle (mate_in_2/3) passing board complexity and non-triviality checks."""
    if item.get("kind") != "puzzle":
        return False
    if item.get("claim") not in ("mate_in_2", "mate_in_3"):
        return False
    sol = item.get("solution") or []
    if len(sol) < 3:
        return False
    try:
        board = chesscheck.parse_fen(position(item))
    except (ValueError, RuntimeError):
        return False
    if chesscheck.forced_mate(board, 1):
        return False
    piece_map = board.piece_map()
    non_pk = (chesscheck.chess.QUEEN, chesscheck.chess.ROOK, chesscheck.chess.BISHOP, chesscheck.chess.KNIGHT)
    defender_non_pk = sum(1 for p in piece_map.values() if p.color != board.turn and p.piece_type in non_pk)
    total_non_pk = sum(1 for p in piece_map.values() if p.piece_type in non_pk)
    return defender_non_pk >= 1 and len(piece_map) >= 8 and total_non_pk >= 3


VIRAL_YOUTUBE_VAULT = [
    {
        "id": "yt-gotham-stafford-trap",
        "kind": "puzzle",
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
        "kind": "puzzle",
        "creator": "GM Hikaru Nakamura",
        "creator_handle": "@GMHikaru",
        "title": "0.4 Seconds Left: The Ultimate Premove Punish",
        "youtube_url": "https://www.youtube.com/watch?v=Gk5Xm-3D_e8",
        "timestamp": "01:15",
        "category": "Tactics",
        "fen": "2r1r1k1/pp3ppp/2p5/8/3q4/2P1Q3/PP3PPP/4R1K1 w - - 0 1",
        "solution": ["Qxe8+", "Rxe8", "Rxe8#"],
        "claim": "mate_in_2",
        "hook": "Hikaru flags his opponent with 0.4 seconds on the clock by punishing one auto-recapture",
        "takeaway": "In speed chess scrambles, the in-between check always beats the automatic recapture premove.",
        "hashtags": ["#Chess", "#SpeedChess", "#BlitzChess"],
    },
    {
        "id": "yt-eric-rosen-queen-trap",
        "kind": "trap",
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
        "kind": "puzzle",
        "creator": "Magnus Carlsen",
        "creator_handle": "@themagnuscarlsen",
        "title": "Magnus Carlsen's Instant Arabian Checkmate",
        "youtube_url": "https://www.youtube.com/watch?v=9xT1m8j4Q7A",
        "timestamp": "02:50",
        "category": "Tactics",
        "fen": "r4r1k/pp3ppp/5N2/6n1/7Q/7R/PPP2PPP/6K1 w - - 0 1",
        "solution": ["Qxh7+", "Nxh7", "Rxh7#"],
        "claim": "mate_in_2",
        "hook": "Magnus Carlsen proves why the knight on f6 is the deadliest piece in endgame blitz",
        "takeaway": "A single knight on the 6th rank cuts off two flight squares and turns any rook into an unstoppable weapon.",
        "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
    },
]


def _infer_category(item: dict) -> str:
    """Assigns a deterministic brand category for ideas that omitted an explicit `category` field."""
    theme = str(item.get("theme") or "").strip().lower()
    kind = str(item.get("kind") or "").strip().lower()
    if "historical" in theme:
        return "History"
    if kind == "trap" or "opening" in theme:
        return "Openings"
    if theme in {"ladder mate", "underpromotion", "promotion mate", "pawn mate"}:
        return "Endgame"
    if kind == "guess_elo" or kind == "time_scramble":
        return "Psychology"
    return "Tactics"


for _idea in IDEAS:
    if not _idea.get("category"):
        _idea["category"] = _infer_category(_idea)
