"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import {
  calculateWagerExample,
  LOBBY_STAKE_PRESETS,
  MATCH_RULES,
  MAX_EXAMPLE_STAKE_USDT,
  SETTLEMENT,
} from "@/lib/config";
import { RollingNumber } from "./ui/RollingNumber";
import { Input } from "./ui/Input";
import { PlayButton } from "./PlayButton";

export function WagerDemo() {
  const [customInput, setCustomInput] = useState("5");
  const [shakeCount, setShakeCount] = useState(0);
  const example = calculateWagerExample(customInput);
  const activeStake = example ? example.stakeCents / 100 : null;

  function handleInputChange(nextValue: string) {
    const wasValid = calculateWagerExample(customInput) !== null;
    const isNextValid = calculateWagerExample(nextValue) !== null;
    setCustomInput(nextValue);
    if (wasValid && !isNextValid && nextValue.trim() !== "") {
      setShakeCount((c) => c + 1);
    }
  }

  return (
    <Card className="wager-example bento-canopy grid content-start gap-5 border border-line bg-surface" data-interactive-workspace>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <h3 className="text-heading-sm font-semibold tracking-tight">Match payout calculator</h3>
          <p className="mt-1 text-body-sm text-fg-muted">
            Choose a stake per player. This example uses two equal stakes and shows a decided match, not a guaranteed return.
          </p>
        </div>
        <span className="affect-status-chip affect-status-chip--active">
          {SETTLEMENT.winnerPercent}/{SETTLEMENT.platformFeePercent}/{SETTLEMENT.referralFeePercent} Split
        </span>
      </div>

      <div className="affect-wager-workspace">
        <div className="wager-example-controls grid min-w-0 content-start gap-4">
          <div className="grid min-w-0 gap-2">
            <p className="text-caption font-semibold text-fg">Stake per player (USDT)</p>
            <div
              role="group"
              aria-label="Lobby stake preset in USDT"
              className="wager-preset-rail"
            >
              {LOBBY_STAKE_PRESETS.map((preset) => {
                const selected = activeStake === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCustomInput(String(preset))}
                    className="wager-preset-btn"
                  >
                    ${preset.toLocaleString("en-US")}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="custom-stake-input" className="text-body-sm font-medium">Custom stake (USDT)</label>
            <div key={shakeCount} className={shakeCount > 0 && !example ? "input-error-shake" : ""}>
              <Input
                id="custom-stake-input"
                type="text"
                inputMode="decimal"
                value={customInput}
                onChange={(event) => handleInputChange(event.target.value)}
                aria-invalid={!example}
                aria-describedby="example-stake-help"
                className="tabular-nums"
              />
            </div>
            <p id="example-stake-help" className="text-caption text-fg-muted">
              {example
                ? "This calculator accepts up to two decimal places."
                : `Enter ${MATCH_RULES.minStakeUsdt}–${MAX_EXAMPLE_STAKE_USDT.toLocaleString("en-US")} USDT with up to two decimal places. This range is for the example only.`}
            </p>
          </div>
        </div>

        <div aria-live="polite" aria-atomic="true" className="wager-example-result grid gap-3">
          {example ? (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-caption text-fg-muted">
                  <span className="font-mono text-overline font-semibold uppercase text-fg">
                    Pot allocation trace
                  </span>
                  <span className="font-mono text-overline text-fg-win">
                    {SETTLEMENT.winnerPercent}% winner
                  </span>
                </div>
                <div className="affect-alloc-bar" aria-hidden="true">
                  <span className="affect-alloc-win" style={{ width: `${SETTLEMENT.winnerPercent}%` }} />
                  <span className="affect-alloc-platform" style={{ width: `${SETTLEMENT.platformFeePercent}%` }} />
                  <span className="affect-alloc-ref" style={{ width: `${SETTLEMENT.referralFeePercent}%` }} />
                </div>
              </div>
              <dl className="wager-ledger-panel">
                <div className="wager-ledger-row">
                  <dt>Combined pot (2 players)</dt>
                  <dd><RollingNumber value={example.potCents / 100} suffix=" USDT" /></dd>
                </div>
                <div className="wager-ledger-row">
                  <dt>Platform fee ({SETTLEMENT.platformFeePercent}%)</dt>
                  <dd><RollingNumber value={example.platformCents / 100} suffix=" USDT" /></dd>
                </div>
                <div className="wager-ledger-row" data-hue="sapphire">
                  <dt className="inline-flex items-center gap-1.5">
                    <span className="hue-dot" aria-hidden="true" />
                    <span>Referral pool ({SETTLEMENT.referralFeePercent}%)</span>
                  </dt>
                  <dd className="hue-ink"><RollingNumber value={example.referralCents / 100} suffix=" USDT" /></dd>
                </div>
                <div className="wager-ledger-winner">
                  <dt><strong>Winner balance credit (about {SETTLEMENT.winnerPercent}%)</strong></dt>
                  <dd className="poster">
                    <RollingNumber value={example.payoutCents / 100} />
                    <span className="font-sans text-caption font-semibold">USDT</span>
                  </dd>
                </div>
                <div className="wager-ledger-row">
                  <dt>Net gain on a win</dt>
                  <dd><RollingNumber value={example.netCents / 100} prefix="+" suffix=" USDT" /></dd>
                </div>
                <div className="wager-ledger-row" data-hue="coral">
                  <dt className="inline-flex items-center gap-1.5">
                    <span className="hue-dot" aria-hidden="true" />
                    <span>Stake lost on defeat</span>
                  </dt>
                  <dd className="hue-ink"><RollingNumber value={example.stakeCents / 100} prefix="−" suffix=" USDT" /></dd>
                </div>
                <div className="wager-ledger-row">
                  <dt>Refund per player on a draw</dt>
                  <dd><RollingNumber value={example.stakeCents / 100} suffix=" USDT" /></dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="rounded-media border border-line bg-inset p-4 text-body-sm text-fg-muted">Enter a valid stake to calculate the example. No previous result is shown.</p>
          )}
        </div>
      </div>

      <p className="text-caption text-fg-muted">
        Fees are rounded down to whole cents. Balance credit and wallet withdrawal are separate.{" "}
        <span data-hue="coral" className="hue-ink font-medium">18+ · You can lose your stake.</span>
      </p>
      <div className="grid gap-2 border-t border-line pt-4">
        <PlayButton size="md" label="Open Web3Chess in Telegram" trackingLocation="wager_calculator_cta" className="w-full" />
        <p className="text-caption text-fg-muted">Choose an available stake in the app. This example does not place or preselect a wager.</p>
      </div>
    </Card>
  );
}
