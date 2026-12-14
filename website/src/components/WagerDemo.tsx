"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  LARGEST_LOBBY_PRESET,
  LOBBY_STAKE_PRESETS,
  MATCH_RULES,
  SETTLEMENT,
  winnerReceives,
} from "@/lib/config";
import { SegmentedControl } from "./ui/SegmentedControl";
import { UsdtIcon } from "./UsdtIcon";
import { Icon } from "@/icons";
import { PlayButton } from "./PlayButton";
import { ShineBorder } from "./magicui/shine-border";

const amount = (n: number) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const fmt = (n: number) => `${amount(n)} USDT`;

export function WagerDemo() {
  const [stake, setStake] = useState<number>(5);
  const [customInput, setCustomInput] = useState<string>("5");

  const pot = stake * 2;
  const payout = winnerReceives(stake);
  const netGain = payout - stake;

  const handlePresetChange = (preset: number) => {
    setStake(preset);
    setCustomInput(String(preset));
  };

  const handleCustomChange = (raw: string) => {
    setCustomInput(raw);
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= MATCH_RULES.minStakeUsdt && parsed <= 100000) {
      setStake(Math.round(parsed * 100) / 100);
    }
  };

  return (
    <Card
      className="bento-canopy flex h-full flex-col justify-between border border-line bg-surface"
      data-interactive-workspace
    >
      <div className="space-y-3.5">
        <div className="feature-card-meta border-b border-line pb-2.5">
          <Badge tone="accent" icon="coins">
            Prize Calculator
          </Badge>
          <span className="feature-card-status">
            {SETTLEMENT.winnerPercent}% winner pot
          </span>
        </div>

        <div>
          <h3 className="text-heading-sm font-medium tracking-tight">
            Simulate match stakes &amp; returns
          </h3>
          <p className="mt-1 text-caption text-fg-muted">
            Tap a lobby preset ({MATCH_RULES.minStakeUsdt}–{LARGEST_LOBBY_PRESET.toLocaleString("en-US")} USDT) or enter any custom stake to model the pot and net gain.
          </p>
        </div>

        <div className="space-y-2">
          <SegmentedControl
            label="Lobby stake preset in USDT"
            options={LOBBY_STAKE_PRESETS}
            value={stake}
            onChange={handlePresetChange}
            columns={3}
            renderLabel={(preset) => (
              <span className="flex items-center gap-1">
                <UsdtIcon className="inline-block size-3.5" />
                <span>{preset.toLocaleString("en-US")}</span>
              </span>
            )}
          />

          <div className="flex items-center justify-between gap-3 rounded-control border border-line bg-inset px-3 py-1.5">
            <label htmlFor="custom-stake-input" className="text-caption font-medium text-fg-muted">
              Custom stake
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="custom-stake-input"
                type="number"
                inputMode="decimal"
                min={MATCH_RULES.minStakeUsdt}
                max={100000}
                step="any"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                onBlur={() => setCustomInput(String(stake))}
                className="min-h-11 w-24 rounded-control border border-line bg-surface px-2.5 py-2 text-right text-body-sm font-semibold tabular-nums text-fg focus-visible:outline-2 focus-visible:outline-offset-1"
              />
              <span className="text-caption font-semibold text-fg-muted">USDT</span>
            </div>
          </div>
        </div>

        <dl className="wager-ledger-panel">
          <div className="wager-ledger-row">
            <dt>Combined pot (2 players)</dt>
            <dd>{fmt(pot)}</dd>
          </div>
          <div className="wager-ledger-row">
            <dt>Platform infrastructure ({SETTLEMENT.platformFeePercent}%)</dt>
            <dd>{fmt((pot * SETTLEMENT.platformFeePercent) / 100)}</dd>
          </div>
          <div className="wager-ledger-row">
            <dt>6-tier referral pool ({SETTLEMENT.referralFeePercent}%)</dt>
            <dd>{fmt((pot * SETTLEMENT.referralFeePercent) / 100)}</dd>
          </div>

          <div className="wager-ledger-winner">
            <ShineBorder duration={8} borderWidth={1.25} />
            <dt>
              <strong>Winner claims ({SETTLEMENT.winnerPercent}% of pot)</strong>
              <span>+{SETTLEMENT.winnerNetGainPercent}% net gain on stake</span>
            </dt>
            <dd className="poster" aria-live="polite">
              <span>{amount(payout)}</span>
              <span className="font-sans text-caption font-semibold">USDT</span>
            </dd>
          </div>

          <div className="wager-ledger-row">
            <dt>Net profit on win</dt>
            <dd className="text-fg-win">+{fmt(netGain)}</dd>
          </div>
          <div className="wager-ledger-row">
            <dt>Max risk on defeat</dt>
            <dd>−{fmt(stake)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 space-y-3 border-t border-line pt-4">
        <PlayButton
          size="md"
          label={`Play ${stake} USDT in Telegram`}
          trackingLocation="wager_calculator_cta"
          className="w-full"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-fg-muted">
          <span className="flex items-center gap-1.5 font-semibold text-fg">
            <Icon name="shield-check" size={14} className="text-fg-win" />
            Stakes locked at match start
          </span>
          <span>18+ · You can lose your stake · Free Coach needs 0 USDT</span>
        </div>
      </div>
    </Card>
  );
}
