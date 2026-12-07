const SQUARES = 8;

/** Deterministic pick so server and client render the same tiles (no hydration drift). */
const PULSING = Array.from({ length: SQUARES * SQUARES }, (_, i) => i).filter(
  (i) => (i * 7 + Math.floor(i / 8) * 3) % 11 === 0,
);

/**
 * Magic UI `AnimatedGridPattern` reshaped into a 64-square chessboard. A handful of botanical-mint
 * squares breathe on staggered delays behind a hero stage or showcase. Decorative only; the
 * pulse is CSS and stops under `prefers-reduced-motion`.
 */
export function ChessGridPattern({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${SQUARES} ${SQUARES}`}
      preserveAspectRatio="xMidYMid slice"
      className={`chess-grid-pattern pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      {Array.from({ length: SQUARES * SQUARES }, (_, i) => {
        const x = i % SQUARES;
        const y = Math.floor(i / SQUARES);
        const pulse = PULSING.indexOf(i);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={1}
            height={1}
            className={pulse >= 0 ? "chess-grid-tile chess-grid-tile--pulse" : "chess-grid-tile"}
            data-dark={(x + y) % 2 === 1 ? "" : undefined}
            style={pulse >= 0 ? { animationDelay: `${(pulse % 6) * 0.7}s` } : undefined}
          />
        );
      })}
    </svg>
  );
}
