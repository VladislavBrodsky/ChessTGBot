"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { UsdtIcon } from "@/components/UsdtIcon";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { STAKE_LADDER } from "@/content/home-sections";

const SIMULATOR_PRESETS = STAKE_LADDER.filter((item) => item.stake !== 10);
const DEFAULT_STAKE = 50;

/**
 * Minimalist fintech payout ledger:
 * Open-surface tabular math, 3px allocation hairline, and a flat 6-stake segmented rail.
 */
export function WagersQuickSimulator({
  showLaunchCta = false,
}: {
  showLaunchCta?: boolean;
} = {}) {
  const [selectedStake, setSelectedStake] = useState<number>(DEFAULT_STAKE);
  const currentIndex = Math.max(
    0,
    SIMULATOR_PRESETS.findIndex((item) => item.stake === selectedStake),
  );
  const current = SIMULATOR_PRESETS[currentIndex] ?? SIMULATOR_PRESETS[3];

  const pot = current.stake * 2;
  const win = winnerReceives(current.stake);
  const netGain = win - current.stake;
  const platformFee = (pot * SETTLEMENT.platformFeePercent) / 100;
  const referralFee = (pot * SETTLEMENT.referralFeePercent) / 100;
  const multiplier = (win / current.stake).toFixed(2);

  return (
    <section
      className="wager-sim-card flex min-w-0 flex-col justify-between gap-5 rounded-card border border-line bg-surface p-5 sm:p-6"
      aria-label="Interactive stake payout preview"
    >
      {/* Header: quiet 1-line title + tier context */}
      <div className="flex min-w-0 flex-nowrap items-center justify-between gap-3 border-b border-line pb-3.5 text-caption">
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold text-fg">
          <UsdtIcon className="size-4 text-fg-win" />
          <span>Payout estimator</span>
        </span>
        <BlurCrossfade contentKey={current.stake} className="min-w-0">
          <span className="block truncate font-mono text-caption text-fg-muted">
            {current.tier}
            <span className="hidden sm:inline"> · {current.pace}</span>
          </span>
        </BlurCrossfade>
      </div>

      {/* Focal open-surface payout math */}
      <div className="space-y-4" aria-live="polite">
        <div className="flex items-center justify-between gap-2 font-mono text-caption tabular-nums text-fg-muted">
          <span>
            You ${current.stake} vs Rival ${current.stake}
          </span>
          <span className="font-semibold text-fg">${pot} pot</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-caption text-fg-muted">Winner receives</span>
            <div className="mt-1 flex flex-nowrap items-baseline gap-2">
              <strong className="wager-sim-hero-figure poster">
                <RollingNumber value={win} prefix="$" />
              </strong>
              <span className="font-mono text-caption font-semibold uppercase tracking-wide text-fg-muted">
                USDT
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end text-end font-mono tabular-nums">
            <span className="text-body-sm font-semibold text-fg-win">
              <RollingNumber value={netGain} prefix="+$" suffix=" net" />
            </span>
            <span className="text-caption text-fg-muted">{multiplier}× return</span>
          </div>
        </div>

        {/* 3px hairline allocation bar + flat 3-column breakdown */}
        <div className="space-y-3 pt-1">
          <div className="wager-alloc-hairline" aria-hidden="true">
            <span className="wager-alloc-win" />
            <span className="wager-alloc-fee" />
            <span className="wager-alloc-ref" />
          </div>

          <div className="grid grid-cols-3 divide-x divide-line border-t border-line pt-3">
            <div className="min-w-0 pe-2">
              <span className="block truncate text-caption text-fg-muted">
                {SETTLEMENT.winnerPercent}% Win
              </span>
              <strong className="mt-0.5 block font-mono text-body-sm font-semibold tabular-nums text-fg-win">
                <RollingNumber value={win} prefix="$" />
              </strong>
            </div>
            <div className="min-w-0 px-2.5">
              <span className="block truncate text-caption text-fg-muted">
                {SETTLEMENT.platformFeePercent}% Fee
              </span>
              <strong className="mt-0.5 block font-mono text-body-sm font-semibold tabular-nums text-fg">
                <RollingNumber value={platformFee} prefix="$" />
              </strong>
            </div>
            <div className="min-w-0 ps-2.5">
              <span className="block truncate text-caption text-fg-muted">
                {SETTLEMENT.referralFeePercent}% Ref
              </span>
              <strong className="mt-0.5 block font-mono text-body-sm font-semibold tabular-nums text-fg">
                <RollingNumber value={referralFee} prefix="$" />
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Flat segmented stake selector + footer */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-caption text-fg-muted">
            <span>Equal stake (USDT)</span>
            <span className="font-mono text-overline">TON network</span>
          </div>

          <div
            role="group"
            aria-label="Select sample match stake"
            className="grid grid-cols-6 gap-1 rounded-control border border-line bg-inset p-1"
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                const next = SIMULATOR_PRESETS[(currentIndex + 1) % SIMULATOR_PRESETS.length];
                if (next) setSelectedStake(next.stake);
              } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                const prev =
                  SIMULATOR_PRESETS[
                    (currentIndex - 1 + SIMULATOR_PRESETS.length) % SIMULATOR_PRESETS.length
                  ];
                if (prev) setSelectedStake(prev.stake);
              }
            }}
          >
            {SIMULATOR_PRESETS.map((item) => {
              const active = item.stake === current.stake;
              return (
                <button
                  key={item.stake}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedStake(item.stake)}
                  className={`inline-flex min-h-11 items-center justify-center rounded-sm border font-mono text-caption font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? "border-mint-border bg-surface text-fg-win"
                      : "border-transparent bg-transparent text-fg-muted hover:text-fg"
                  }`}
                >
                  ${item.stake}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-t border-line pt-2.5 text-caption text-fg-muted">
          <span className="min-w-0 truncate whitespace-nowrap">
            0% draw fee<span className="hidden sm:inline"> · From {MATCH_RULES.minStakeUsdt} USDT</span>
          </span>
          <div className="flex shrink-0 flex-nowrap items-center gap-3">
            <Link
              href="/fair-play"
              className="inline-flex min-h-11 items-center whitespace-nowrap font-medium text-fg-muted transition-colors hover:text-fg"
            >
              Fair play
            </Link>
            <Link
              href="/wagers"
              className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap font-semibold text-fg-win transition-colors hover:text-fg"
            >
              <span>Calculator</span>
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </div>

        {showLaunchCta && (
          <div className="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <PlayButton
              size="md"
              label="Find a match"
              startapp="arena"
              trackingLocation="viral_volt_cta"
              className="w-full sm:w-auto"
            />
            <span className="text-center text-caption text-fg-muted sm:text-end">
              18+ only · You can lose your stake
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
