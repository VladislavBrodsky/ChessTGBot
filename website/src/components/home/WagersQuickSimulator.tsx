"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { UsdtIcon } from "@/components/UsdtIcon";
import { MagicCard } from "@/components/magicui/magic-card";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { useGlideIndicator } from "@/components/ui/useGlideIndicator";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { STAKE_LADDER } from "@/content/home-sections";

const SIMULATOR_PRESETS = STAKE_LADDER.filter((item) => item.stake !== 10);
const DEFAULT_STAKE = 50;

/** Single-container interactive fintech payout estimator with Affect UI RollingNumber & gliding preset pill. */
export function WagersQuickSimulator({
  showLaunchCta = false,
}: {
  showLaunchCta?: boolean;
} = {}) {
  const [selectedStake, setSelectedStake] = useState<number>(DEFAULT_STAKE);
  const railRef = useRef<HTMLDivElement>(null);
  const current =
    SIMULATOR_PRESETS.find((item) => item.stake === selectedStake) ?? SIMULATOR_PRESETS[3];

  useGlideIndicator(railRef, current.stake);

  const pot = current.stake * 2;
  const win = winnerReceives(current.stake);
  const netGain = win - current.stake;
  const platformFee = (pot * SETTLEMENT.platformFeePercent) / 100;
  const referralFee = (pot * SETTLEMENT.referralFeePercent) / 100;

  return (
    <MagicCard
      className="flex min-w-0 flex-col justify-between gap-5 border border-line bg-surface"
      aria-label="Interactive stake payout preview"
    >
      {/* Header */}
      <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-b border-line pb-3 text-caption">
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-fg">
          <UsdtIcon />
          <span>Payout<span className="hidden sm:inline"> Estimator</span></span>
        </span>
        <BlurCrossfade contentKey={current.stake} className="min-w-0">
          <span className="block truncate whitespace-nowrap font-mono text-overline font-semibold text-fg-win sm:text-caption">
            {current.tier} · {current.pace}
          </span>
        </BlurCrossfade>
      </div>

      {/* Hero Tabular Payout Readout (directly on card surface) */}
      <div className="space-y-4" aria-live="polite">
        <div className="space-y-1">
          <span className="block font-mono text-overline font-semibold uppercase text-fg-muted">
            Winner credit · 2 × ${current.stake} = ${pot} pot
          </span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="wager-sim-figure">
              <RollingNumber value={win} prefix="$" />{" "}
              <span className="text-body font-semibold text-fg">USDT</span>
            </strong>
            <span className="wager-net-pill">
              <RollingNumber value={netGain} prefix="+$" suffix=" net" />
            </span>
          </div>
        </div>

        <div className="pot-mini-bar" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <div className="wager-sim-split-grid border-t border-line pt-3">
          <div className="wager-sim-split-cell">
            <span>{SETTLEMENT.winnerPercent}% Winner</span>
            <strong className="text-fg-win">
              <RollingNumber value={win} prefix="$" />
            </strong>
          </div>
          <div className="wager-sim-split-cell">
            <span>{SETTLEMENT.platformFeePercent}% Platform</span>
            <strong className="text-fg">
              <RollingNumber value={platformFee} prefix="$" />
            </strong>
          </div>
          <div className="wager-sim-split-cell">
            <span>{SETTLEMENT.referralFeePercent}% Referral</span>
            <strong className="text-fg">
              <RollingNumber value={referralFee} prefix="$" />
            </strong>
          </div>
        </div>
      </div>

      {/* Single Gliding Segmented Preset Rail */}
      <div className="space-y-3">
        <div
          ref={railRef}
          className="wager-segmented-rail glide-container"
          role="group"
          aria-label="Select sample match stake"
        >
          <span aria-hidden="true" className="glide-pill" />
          {SIMULATOR_PRESETS.map((item) => {
            const active = item.stake === current.stake;
            return (
              <button
                key={item.stake}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedStake(item.stake)}
                className="wager-segmented-pill relative z-10"
              >
                ${item.stake}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption text-fg-muted">
          <span>0% draw fee · From {MATCH_RULES.minStakeUsdt} USDT</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/fair-play"
              className="inline-flex min-h-11 items-center gap-1 font-medium text-fg-muted transition-colors hover:text-fg"
            >
              <span>Fair play</span>
            </Link>
            <Link
              href="/wagers"
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-fg-win transition-colors hover:text-fg"
            >
              <span>Full calculator</span>
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </div>

        {showLaunchCta && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <PlayButton
              size="md"
              label="Find a match"
              startapp="arena"
              trackingLocation="viral_volt_cta"
              className="w-full sm:w-auto"
            />
            <span className="text-caption text-fg-muted">
              18+ only · You can lose your stake
            </span>
          </div>
        )}
      </div>
    </MagicCard>
  );
}
