"use client";

import { useState } from "react";
import { Icon } from "@/icons";
import { SETTLEMENT, winnerReceives } from "@/lib/config";

const EXAMPLE_STAKES = [5, 25, 100] as const;

/** Illustrative settlement math, not player activity or a transaction record. */
export function SettlementExample() {
  const [stake, setStake] = useState<number>(25);
  const pot = stake * 2;
  const payout = winnerReceives(stake);

  return (
    <div className="settlement-feed">
      <div className="settlement-status">
        <span className="settlement-status-title">
          <i aria-hidden="true" />
          <span>Example match receipt</span>
        </span>
        <div className="settlement-tabs" role="group" aria-label="Example stake in USDT">
          {EXAMPLE_STAKES.map((preset) => (
            <button
              key={preset}
              type="button"
              className="settlement-tab"
              aria-pressed={stake === preset}
              onClick={() => setStake(preset)}
            >
              ${preset}
            </button>
          ))}
        </div>
      </div>

      <div className="pot-mini-bar" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div className="settlement-list" aria-live="polite">
        <div className="settlement-row">
          <span className="settlement-icon"><Icon name="coins" size={15} /></span>
          <div className="settlement-player"><span>Each player stakes</span></div>
          <div className="settlement-amount"><strong>{stake} USDT</strong></div>
        </div>
        <div className="settlement-row">
          <span className="settlement-icon"><Icon name="sword" size={15} /></span>
          <div className="settlement-player"><span>Combined match pot</span></div>
          <div className="settlement-amount"><strong>{pot} USDT</strong></div>
        </div>
        <div className="settlement-row" data-winner="true">
          <span className="settlement-icon"><Icon name="trophy" size={15} /></span>
          <div className="settlement-player"><span>Winner receives ({SETTLEMENT.winnerPercent}%)</span></div>
          <div className="settlement-amount"><strong>{payout.toFixed(2)} USDT</strong></div>
        </div>
      </div>
    </div>
  );
}
