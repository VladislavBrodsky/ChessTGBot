import React from "react";

/**
 * Dimensional 2D duotone emblems bound directly to Concrete Poster CSS tokens
 * (`--surface-card`, `--surface-inset`, `--line-hairline`, `--color-mint*`,
 * `--color-win*`, and `--color-night-raised`), so palette updates propagate automatically.
 */

export function XpEmblem({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="var(--color-mint-tint)" stroke="var(--color-mint-border)" strokeWidth="1.25" />
      <rect x="4.5" y="4.5" width="23" height="23" rx="6.5" fill="var(--color-mint)" fillOpacity="0.65" />
      <path
        d="M17.4 7.5L10.2 17.2H15.5L14.4 24.5L21.8 14.8H16.5L17.4 7.5Z"
        fill="var(--color-win)"
        stroke="var(--color-win)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M16.9 10.2L12.6 16H16.1" stroke="var(--surface-card)" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

export function BoostEmblem({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="var(--color-night-raised)" />
      <rect x="3" y="3" width="26" height="26" rx="8" stroke="var(--surface-card)" strokeOpacity="0.14" />
      <path
        d="M9.5 19.5L16 13L22.5 19.5"
        stroke="var(--color-mint)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 14L16 7.5L22.5 14"
        stroke="var(--color-win-fill)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="22.5" r="1.75" fill="var(--color-mint)" />
    </svg>
  );
}

export function BorderEmblem({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="var(--surface-card)" stroke="var(--color-mint-border)" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="11" fill="var(--color-mint-tint)" stroke="var(--color-win-fill)" strokeWidth="1.25" strokeDasharray="3 2" />
      <path
        d="M10.5 19.5L11.6 13L14.5 15.6L16 11.5L17.5 15.6L20.4 13L21.5 19.5H10.5Z"
        fill="var(--color-mint)"
        stroke="var(--color-win)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="11" y="20.8" width="10" height="1.8" rx="0.9" fill="var(--color-win)" />
    </svg>
  );
}

export function CoachEmblem({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="var(--surface-inset)" stroke="var(--line-hairline)" strokeWidth="1.25" />
      <path
        d="M16 8L24 12L16 16L8 12L16 8Z"
        fill="var(--color-mint)"
        stroke="var(--color-night-raised)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M11 14V19.5C11 21.2 13.2 22.5 16 22.5C18.8 22.5 21 21.2 21 19.5V14"
        stroke="var(--color-night-raised)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M23.5 12.5V18.5" stroke="var(--color-win)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
