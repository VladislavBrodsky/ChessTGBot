import { Icon, type IconName } from "@/icons";

type DuotoneTone = "accent" | "neutral" | "ink";

interface DuotoneIconProps {
  name: IconName;
  tone?: DuotoneTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Custom duotone backplate shapes in a 256x256 coordinate space matching Phosphor regular paths.
 * Adds a soft botanical mint or warm ceramic interior layer behind the crisp primary vector stroke.
 */
function renderBackplate(name: IconName) {
  switch (name) {
    case "clock":
      return (
        <>
          <circle cx="128" cy="128" r="84" fill="currentColor" opacity="0.18" />
          <path d="M128 44 A84 84 0 0 1 212 128 L128 128 Z" fill="currentColor" opacity="0.32" />
        </>
      );
    case "coins":
      return (
        <>
          <ellipse cx="96" cy="84" rx="72" ry="28" fill="currentColor" opacity="0.28" />
          <ellipse cx="160" cy="132" rx="72" ry="28" fill="currentColor" opacity="0.2" />
        </>
      );
    case "trophy":
      return (
        <path
          d="M64 56 H192 V112 A64 64 0 0 1 64 112 Z"
          fill="currentColor"
          opacity="0.26"
        />
      );
    case "scales":
      return (
        <>
          <path d="M32 168 L56 108 L80 168 Z" fill="currentColor" opacity="0.28" />
          <path d="M176 136 L200 76 L224 136 Z" fill="currentColor" opacity="0.28" />
        </>
      );
    case "lightning":
      return (
        <polygon
          points="160,24 52,134 116,158 96,232 204,122 140,98"
          fill="currentColor"
          opacity="0.28"
        />
      );
    case "shield-check":
      return (
        <path
          d="M48 56 H208 V112 C208 164 176 198 128 220 C80 198 48 164 48 112 Z"
          fill="currentColor"
          opacity="0.24"
        />
      );
    case "arrow-counter-clockwise":
      return <circle cx="128" cy="128" r="76" fill="currentColor" opacity="0.2" />;
    case "wallet":
      return <rect x="40" y="72" width="184" height="124" rx="16" fill="currentColor" opacity="0.24" />;
    case "paper-plane-tilt":
    case "telegram-logo":
      return <polygon points="28,102 216,40 156,228 110,146" fill="currentColor" opacity="0.25" />;
    case "lock":
      return <rect x="44" y="92" width="168" height="120" rx="14" fill="currentColor" opacity="0.24" />;
    case "graduation-cap":
      return <polygon points="24,96 128,40 232,96 128,152" fill="currentColor" opacity="0.28" />;
    case "users-three":
      return (
        <>
          <circle cx="128" cy="144" r="34" fill="currentColor" opacity="0.28" />
          <circle cx="64" cy="100" r="22" fill="currentColor" opacity="0.18" />
          <circle cx="192" cy="100" r="22" fill="currentColor" opacity="0.18" />
        </>
      );
    case "gift":
      return <rect x="44" y="84" width="168" height="120" rx="14" fill="currentColor" opacity="0.24" />;
    case "crown-simple":
      return <polygon points="36,92 84,136 128,44 172,136 220,92 202,196 54,196" fill="currentColor" opacity="0.26" />;
    case "medal":
    case "target":
    case "globe":
    case "check-circle":
      return <circle cx="128" cy="116" r="68" fill="currentColor" opacity="0.22" />;
    case "book-open-text":
      return <rect x="28" y="60" width="200" height="136" rx="16" fill="currentColor" opacity="0.22" />;
    case "cpu":
      return <rect x="56" y="56" width="144" height="144" rx="16" fill="currentColor" opacity="0.22" />;
    default:
      return <circle cx="128" cy="128" r="72" fill="currentColor" opacity="0.2" />;
  }
}

const PIXEL_SIZE = {
  sm: 18,
  md: 20,
  lg: 24,
} as const;

/**
 * Sculpted ceramic medallion housing a two-layer duotone Phosphor emblem.
 * Uses Concrete Poster tokens exclusively (--color-mint*, --color-win*, --surface-*, --line-hairline).
 */
export function DuotoneIcon({
  name,
  tone = "accent",
  size = "md",
  className = "",
}: DuotoneIconProps) {
  const px = PIXEL_SIZE[size];
  return (
    <span
      className={`ceramic-medallion ceramic-medallion--${size} ${className}`}
      data-tone={tone}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 256 256"
        width={px}
        height={px}
        fill="none"
        className="ceramic-medallion-plate"
        focusable="false"
      >
        {renderBackplate(name)}
      </svg>
      <Icon name={name} size={px} className="ceramic-medallion-glyph" />
    </span>
  );
}
