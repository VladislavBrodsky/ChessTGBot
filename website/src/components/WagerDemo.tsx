"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useState } from "react";
import { LARGEST_LOBBY_PRESET, LOBBY_STAKE_PRESETS, MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { SegmentedControl } from "./ui/SegmentedControl";
import { UsdtIcon } from "./UsdtIcon";
import { Icon } from "@/icons";

const amount = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt = (n: number) => `${amount(n)} USDT`;

export function WagerDemo() {
  const [stake, setStake] = useState<number>(5);
  const pot = stake * 2;
  const payout = winnerReceives(stake);
  const netGain = payout - stake;

  return (
    <Card
      className="flex flex-col justify-between p-6 sm:p-7 bg-surface border border-line rounded-2xl relative overflow-hidden h-full"
      data-interactive-workspace
    >
      <div className="space-y-4">
        {/* Card Header */}
        <div className="flex flex-wrap gap-2 items-center justify-between gap-3">
          <Badge tone="accent" icon="coins">
            Interactive Prize Calculator
          </Badge>
          <span className="text-caption font-semibold text-fg bg-inset border border-line px-2.5 py-0.5 rounded-full">
            95% Winner Payout
          </span>
        </div>

        <div>
          <h3 className="text-heading-sm font-medium tracking-tight mb-1">
            Simulate match stakes &amp; returns
          </h3>
          <p className="text-body-sm text-fg-muted">
            Pick one of the app lobby&rsquo;s stake presets to model the combined pot, settlement split, and net gain
          </p>
        </div>

        {/* Stake selector: the app lobby's presets */}
        <div className="space-y-2">
          <SegmentedControl
            label="Lobby stake preset in USDT"
            options={LOBBY_STAKE_PRESETS}
            value={stake}
            onChange={setStake}
            columns={3}
            renderLabel={(preset) => (
              <span className="flex items-center gap-1">
                {/* Inherits the pill's text colour so it stays visible on the pressed (inverse) pill. */}
                <UsdtIcon className="size-3.5 inline-block" />
                <span>{preset.toLocaleString("en-US")}</span>
              </span>
            )}
          />
          <p className="text-caption text-fg-muted">
            Lobby presets run from {MATCH_RULES.minStakeUsdt} to {LARGEST_LOBBY_PRESET.toLocaleString("en-US")} USDT. You can also enter a custom stake from {MATCH_RULES.minStakeUsdt} USDT, up to your balance.
          </p>
        </div>

        {/* Breakdown DL */}
        <dl className="wager-ledger grid gap-2.5 border-t border-line pt-4 text-body-sm tabular-nums [&_dd]:shrink-0 [&_dd]:whitespace-nowrap">
          <div className="flex justify-between items-center gap-4">
            <dt className="text-fg-muted">Combined pot (2 players)</dt>
            <dd className="font-semibold text-fg">{fmt(pot)}</dd>
          </div>
          <div className="flex justify-between items-center gap-4">
            <dt className="text-fg-muted">
              Platform infrastructure fee ({SETTLEMENT.platformFeePercent}%)
            </dt>
            <dd className="text-fg-muted">
              {fmt((pot * SETTLEMENT.platformFeePercent) / 100)}
            </dd>
          </div>
          <div className="flex justify-between items-center gap-4">
            <dt className="text-fg-muted">
              6-tier referral community pool ({SETTLEMENT.referralFeePercent}%)
            </dt>
            <dd className="text-fg font-semibold">
              {fmt((pot * SETTLEMENT.referralFeePercent) / 100)}
            </dd>
          </div>

          {/* Winner Take Callout Box */}
          <div className="rounded-xl border border-line bg-inset p-4 my-1">
            <dt className="flex flex-wrap items-center justify-between gap-2 text-caption font-medium text-fg-muted">
              Winner claims (95% of pot)
              <span className="rounded-full border border-line bg-inset px-2.5 py-0.5 text-caption font-bold text-fg">
                +90% of stake on a win
              </span>
            </dt>
            <dd
              className="wager-result poster mt-1 text-fg font-bold flex items-baseline gap-2"
              aria-live="polite"
            >
              <span>{amount(payout)}</span>
              <span className="wager-result-unit font-sans font-semibold">USDT</span>
            </dd>
          </div>

          <div className="flex justify-between items-center gap-4 pt-1">
            <dt className="text-fg-muted">Net profit on win</dt>
            <dd className="font-semibold text-fg">+{fmt(netGain)}</dd>
          </div>
          <div className="flex justify-between items-center gap-4">
            <dt className="text-fg-muted">Max risk on defeat</dt>
            <dd className="font-semibold text-fg">−{fmt(stake)}</dd>
          </div>
        </dl>
      </div>

      {/* Footer Status Bar */}
      <div className="mt-5 pt-3.5 border-t border-line flex flex-wrap gap-2 items-center justify-between text-caption text-fg-muted">
        <span className="flex items-center gap-1.5 text-fg font-semibold">
          <Icon name="shield-check" size={14} />
          Stakes locked at match start
        </span>
        <span className="text-fg font-semibold">Instant balance credit</span>
      </div>
    </Card>
  );
}

