import { useId } from "react";

const SQUARES = 8;

/** Deterministic pick so server and client render the same tiles (no hydration drift). */
const PULSING = Array.from({ length: SQUARES * SQUARES }, (_, i) => i).filter(
  (i) => (i * 7 + Math.floor(i / 8) * 3) % 11 === 0,
);

/**
 * Magic UI `AnimatedGridPattern` reshaped into an 8×8 chessboard using a single SVG `<pattern>`
 * plus 6 pulsing overlays (8 SVG children total instead of 64). Decorative only; stops under
 * `prefers-reduced-motion`.
 */
export function ChessGridPattern({ className = "" }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const patternId = `chess-grid-pat-${uid}`;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${SQUARES} ${SQUARES}`}
      preserveAspectRatio="xMidYMid slice"
      className={`chess-grid-pattern pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      <defs>
        <pattern id={patternId} width="2" height="2" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="1" height="1" className="chess-grid-tile" />
          <rect x="1" y="0" width="1" height="1" className="chess-grid-tile" data-dark="" />
          <rect x="0" y="1" width="1" height="1" className="chess-grid-tile" data-dark="" />
          <rect x="1" y="1" width="1" height="1" className="chess-grid-tile" />
        </pattern>
      </defs>
      <rect width={SQUARES} height={SQUARES} fill={`url(#${patternId})`} />
      {PULSING.map((i, pulse) => {
        const x = i % SQUARES;
        const y = Math.floor(i / SQUARES);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={1}
            height={1}
            className="chess-grid-tile chess-grid-tile--pulse"
            style={{ animationDelay: `${4 + (pulse % 6) * 0.7}s` }}
          />
        );
      })}
    </svg>
  );
}
