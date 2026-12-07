import type { ReactNode } from "react";

/**
 * Magic UI `AuroraText` adapted to Concrete Poster tokens. The words stay real DOM text (SEO and
 * screen readers read them unchanged); only the fill sweeps slowly through the botanical greens.
 * Motion is CSS-only and switched off under `prefers-reduced-motion`.
 */
export function AuroraText({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`aurora-text ${className}`}>{children}</span>;
}
