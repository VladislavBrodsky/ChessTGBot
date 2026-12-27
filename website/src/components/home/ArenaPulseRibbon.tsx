import { Icon, type IconName } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

const PULSE_ITEMS: readonly {
  icon: IconName;
  code: string;
  label: string;
  accent?: boolean;
}[] = [
  { icon: "lightning", code: "1+0 · 3+0 · 10+0", label: "Flat Server Clocks", accent: true },
  { icon: "strategy", code: "C57", label: "Fried Liver & Tactical Gambits" },
  { icon: "trophy", code: `${SETTLEMENT.winnerPercent}% POT`, label: "Decided Winner Balance Credit", accent: true },
  { icon: "graduation-cap", code: "100 LEVELS", label: "Free Tactics & Free Coach AI" },
  { icon: "shield-check", code: "FIDE LAWS", label: "Authoritative Move Validation" },
  { icon: "wallet", code: `FROM ${MATCH_RULES.minStakeUsdt} USDT`, label: "Equal Stakes on TON", accent: true },
  { icon: "scales", code: "0% DRAW FEE", label: "100% Stake Refund on Draws" },
  { icon: "telegram-logo", code: "1-TAP LAUNCH", label: "Zero App Store Downloads" },
];

/**
 * Zero-JS Server Component broadcast-style spec ribbon below the Hero.
 * Uses pure CSS `@keyframes marquee` with a 4s post-LCP start delay, `:hover` pause,
 * and `prefers-reduced-motion` static fallback (0ms hydration / main-thread cost).
 */
export function ArenaPulseRibbon() {
  return (
    <div
      aria-label="Web3Chess arena specifications"
      className="arena-pulse-ribbon shell-wide"
    >
      <div className="arena-pulse-bar">
        <div className="arena-pulse-tag">
          <span className="arena-pulse-dot" data-running="true" aria-hidden="true" />
          <span className="sm:hidden">Spec</span>
          <span className="hidden sm:inline">Arena Spec</span>
        </div>

        <div className="arena-pulse-track">
          <div
            className="arena-pulse-marquee group flex overflow-hidden py-1 select-none motion-reduce:overflow-visible"
            style={{ "--marquee-duration": "90s" } as React.CSSProperties}
          >
            {[0, 1].map((copyIdx) => (
              <div
                key={copyIdx}
                aria-hidden={copyIdx > 0 || undefined}
                className={`arena-pulse-lane flex shrink-0 items-center justify-around gap-3 pr-3 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] ${
                  copyIdx > 0
                    ? "motion-reduce:hidden"
                    : "motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:animate-none"
                }`}
              >
                {PULSE_ITEMS.map((item) => (
                  <span
                    key={item.code}
                    className="arena-pulse-chip"
                    data-accent={item.accent ? "true" : undefined}
                  >
                    <Icon name={item.icon} size={14} className="shrink-0 text-fg-win" />
                    <strong className="font-mono text-overline font-semibold uppercase tracking-wider">
                      {item.code}
                    </strong>
                    <span className="arena-pulse-sep" aria-hidden="true" />
                    <span className="text-caption text-fg-muted">{item.label}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
