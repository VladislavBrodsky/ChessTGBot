"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { UsdtIcon } from "@/components/UsdtIcon";
import { MagicCard } from "@/components/magicui/magic-card";
import { Dock, DockItem } from "@/components/magicui/dock";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { STAKE_LADDER } from "@/content/home-sections";

const SIMULATOR_PRESETS = STAKE_LADDER.filter((item) => item.stake !== 10);
const DEFAULT_STAKE = 50;

/**
 * Interactive fintech payout estimator powered by Magic UI `Dock` stake magnification,
 * AffectUI proportional allocation trace, and tabular `RollingNumber` readouts.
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

  return (
    <MagicCard
      className="wager-sim-card flex min-w-0 flex-col justify-between gap-4 border border-line bg-surface"
      aria-label="Interactive stake payout preview"
    >
      {/* Top 1-Line Header */}
      <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-b border-line pb-3 text-caption">
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-fg">
          <UsdtIcon />
          <span>
            Payout<span className="hidden sm:inline"> Estimator</span>
          </span>
        </span>
        <BlurCrossfade contentKey={current.stake} className="min-w-0">
          <span className="affect-status-chip affect-status-chip--active max-w-full truncate">
            {current.tier} · {current.pace}
          </span>
        </BlurCrossfade>
      </div>

      {/* Hero Tabular Payout Readout + Split Tiles */}
      <div className="space-y-3.5" aria-live="polite">
        <div className="wager-sim-stage">
          <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
            <span className="truncate whitespace-nowrap font-mono text-overline font-semibold uppercase text-fg-muted">
              <span className="hidden sm:inline">Winner credit · </span>2 × ${current.stake} = ${pot} pot
            </span>
            <span className="wager-net-pill shrink-0">
              <RollingNumber value={netGain} prefix="+$" suffix=" net" />
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <strong className="wager-sim-figure">
              <RollingNumber value={win} prefix="$" />{" "}
              <span className="text-body font-semibold text-fg">USDT</span>
            </strong>
            <span className="font-mono text-overline font-semibold text-fg-muted">
              {SETTLEMENT.winnerPercent}% POT
            </span>
          </div>

          <div className="pot-mini-bar mt-3" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="wager-sim-split-grid">
          <div className="wager-sim-split-cell" data-accent="true">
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

      {/* Magic UI Stake Magnification Dock */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex flex-nowrap items-center justify-between gap-2 text-overline font-mono uppercase text-fg-muted">
            <span>Select equal stake</span>
            <span>USDT · TON</span>
          </div>
          <Dock
            role="group"
            aria-label="Select sample match stake"
            magnification={1.16}
            distance={108}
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
                <DockItem
                  key={item.stake}
                  active={active}
                  onClick={() => setSelectedStake(item.stake)}
                >
                  <span className="magic-dock-label">${item.stake}</span>
                  <span className="magic-dock-pip" aria-hidden="true" />
                </DockItem>
              );
            })}
          </Dock>
        </div>

        {/* Strictly Single-Line Meta & Links Row */}
        <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-t border-line pt-2.5 text-caption text-fg-muted">
          <span className="truncate whitespace-nowrap">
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
    </MagicCard>
  );
}
