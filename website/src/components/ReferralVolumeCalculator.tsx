"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";
import { SETTLEMENT } from "@/lib/config";

interface VolumePreset {
  id: "club" | "group" | "community";
  label: string;
  sublabel: string;
  matchesPerMonth: number;
  avgPotUsdt: number;
}

const PRESETS: readonly VolumePreset[] = [
  {
    id: "club",
    label: "Small Club",
    sublabel: "50 decided matches / mo · $20 avg pot",
    matchesPerMonth: 50,
    avgPotUsdt: 20,
  },
  {
    id: "group",
    label: "Active Group",
    sublabel: "300 decided matches / mo · $50 avg pot",
    matchesPerMonth: 300,
    avgPotUsdt: 50,
  },
  {
    id: "community",
    label: "Chess Community",
    sublabel: "1,000 decided matches / mo · $100 avg pot",
    matchesPerMonth: 1000,
    avgPotUsdt: 100,
  },
];

const POT_OPTIONS = [10, 20, 50, 100] as const;

const MIN_MATCHES = 10;
const MAX_MATCHES = 2500;

/**
 * Cashers-inspired interactive 6-tier referral pool estimator.
 * Illustrates how the 2% referral pool distributes across Tier 1 (0.80%),
 * Tier 2 (0.45%), and Tiers 3–6 (0.75%) on decided USDT wager pots.
 */
export function ReferralVolumeCalculator() {
  const [matchesPerMonth, setMatchesPerMonth] = useState<number>(300);
  const [avgPotUsdt, setAvgPotUsdt] = useState<number>(50);

  const monthlyVolume = matchesPerMonth * avgPotUsdt;
  const totalPool = (monthlyVolume * SETTLEMENT.referralFeePercent) / 100;
  const tier1 = (monthlyVolume * 0.8) / 100;
  const tier2 = (monthlyVolume * 0.45) / 100;
  const tier3to6 = (monthlyVolume * 0.75) / 100;

  const perMatch = matchesPerMonth > 0 ? totalPool / matchesPerMonth : 0;
  const perWeek = totalPool / 4.33;

  return (
    <Card className="ref-calc-shell border border-line bg-surface" data-interactive-workspace>
      <div className="ref-calc-grid">
        {/* Left: Numeric readout + slider + 3 radio preset cards */}
        <div className="min-w-0 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="ref-matches-slider" className="text-caption font-semibold text-fg-muted">
                Decided matches per month across your network
              </label>
              <span className="font-mono text-caption font-bold text-fg tabular-nums">
                {matchesPerMonth.toLocaleString("en-US")} matches · ${avgPotUsdt} avg pot
              </span>
            </div>

            <div className="ref-calc-readout-box">
              <span className="poster text-heading-lg text-fg tabular-nums">
                {matchesPerMonth.toLocaleString("en-US")}
              </span>
              <span className="text-caption text-fg-muted">decided matches / mo</span>
            </div>

            <input
              id="ref-matches-slider"
              type="range"
              min={MIN_MATCHES}
              max={MAX_MATCHES}
              step={10}
              value={matchesPerMonth}
              onChange={(e) => setMatchesPerMonth(Number(e.target.value))}
              className="ref-calc-slider"
              aria-label="Decided matches per month"
            />
            <div className="flex justify-between font-mono text-overline text-fg-muted tabular-nums">
              <span>{MIN_MATCHES} / mo</span>
              <span>{MAX_MATCHES.toLocaleString("en-US")} / mo</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-caption font-semibold text-fg-muted">
              Average combined pot (2 equal stakes)
            </span>
            <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Average combined pot in USDT">
              {POT_OPTIONS.map((pot) => {
                const active = avgPotUsdt === pot;
                return (
                  <button
                    key={pot}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAvgPotUsdt(pot)}
                    className="ref-calc-pot-btn"
                  >
                    ${pot}
                  </button>
                );
              })}
            </div>
          </div>

          <div role="radiogroup" aria-label="Referral network volume presets" className="grid gap-2">
            {PRESETS.map((preset) => {
              const active =
                matchesPerMonth === preset.matchesPerMonth &&
                avgPotUsdt === preset.avgPotUsdt;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setMatchesPerMonth(preset.matchesPerMonth);
                    setAvgPotUsdt(preset.avgPotUsdt);
                  }}
                  className="ref-calc-preset"
                >
                  <span className="ref-calc-radio" aria-hidden="true">
                    {active && <span className="ref-calc-radio-dot" />}
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-body-sm font-semibold text-fg">{preset.label}</span>
                    <span className="block text-caption text-fg-muted">{preset.sublabel}</span>
                  </span>
                  <span className="shrink-0 font-mono text-caption font-bold text-fg tabular-nums">
                    {preset.matchesPerMonth.toLocaleString("en-US")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live 6-tier pool output well */}
        <div className="ref-calc-output" role="status" aria-live="polite">
          <div>
            <p className="font-mono text-overline font-semibold uppercase text-fg-muted">
              {SETTLEMENT.referralFeePercent}% monthly pool share
            </p>
            <p className="poster mt-2 text-heading-xl text-fg-win tabular-nums">
              <RollingNumber value={totalPool} prefix="$" decimals={2} />
            </p>
            <p className="mt-1 text-caption text-fg-muted tabular-nums">
              From ${monthlyVolume.toLocaleString("en-US")} combined decided pot volume
            </p>
          </div>

          {/* 3-Hue Stacked Allocation Bar */}
          <div className="ref-calc-bar" aria-hidden="true">
            <span className="ref-calc-bar-t1" style={{ width: "40%" }} />
            <span className="ref-calc-bar-t2" style={{ width: "22.5%" }} />
            <span className="ref-calc-bar-t3" style={{ width: "37.5%" }} />
          </div>

          <dl className="grid gap-2.5 text-caption">
            <div className="flex items-center justify-between gap-3" data-hue="emerald">
              <dt className="inline-flex items-center gap-2 text-fg">
                <span className="hue-dot" aria-hidden="true" />
                <span>Tier 1 · Direct (0.80%)</span>
              </dt>
              <dd className="font-mono font-bold text-fg tabular-nums">
                <RollingNumber value={tier1} prefix="$" decimals={2} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3" data-hue="sapphire">
              <dt className="inline-flex items-center gap-2 text-fg">
                <span className="hue-dot" aria-hidden="true" />
                <span>Tier 2 · Circle (0.45%)</span>
              </dt>
              <dd className="font-mono font-bold text-fg tabular-nums">
                <RollingNumber value={tier2} prefix="$" decimals={2} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3" data-hue="violet">
              <dt className="inline-flex items-center gap-2 text-fg">
                <span className="hue-dot" aria-hidden="true" />
                <span>Tiers 3–6 · Club (0.75%)</span>
              </dt>
              <dd className="font-mono font-bold text-fg tabular-nums">
                <RollingNumber value={tier3to6} prefix="$" decimals={2} />
              </dd>
            </div>
          </dl>

          {/* Flat hairline-divided pace row (zero nested mini-boxes) */}
          <dl className="grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
            <div className="px-1">
              <dd className="font-mono text-body-sm font-bold text-fg tabular-nums">
                <RollingNumber value={perMatch} prefix="$" decimals={2} />
              </dd>
              <dt className="mt-0.5 text-caption text-fg-muted">Match</dt>
            </div>
            <div className="px-1">
              <dd className="font-mono text-body-sm font-bold text-fg tabular-nums">
                <RollingNumber value={perWeek} prefix="$" decimals={0} />
              </dd>
              <dt className="mt-0.5 text-caption text-fg-muted">Week</dt>
            </div>
            <div className="px-1">
              <dd className="font-mono text-body-sm font-bold text-fg-win tabular-nums">
                <RollingNumber value={totalPool} prefix="$" decimals={0} />
              </dd>
              <dt className="mt-0.5 text-caption text-fg-muted">Month</dt>
            </div>
          </dl>

          <PlayButton
            size="lg"
            label="Get invite link"
            trackingLocation="referrals_calculator"
            className="mt-auto w-full"
          />
        </div>
      </div>

      <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-caption text-fg-muted">
        <Icon name="info" size={15} className="mt-0.5 shrink-0" />
        <span>
          Illustrative model only, not a forecast or guarantee of earnings. Only decided USDT wager matches fund the {SETTLEMENT.referralFeePercent}% pool; drawn games refund 100% with 0% fee.
        </span>
      </p>
    </Card>
  );
}
