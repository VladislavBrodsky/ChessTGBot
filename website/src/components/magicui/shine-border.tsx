import type { CSSProperties } from "react";

/**
 * Magic UI `ShineBorder` adapted to Concrete Poster tokens: a thin conic-gradient sheen that orbits
 * the host's border. Place inside a `relative` parent; it inherits the parent's radius and is
 * decorative only (pointer-events none, hidden under `prefers-reduced-motion`).
 */
export function ShineBorder({
  className = "",
  duration = 9,
  borderWidth = 1.5,
  colorFrom = "var(--color-win-fill)",
  colorTo = "var(--color-mint-border)",
}: {
  className?: string;
  duration?: number;
  borderWidth?: number;
  colorFrom?: string;
  colorTo?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`shine-border ${className}`}
      style={
        {
          "--shine-duration": `${duration}s`,
          "--shine-width": `${borderWidth}px`,
          "--shine-from": colorFrom,
          "--shine-to": colorTo,
        } as CSSProperties
      }
    />
  );
}
