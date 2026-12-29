"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { SETTLEMENT } from "@/lib/config";
import { KnightIcon, RookIcon, PawnIcon } from "@/components/ChessPieceIcon";
import { MagicCard } from "@/components/magicui/magic-card";
import { useShowcaseActivity } from "./useShowcaseActivity";
import { Badge } from "@/components/ui/Badge";
import { ShowcaseMotionControl } from "@/components/ui/ShowcaseMotionControl";

const REFERRAL_LEVELS = [
  {
    code: "L1",
    level: "Tier 1 · Direct Invites",
    rate: 0.8,
    rateLabel: "0.80%",
    poolShare: 40,
    icon: KnightIcon,
    pathD: "M 180 4 C 180 34, 58 28, 58 64",
    detail: "Earn 0.80% of every decided wager pot played by friends you invite directly.",
  },
  {
    code: "L2",
    level: "Tier 2 · Circle Rivals",
    rate: 0.45,
    rateLabel: "0.45%",
    poolShare: 22.5,
    icon: RookIcon,
    pathD: "M 180 4 L 180 64",
    detail: "Earn 0.45% when second-degree opponents invited by your friends compete.",
  },
  {
    code: "L3–6",
    level: "Tiers 3–6 · Group Club",
    rate: 0.75,
    rateLabel: "0.75%",
    poolShare: 37.5,
    icon: PawnIcon,
    pathD: "M 180 4 C 180 34, 302 28, 302 64",
    detail: "Earn 0.75% combined across deeper Telegram group & club levels 3 through 6.",
  },
] as const;

const SAMPLE_POTS = [100, 500, 2500] as const;

const fmtCurrency = (amount: number) =>
  amount.toLocaleString("en-US", {
    minimumFractionDigits: amount < 10 ? 2 : 0,
    maximumFractionDigits: 2,
  });

/** Eye-catching interactive 3D Crown + live SVG Cubic-Bézier network graph & pot payout estimator. */
export function AffiliateNetworkCard() {
  const [paused, setPaused] = useState(false);
  const [activeLevel, setActiveLevel] = useState<0 | 1 | 2>(0);
  const [samplePot, setSamplePot] = useState<(typeof SAMPLE_POTS)[number]>(500);
  const { ref: stageRef, active } = useShowcaseActivity();
  const gradId = useId();

  const current = REFERRAL_LEVELS[activeLevel];
  const perPotEarned = (samplePot * current.rate) / 100;
  const perHundredGames = perPotEarned * 100;

  return (
    <MagicCard
      className="viral-dark-card affiliate-bento-card hue-surface hue-surface--quiet relative overflow-hidden"
      data-hue="sapphire"
      data-interactive-workspace
    >
      <div ref={stageRef} className="relative z-10 flex h-full flex-col justify-between gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
          <span className="inline-flex items-center gap-2 font-semibold hue-ink">
            <Badge className="hue-badge">{SETTLEMENT.referralFeePercent}% referral pool</Badge>
            <span className="inline-flex items-center gap-1.5">
              <span className="hue-dot" aria-hidden="true" />
              <span>6-Tier Network</span>
            </span>
          </span>

          <div
            className="affiliate-pot-pills"
            role="group"
            aria-label="Sample match pot size for referral calculation"
          >
            {SAMPLE_POTS.map((pot) => (
              <button
                key={pot}
                type="button"
                aria-pressed={samplePot === pot}
                onClick={() => setSamplePot(pot)}
                className="affiliate-pot-pill"
              >
                ${pot >= 1000 ? `${(pot / 1000).toFixed(1)}K` : pot}
              </button>
            ))}
          </div>
        </div>

        {/* Visual 3D Medallion + Live Animated SVG Bézier Branch Stage */}
        <div className="affiliate-network-stage" data-paused={!active || paused ? "true" : undefined}>
          <div className="affiliate-crown-wrap">
            <div className="affiliate-crown-halo" aria-hidden="true" />
            <Image
              src="/illustrations/affiliate-crown-3d.webp"
              alt=""
              width={76}
              height={76}
              sizes="76px"
              className="affiliate-crown-art"
            />
          </div>

          <svg
            viewBox="0 0 360 66"
            className="affiliate-svg-branches"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--hue-solid)" />
                <stop offset="100%" stopColor="var(--color-win-fill)" />
              </linearGradient>
            </defs>
            {REFERRAL_LEVELS.map((tier, idx) => {
              const isSelected = activeLevel === idx;
              return (
                <g key={tier.code}>
                  <path
                    d={tier.pathD}
                    fill="none"
                    stroke="var(--line-strong)"
                    strokeOpacity="0.45"
                    strokeWidth="1.75"
                  />
                  {isSelected && (
                    <>
                      <path
                        d={tier.pathD}
                        fill="none"
                        stroke={`url(#${gradId})`}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <path
                        d={tier.pathD}
                        fill="none"
                        stroke="var(--color-volt)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        className="affiliate-beam-flow"
                      />
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          <div
            className="affiliate-node-grid"
            role="group"
            aria-label="Select referral depth level"
          >
            {REFERRAL_LEVELS.map((tier, idx) => {
              const TierIcon = tier.icon;
              const selected = activeLevel === idx;
              return (
                <button
                  key={tier.code}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveLevel(idx as 0 | 1 | 2)}
                  className="affiliate-node-btn"
                >
                  <span className="inline-flex items-center gap-1 text-fg">
                    <TierIcon className="size-3.5 shrink-0 text-fg-win" />
                    <span>{tier.code}</span>
                  </span>
                  <strong className="font-mono text-caption text-fg-win">{tier.rateLabel}</strong>
                  <span className="affiliate-node-meter" aria-hidden="true">
                    <i style={{ width: `${tier.poolShare}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-caption text-fg-muted">
          <span>Referral example</span>
          <ShowcaseMotionControl name="referral network" paused={paused} onToggle={() => setPaused((value) => !value)} />
        </div>

        {/* Example calculation, not actual earnings. */}
        <div className="affiliate-payout-dock" aria-live="polite">
          <div key={`${activeLevel}-${samplePot}`} className="showcase-selection-feedback flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-caption font-semibold text-fg">{current.level}</span>
            <span className="font-mono text-caption font-bold text-fg-win tabular-nums">
              +${fmtCurrency(perPotEarned)} / ${samplePot} pot · +${fmtCurrency(perHundredGames)} / 100 games
            </span>
          </div>
          <p className="mt-1 text-caption text-fg-muted">{current.detail}</p>
        </div>

        <div>
          <h3 className="text-title font-semibold text-fg">
            Explore the {SETTLEMENT.referralFeePercent}% referral pool
          </h3>
          <p className="mt-1 text-caption text-fg-muted">
            Illustrative amounts across six referral tiers, not a forecast or guarantee of earnings.
          </p>
        </div>
      </div>
    </MagicCard>
  );
}
