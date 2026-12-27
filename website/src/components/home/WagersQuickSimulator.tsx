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

function TonDiamondIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5.6 5.25h12.8c1.38 0 2.25 1.49 1.56 2.69l-6.4 11.1c-.69 1.2-2.43 1.2-3.12 0l-6.4-11.1c-.69-1.2.18-2.69 1.56-2.69Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M12 5.4v14.1M5.1 8.1h13.8"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Chromatic Web3 fintech Payout Estimator:
 * Pairs platinum display numerals, authentic Tether Jade (#26A17B) & TON Sapphire (#0098EA)
 * currency accents, a head-to-head duel pot equation, a 3-hue allocation meter, and Magic UI Dock.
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
    <MagicCard
      className="wager-sim-card flex min-w-0 flex-col justify-between gap-4 border border-line bg-surface"
      aria-label="Interactive stake payout preview"
    >
      {/* Zone 1: Chromatic 1-Line Header */}
      <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 pb-0.5 text-caption">
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold text-fg">
          <span className="wager-usdt-jewel" aria-hidden="true">
            <UsdtIcon className="size-3.5" />
          </span>
          <span>
            Payout<span className="hidden sm:inline"> Estimator</span>
          </span>
        </span>
        <BlurCrossfade contentKey={current.stake} className="min-w-0">
          <span className="wager-tier-badge max-w-full truncate">
            <span className="wager-tier-dot" aria-hidden="true" />
            <span className="truncate">
              {current.tier} · {current.pace}
            </span>
          </span>
        </BlurCrossfade>
      </div>

      {/* Zone 2: Luminous Dual-Hue Payout Amphitheater (zero nested boxes) */}
      <div className="wager-sim-amphitheater" aria-live="polite">
        {/* Decorative background grid + subtle vector crown watermark */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="wager-sim-watermark"
          aria-hidden="true"
        >
          <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 4" />
          <path
            d="M34 78L39 48L51 60L60 40L69 60L81 48L86 78H34Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="36" y="83" width="48" height="5" rx="2.5" fill="currentColor" opacity="0.45" />
        </svg>

        {/* 1-Line Head-to-Head Duel Pot Equation */}
        <div className="wager-duel-bar">
          <div className="flex min-w-0 flex-nowrap items-center gap-1.5">
            <span className="wager-duel-side" data-side="you">
              <i aria-hidden="true" />
              <span>You ${current.stake}</span>
            </span>
            <span className="wager-duel-vs">VS</span>
            <span className="wager-duel-side" data-side="rival">
              <i aria-hidden="true" />
              <span>Rival ${current.stake}</span>
            </span>
          </div>
          <span className="wager-duel-pot shrink-0">
            ${pot} POT
          </span>
        </div>

        {/* Monumental Display Payout + Profit Stack */}
        <div className="wager-hero-main">
          <div className="min-w-0">
            <span className="block font-mono text-overline font-semibold uppercase tracking-wider text-fg-muted">
              Winner balance credit
            </span>
            <div className="mt-1 flex flex-nowrap items-baseline gap-2">
              <strong className="wager-sim-hero-figure poster">
                <RollingNumber value={win} prefix="$" />
              </strong>
              <span className="wager-usdt-unit">USDT</span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="wager-profit-pill">
              <RollingNumber value={netGain} prefix="+$" suffix=" net" />
            </span>
            <span className="wager-mult-tag">{multiplier}× payout</span>
          </div>
        </div>

        {/* 3-Hue Luminous Allocation Meter + Hairline-Divided Inline Legend */}
        <div className="wager-alloc-section">
          <div className="wager-chromatic-bar" aria-hidden="true">
            <span className="wager-bar-win" />
            <span className="wager-bar-fee" />
            <span className="wager-bar-ref" />
          </div>

          <div className="wager-legend-strip">
            <div className="wager-legend-col">
              <span className="wager-legend-label">
                <i className="wager-dot wager-dot--win" aria-hidden="true" />
                <span>{SETTLEMENT.winnerPercent}% Win</span>
              </span>
              <strong className="wager-legend-val wager-legend-val--win">
                <RollingNumber value={win} prefix="$" />
              </strong>
            </div>
            <div className="wager-legend-col">
              <span className="wager-legend-label">
                <i className="wager-dot wager-dot--fee" aria-hidden="true" />
                <span>{SETTLEMENT.platformFeePercent}% Fee</span>
              </span>
              <strong className="wager-legend-val">
                <RollingNumber value={platformFee} prefix="$" />
              </strong>
            </div>
            <div className="wager-legend-col">
              <span className="wager-legend-label">
                <i className="wager-dot wager-dot--ref" aria-hidden="true" />
                <span>{SETTLEMENT.referralFeePercent}% Ref</span>
              </span>
              <strong className="wager-legend-val wager-legend-val--ref">
                <RollingNumber value={referralFee} prefix="$" />
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Zone 3: Hardware-Keycap Magic UI Stake Magnification Dock */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
            <span className="truncate font-mono text-overline font-semibold uppercase tracking-wider text-fg-muted">
              Select equal stake
            </span>
            <span className="wager-ton-pill shrink-0">
              <TonDiamondIcon className="size-3" />
              <span>TON · USDT</span>
            </span>
          </div>

          <Dock
            role="group"
            aria-label="Select sample match stake"
            magnification={1.16}
            distance={108}
            className="wager-keycap-dock"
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

        {/* Zone 4: Strictly Single-Line Meta & Launch CTA */}
        <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-t border-line pt-2.5 text-caption text-fg-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate whitespace-nowrap">
            <Icon name="shield-check" size={14} className="shrink-0 text-fg-win" />
            <span className="truncate">
              0% draw fee<span className="hidden sm:inline"> · From {MATCH_RULES.minStakeUsdt} USDT</span>
            </span>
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
