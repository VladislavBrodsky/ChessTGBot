"use client";

import { Marquee } from "@/components/magicui/marquee";
import { useShowcaseActivity } from "@/components/home/useShowcaseActivity";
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
 * Ambient broadcast-style ribbon below the Hero.
 * Streams factual chess mechanics and arena specs at a calm reading pace; pauses on hover or offscreen.
 */
export function ArenaPulseRibbon() {
  const { ref, active } = useShowcaseActivity();

  return (
    <div
      ref={ref}
      aria-label="Web3Chess arena specifications"
      className="arena-pulse-ribbon shell-wide"
    >
      <div className="arena-pulse-bar">
        <div className="arena-pulse-tag">
          <span className="arena-pulse-dot" data-running={active ? "true" : undefined} aria-hidden="true" />
          <span className="sm:hidden">Spec</span>
          <span className="hidden sm:inline">Arena Spec</span>
        </div>

        <div className="arena-pulse-track">
          <Marquee paused={!active} pauseOnHover duration={90} className="py-1 [mask-image:none] [--gap:0.75rem]">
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
          </Marquee>
        </div>
      </div>
    </div>
  );
}
