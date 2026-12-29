"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { calculateWagerExample, SETTLEMENT } from "@/lib/config";

const STAKES = [5, 25, 100] as const;
const OUTCOMES = ["win", "draw"] as const;

/** A local balance example, never a live escrow or transfer status. */
export function EscrowFlowDiagram({ className = "" }: { className?: string }) {
  const [stake, setStake] = useState<(typeof STAKES)[number]>(25);
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number]>("win");
  const example = calculateWagerExample(String(stake))!;
  const isDraw = outcome === "draw";

  return (
    <Card className={`settlement-example bento-canopy mb-4 grid gap-5 border border-line ${className}`} data-interactive-workspace>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <h3 className="text-heading-sm font-semibold">How a match settles</h3>
          <p className="mt-1 text-body-sm text-fg-muted">
            An illustrative app-balance example. Change the stake or result to see what happens to the combined pot.
          </p>
        </div>
        <span className="affect-status-chip affect-status-chip--active">
          {isDraw ? "0% Draw Fee" : `${SETTLEMENT.winnerPercent}% Winner Pot`}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <p className="text-caption font-semibold">Stake per player</p>
          <SegmentedControl label="Settlement example stake" options={STAKES} value={stake}
            onChange={setStake} columns={3} renderLabel={(value) => `${value} USDT`} />
        </div>
        <div className="grid gap-1.5">
          <p className="text-caption font-semibold">Match result</p>
          <SegmentedControl label="Settlement example result" options={OUTCOMES} value={outcome}
            onChange={setOutcome} columns={2} renderLabel={(value) => value === "win" ? "Decided win" : "Draw"} />
        </div>
      </div>

      <div aria-live="polite" aria-atomic="true">
        <ol className="settlement-example-stages">
          <li>
            <div className="affect-trace-stage-head">
              <h4 className="text-body-sm font-semibold tabular-nums">01 · Players commit</h4>
              <span className="affect-status-chip">Committed</span>
            </div>
            <dl className="settlement-example-rows">
              <div><dt>Player A</dt><dd><RollingNumber value={example.stakeCents / 100} suffix=" USDT" /></dd></div>
              <div><dt>Player B</dt><dd><RollingNumber value={example.stakeCents / 100} suffix=" USDT" /></dd></div>
            </dl>
          </li>
          <li className="settlement-example-pot" data-hue="sapphire">
            <div className="affect-trace-stage-head">
              <h4 className="text-body-sm font-semibold tabular-nums">02 · Combined pot</h4>
              <span className="affect-status-chip hue-badge inline-flex items-center gap-1.5">
                <span className="hue-dot" aria-hidden="true" />
                <span>Locked</span>
              </span>
            </div>
            <strong className="text-heading-sm tabular-nums">
              <RollingNumber value={example.potCents / 100} suffix=" USDT" />
            </strong>
            <p className="text-caption text-fg-muted">Held in the app until the result</p>
          </li>
          <li>
            <div className="affect-trace-stage-head">
              <h4 className="text-body-sm font-semibold tabular-nums">03 · Balance allocation</h4>
              <span className="affect-status-chip affect-status-chip--active">
                {isDraw ? "Refunded" : "Settled"}
              </span>
            </div>
            <BlurCrossfade contentKey={outcome}>
              <dl className="settlement-example-rows">
                {isDraw ? (
                  <>
                    <div className="settlement-example-credit"><dt>Player A refund</dt><dd><RollingNumber value={example.stakeCents / 100} suffix=" USDT" /></dd></div>
                    <div className="settlement-example-credit"><dt>Player B refund</dt><dd><RollingNumber value={example.stakeCents / 100} suffix=" USDT" /></dd></div>
                    <div><dt>Total fees</dt><dd><RollingNumber value={0} suffix=" USDT" /></dd></div>
                  </>
                ) : (
                  <>
                    <div className="settlement-example-credit"><dt>Winner credit ({SETTLEMENT.winnerPercent}%)</dt><dd><RollingNumber value={example.payoutCents / 100} suffix=" USDT" /></dd></div>
                    <div><dt>Platform ({SETTLEMENT.platformFeePercent}%)</dt><dd><RollingNumber value={example.platformCents / 100} suffix=" USDT" /></dd></div>
                    <div data-hue="sapphire"><dt className="inline-flex items-center gap-1.5"><span className="hue-dot" aria-hidden="true" /><span>Referral pool ({SETTLEMENT.referralFeePercent}%)</span></dt><dd className="hue-ink"><RollingNumber value={example.referralCents / 100} suffix=" USDT" /></dd></div>
                  </>
                )}
              </dl>
            </BlurCrossfade>
          </li>
        </ol>
      </div>
      <p className="text-caption text-fg-muted">
        Balance credit is not a wallet withdrawal. This example does not place a wager.{" "}
        <span data-hue="coral" className="hue-ink font-medium">18+ · You can lose your stake.</span>
      </p>
    </Card>
  );
}
