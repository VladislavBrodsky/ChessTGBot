# FEN vs PGN: One Position or the Whole Chess Game?

**Academy · 4 min read · Published December 10, 2026**

A chess board image can show where every piece stands and still leave out the game. It may not say whose turn it is, whether either side can castle, or what happened on the previous move. Chess has two useful text formats for different jobs: FEN describes a position; PGN records a game.

Choose FEN when you need to share or load one exact position. Choose PGN when you want someone to replay the moves. If analysis starts from a puzzle or custom setup, PGN can carry both the starting FEN and the moves played from there.

## FEN is a snapshot with six fields

Forsyth–Edwards Notation (FEN) writes a position as six space-separated fields: piece placement, active colour, castling availability, en passant target, halfmove clock and fullmove number. The first field is the familiar board in compact form. The other five preserve details that a picture cannot establish.

- **Piece placement:** ranks run from 8 down to 1; numbers represent consecutive empty squares.
- **Active colour:** `w` means White moves next; `b` means Black.
- **Castling availability:** `KQkq` lists retained rights; a dash means none.
- **En passant target:** the square created by the immediately preceding two-square pawn move, or a dash when there is no target.
- **Halfmove clock:** the count since the last pawn move or capture, used by draw rules.
- **Fullmove number:** starts at 1 and advances after Black's move.

## PGN records the route through the position

Portable Game Notation (PGN) stores a game's move text, usually in Standard Algebraic Notation (SAN), alongside tags such as the players, event, date, result and starting position when relevant. A PGN can also contain comments or variations. A collection may place multiple game records one after another.

Here is a short legal opening sequence: **1. e4 e5 2. Nf3 Nc6**. Replay it from the standard starting position and the board reaches the position shown below. The move list tells you how the knights and pawns got there; the FEN tells you the board state at that moment.

**Position FEN:** `r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3`

> After 1. e4 e5 2. Nf3 Nc6 · White to move

## A FEN does not contain the missing history

The position above has a white king and rook on their starting squares, but the FEN's castling field—not their appearance—says which castling rights remain. The same placement could follow different move histories and have different rights. FEN also does not preserve earlier moves, comments, or the players' names. Use the PGN or another game record when that context matters.

The halfmove and fullmove counters are useful context, but they do not reconstruct the game. If you only have a FEN, you can continue from that position; you cannot infer the exact sequence that led to it.

## A PGN can start from a custom position

The formats work together. A PGN for a game that starts from the normal initial board can list its moves directly. For a nonstandard starting position, the PGN specification uses the `SetUp` tag with value `1` and a `FEN` tag containing the initial position, then records the moves from that setup. This is useful for studies, composed positions and analysis that begins partway through a game.

> Need one board state? Share FEN. Need the path and context? Share PGN.

## Which format should you send?

- Send FEN to load one position into a compatible board or analysis tool.
- Send PGN to review a game, replay moves or preserve comments and result tags.
- For a custom-start game, check that the PGN includes its setup and FEN tags.
- When sharing a position from a real game, include the PGN or game link if the prior moves matter.

A handy mental model: FEN is the frame; PGN is the route. They are complementary formats, not competing answers. Keep the position exact, and choose the record that carries the context your reader needs.

**Source:** [Portable Game Notation Specification and Implementation Guide](https://www.saremba.de/chessgml/standards/pgn/pgn-complete.htm)
