"use client";

import { useState } from "react";
import Link from "next/link";
import { UsdtIcon } from "@/components/UsdtIcon";
import { MagicCard } from "@/components/magicui/magic-card";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { STAKE_LADDER } from "@/content/home-sections";

const SIMULATOR_PRESETS = STAKE_LADDER.filter((item) => item.stake !== 10);
const DEFAULT_STAKE = 50;

const usd = (value: number) => `$${value.toFixed(2)}`;

/** Single-container interactive fintech payout estimator (zero nested card borders). */
export function WagersQuickSimulator() {
  const [selectedStake, setSelectedStake] = useState<number>(DEFAULT_STAKE);
  const current =
    SIMULATOR_PRESETS.find((item) => item.stake === selectedStake) ?? SIMULATOR_PRESETS[3];

  const pot = current.stake * 2;
  const win = winnerReceives(current.stake);
  const netGain = win - current.stake;
  const platformFee = (pot * SETTLEMENT.platformFeePercent) / 100;
  const referralFee = (pot * SETTLEMENT.referralFeePercent) / 100;

  return (
    <MagicCard
      className="bento-canopy flex min-w-0 flex-col justify-between gap-5 border border-line bg-surface"
      aria-label="Interactive stake payout preview"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-caption">
        <span className="inline-flex items-center gap-2 font-semibold text-fg">
          <UsdtIcon />
          <span>Match Payout Estimator</span>
        </span>
        <span className="font-mono text-caption font-semibold text-fg-win">
          {current.tier} · {current.pace}
        </span>
      </div>

      {/* Hero Tabular Payout Readout (directly on card surface) */}
      <div className="space-y-4" aria-live="polite">
        <div className="space-y-1">
          <span className="block font-mono text-overline font-semibold uppercase text-fg-muted">
            Winner credit · 2 × ${current.stake} = ${pot} pot
          </span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="wager-sim-figure">
              {usd(win)} <span className="text-body font-semibold text-fg">USDT</span>
            </strong>
            <span className="wager-net-pill">+{usd(netGain)} net</span>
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
            <strong className="text-fg-win">{usd(win)}</strong>
          </div>
          <div className="wager-sim-split-cell">
            <span>{SETTLEMENT.platformFeePercent}% Platform</span>
            <strong className="text-fg">{usd(platformFee)}</strong>
          </div>
          <div className="wager-sim-split-cell">
            <span>{SETTLEMENT.referralFeePercent}% Referral</span>
            <strong className="text-fg">{usd(referralFee)}</strong>
          </div>
        </div>
      </div>

      {/* Single Segmented Preset Rail */}
      <div className="space-y-3">
        <div
          className="wager-segmented-rail"
          role="group"
          aria-label="Select sample match stake"
        >
          {SIMULATOR_PRESETS.map((item) => {
            const active = item.stake === current.stake;
            return (
              <button
                key={item.stake}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedStake(item.stake)}
                className="wager-segmented-pill"
              >
                ${item.stake}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption text-fg-muted">
          <span>0% draw fee · From {MATCH_RULES.minStakeUsdt} USDT</span>
          <Link
            href="/wagers"
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-fg-win transition-colors hover:text-fg"
          >
            <span>Full calculator</span>
            <Icon name="arrow-right" size={14} />
          </Link>
        </div>
      </div>
    </MagicCard>
  );
}
