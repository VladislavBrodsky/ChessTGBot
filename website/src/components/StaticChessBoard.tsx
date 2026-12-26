import { useId } from "react";
import { board } from "../../../design-system/website/tokens";
import { BoardFrame } from "./BoardFrame";

function PiecePaths({ piece }: { piece: string }) {
  const kind = piece.toLowerCase();
  const white = piece === piece.toUpperCase();
  const accentStroke = white ? "#000000" : "#e5e5e5";

  return (
    <>
      {kind === "p" && (
        <>
          <circle cx="24" cy="14" r="6" />
          <path d="M18.5 21.5h11l-2.5 6.5 6 9H15l6-9Z" />
          <path d="M13 37h22l2.5 5h-27Z" />
        </>
      )}
      {kind === "r" && (
        <>
          <path d="M12.5 9h5.5v4.5h3.5V9h5v4.5H30V9h5.5v9.5l-4 3.5 1.5 15H15l1.5-15-4-3.5Z" />
          <path d="M16.5 22h15M15.5 32.5h17" stroke={accentStroke} strokeOpacity={white ? 0.45 : 0.35} strokeWidth="1.3" />
          <path d="M12 37h24l2.5 5h-29Z" />
        </>
      )}
      {kind === "n" && (
        <>
          <path d="M15 37c0-6 3.5-9.5 4.5-13.5-2.5.5-5.5 1.5-7 3.5l-2.5-3.5c1-4.5 5-9.5 9-12.5l1-4.5 4.5 3c2.5 0 6.5 1.5 8.5 6 2 4.5 2 11 1.5 21.5Z" />
          <circle cx="21.5" cy="15.5" r="1.4" fill={accentStroke} stroke="none" />
          <path d="M12 37h24l2.5 5h-29Z" />
        </>
      )}
      {kind === "b" && (
        <>
          <circle cx="24" cy="8.5" r="3" />
          <path d="M24 12c-5.5 3.5-9 9.5-7 16.5L15 37h18l-2-8.5c2-7-1.5-13-7-16.5Z" />
          <path d="M21 19l6 6M19 26h10" stroke={accentStroke} strokeOpacity={white ? 0.65 : 0.55} strokeWidth="1.6" />
          <path d="M13 37h22l2.5 5h-27Z" />
        </>
      )}
      {kind === "q" && (
        <>
          <circle cx="9.5" cy="13.5" r="2.6" />
          <circle cx="16.5" cy="9.5" r="2.6" />
          <circle cx="24" cy="8" r="2.8" />
          <circle cx="31.5" cy="9.5" r="2.6" />
          <circle cx="38.5" cy="13.5" r="2.6" />
          <path d="M10.5 16.5 15.5 33h17l5-16.5-6.5 7L24 11.5l-7 12Z" />
          <path d="M16 29h16" stroke={accentStroke} strokeOpacity={white ? 0.45 : 0.4} strokeWidth="1.3" />
          <path d="M13 33h22l3 9H10Z" />
        </>
      )}
      {kind === "k" && (
        <>
          <path d="M24 5.5v8M19.5 9.5h9" fill="none" stroke={white ? board.pieceWhite.stroke : board.pieceBlack.stroke} strokeWidth="2.4" />
          <path d="M17.5 19c-6-4-10.5 1-8.5 7.5 1.5 4.5 5.5 7 7 10.5h16c1.5-3.5 5.5-6 7-10.5 2-6.5-2.5-11.5-8.5-7.5L24 14.5Z" />
          <path d="M17.5 28h13" stroke={accentStroke} strokeOpacity={white ? 0.45 : 0.4} strokeWidth="1.3" />
          <path d="M13 37h22l2.5 5h-27Z" />
        </>
      )}
    </>
  );
}

function PieceGlyph({ piece }: { piece: string }) {
  const white = piece === piece.toUpperCase();
  const fill = white ? board.pieceWhite.fill : board.pieceBlack.fill;
  const stroke = white ? board.pieceWhite.stroke : board.pieceBlack.stroke;

  return (
    <svg
      viewBox="0 0 48 48"
      fill={fill}
      stroke={stroke}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <PiecePaths piece={piece} />
    </svg>
  );
}

export type BoardArrow = {
  from: string;
  to: string;
  tone?: "win" | "sacrifice";
};

function squareCenter(square: string): { x: number; y: number } | null {
  if (!/^[a-h][1-8]$/.test(square)) return null;
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  return { x: (file + 0.5) * 100, y: (8 - rank + 0.5) * 100 };
}

function TacticalArrowOverlay({ arrow }: { arrow: BoardArrow }) {
  const start = squareCenter(arrow.from);
  const end = squareCenter(arrow.to);
  if (!start || !end) return null;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;

  const ux = dx / len;
  const uy = dy / len;
  const startPad = 22;
  const endPad = 30;
  const headLen = 52;
  const headHalfWidth = 30;

  const x1 = start.x + ux * startPad;
  const y1 = start.y + uy * startPad;
  const tipX = end.x - ux * (endPad - 18);
  const tipY = end.y - uy * (endPad - 18);
  const shaftEndX = tipX - ux * (headLen - 14);
  const shaftEndY = tipY - uy * (headLen - 14);
  const baseX = tipX - ux * headLen;
  const baseY = tipY - uy * headLen;
  const px = -uy * headHalfWidth;
  const py = ux * headHalfWidth;

  const color = arrow.tone === "sacrifice" ? "#f5c451" : "#22c55e";
  const opacity = arrow.tone === "sacrifice" ? 0.92 : 0.86;
  const headPoints = `${tipX},${tipY} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}`;

  return (
    <svg
      viewBox="0 0 800 800"
      className="board-arrow-overlay"
      aria-hidden="true"
    >
      <g
        key={`${arrow.from}-${arrow.to}-${arrow.tone ?? "win"}`}
        className="board-tactical-arrow"
        opacity={opacity}
      >
        <line
          x1={x1}
          y1={y1}
          x2={shaftEndX}
          y2={shaftEndY}
          stroke={color}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <polygon points={headPoints} fill={color} />
      </g>
    </svg>
  );
}

/** Lightweight, deterministic 6-piece board for SSR first paint, error states, and compact previews. */
export function StaticChessBoard({
  fen,
  label,
  compact = false,
  highlights,
  arrow,
  activeSquare,
}: {
  fen: string;
  label?: string;
  compact?: boolean;
  highlights?: Record<string, string>;
  arrow?: BoardArrow;
  activeSquare?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const squares = fen.split(" ")[0].split("/").flatMap((rank) =>
    Array.from(rank).flatMap((piece) => /[1-8]/.test(piece) ? Array(Number(piece)).fill("") : [piece]),
  );

  // Single unified SVG for compact thumbnail previews (~5x fewer DOM nodes than 64 divs + nested SVGs).
  if (compact) {
    const patternId = `sb-pat-${uid}`;
    const uniquePieces = Array.from(new Set(squares.filter(Boolean)));
    const symbolId = (piece: string) =>
      `sb-${uid}-${piece === piece.toUpperCase() ? "w" : "b"}${piece.toLowerCase()}`;

    return (
      <div
        className="overflow-hidden rounded-board border border-line"
        aria-hidden={label ? undefined : true}
        role={label ? "img" : undefined}
        aria-label={label}
      >
        <svg viewBox="0 0 80 80" className="block h-auto w-full" aria-hidden="true">
          <defs>
            <pattern id={patternId} width="20" height="20" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="10" height="10" fill={board.squareLight} />
              <rect x="10" y="0" width="10" height="10" fill={board.squareDark} />
              <rect x="0" y="10" width="10" height="10" fill={board.squareDark} />
              <rect x="10" y="10" width="10" height="10" fill={board.squareLight} />
            </pattern>
            {uniquePieces.map((piece) => {
              const white = piece === piece.toUpperCase();
              return (
                <g
                  key={piece}
                  id={symbolId(piece)}
                  fill={white ? board.pieceWhite.fill : board.pieceBlack.fill}
                  stroke={white ? board.pieceWhite.stroke : board.pieceBlack.stroke}
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform="scale(0.1875)"
                >
                  <PiecePaths piece={piece} />
                </g>
              );
            })}
          </defs>
          <rect width="80" height="80" fill={`url(#${patternId})`} />
          {squares.map((piece, i) => {
            if (!piece) return null;
            const file = i % 8;
            const rank = Math.floor(i / 8);
            return (
              <use
                key={i}
                href={`#${symbolId(piece)}`}
                x={file * 10 + 0.5}
                y={rank * 10 + 0.5}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  const files = "abcdefgh";
  const grid = (
    <div className="static-board">
      {squares.map((piece, i) => {
        const file = i % 8;
        const rank = Math.floor(i / 8);
        const sq = `${files[file]}${8 - rank}`;
        const dark = (file + rank) % 2 === 1;
        const bg = highlights?.[sq] ?? (dark ? board.squareDark : board.squareLight);
        const arrived = activeSquare === sq && Boolean(piece);
        return (
          <div
            key={sq}
            className="static-board-square"
            data-arrived={arrived ? "true" : undefined}
            style={{ background: bg }}
          >
            {piece ? <PieceGlyph key={arrived ? `${piece}-${fen}` : piece} piece={piece} /> : null}
          </div>
        );
      })}
      {arrow && <TacticalArrowOverlay arrow={arrow} />}
    </div>
  );

  return (
    <div role="img" aria-label={label}>
      <BoardFrame notation>{grid}</BoardFrame>
    </div>
  );
}
