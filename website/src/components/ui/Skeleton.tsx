import type { HTMLAttributes } from "react";

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  /** Visual shape aligned with Concrete Poster radius tokens. */
  shape?: "line" | "control" | "media" | "card" | "circle" | "pill";
}

/**
 * Shared Concrete Poster loading skeleton primitive.
 * Uses the GPU-friendly `.loading-sheen` highlight and collapses motion under `prefers-reduced-motion`.
 */
export function Skeleton({
  shape = "control",
  className = "",
  ...props
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      data-shape={shape}
      className={`site-skeleton loading-sheen ${className}`}
      {...props}
    />
  );
}
