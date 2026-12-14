"use client";

import { useState } from "react";
import Link from "next/link";
import { UsdtIcon } from "@/components/UsdtIcon";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { STAKE_LADDER } from "@/content/home-sections";

const SIMULATOR_PRESETS = STAKE_LADDER.filter((item) => item.stake !== 10);
const DEFAULT_STAKE = 50;

const usd = (value: number) => `$${value.toFixed(2)}`;

/** Compact interactive stake preset selector & live 95% / 3% / 2% pot breakdown. */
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
    <div className="wager-sim-card" aria-label="Interactive stake payout preview">
      <div className="flex items-center justify-between gap-2 text-caption">
        <span className="inline-flex items-center gap-2 font-semibold text-fg">
          <UsdtIcon />
          <span>Interactive Payout Preview</span>
        </span>
        <span className="font-mono font-semibold text-fg-win">
          {SETTLEMENT.winnerPercent}% winner pot
        </span>
      </div>

      <div
        className="wager-preset-grid"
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
              className="wager-preset-btn"
            >
              <span>${item.stake}</span>
            </button>
          );
        })}
      </div>

      <div className="wager-sim-readout" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
          <span className="font-semibold text-fg">
            {current.tier} · {current.pace}
          </span>
          <span className="font-mono text-fg-muted">
            2 × ${current.stake} = ${pot} pot
          </span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="block text-overline font-semibold uppercase text-fg-muted">
              Winner credit
            </span>
            <strong className="wager-sim-figure">{usd(win)} USDT</strong>
          </div>
          <span className="wager-net-pill">+{usd(netGain)} net</span>
        </div>

        <div className="pot-mini-bar" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <div className="wager-sim-split-grid">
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

      <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-fg-muted">
        <span>0% draw fee · Custom stakes from {MATCH_RULES.minStakeUsdt} USDT</span>
        <Link
          href="/wagers"
          className="link-inline inline-flex min-h-10 items-center gap-1 font-semibold text-fg-win"
        >
          Full calculator
          <Icon name="arrow-right" size={14} />
        </Link>
      </div>
    </div>
  );
}
