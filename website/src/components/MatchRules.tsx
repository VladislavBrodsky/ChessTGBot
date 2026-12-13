"use client";

import { useState, type ReactNode } from "react";
import type { IconName } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";
import { Badge } from "./ui/Badge";
import { Card } from "./ui/Card";
import { DuotoneIcon } from "./ui/DuotoneIcon";
import { UsdtIcon } from "./UsdtIcon";
import { DotPattern } from "./magicui/dot-pattern";

const minutes = MATCH_RULES.clockMinutes;
const feePercent = SETTLEMENT.platformFeePercent + SETTLEMENT.referralFeePercent;
const SIM_MODES = [0, 5, 25] as const;
type SimMode = (typeof SIM_MODES)[number];

/**
 * Interactive Bento Match Sheet: combines server-authoritative FIDE clock rules with a tactile
 * Free / 5 USDT / 25 USDT preview switcher and micro-visual chips inside every rule tile.
 */
export function MatchRules() {
  const [simStake, setSimStake] = useState<SimMode>(5);
  const [activeClock, setActiveClock] = useState<number>(3);
  const [mobileGroup, setMobileGroup] = useState<"all" | "stakes" | "clocks">("all");

  const isFree = simStake === 0;
  const payout = isFree ? 0 : winnerReceives(simStake);

  const rules: {
    index: string;
    icon: IconName;
    tone: "accent" | "neutral";
    featured?: boolean;
    label: string;
    value: string;
    note: string;
    visual: ReactNode;
  }[] = [
    {
      index: "01",
      icon: "clock",
      tone: "accent",
      label: "Clock",
      value: `${minutes[0]}–${minutes[minutes.length - 1]} min per side`,
      note: `Flat ${activeClock} min clock selected — zero increment, runs only on your turn.`,
      visual: (
        <div className="match-chip-strip" role="group" aria-label="Time control presets">
          {minutes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setActiveClock(m)}
              aria-pressed={activeClock === m}
              className="match-mini-pill"
            >
              {m}m
            </button>
          ))}
        </div>
      ),
    },
    {
      index: "02",
      icon: "coins",
      tone: "neutral",
      label: "Stake",
      value: isFree
        ? "0 USDT · Free Coach"
        : `${simStake} USDT equal stake`,
      note: isFree
        ? `Unlimited free practice, or play humans from ${MATCH_RULES.minStakeUsdt} USDT.`
        : "Paired with a rival on the exact same stake. You can lose your stake.",
      visual: (
        <div className="match-micro-bar">
          <span className="match-micro-tag">
            <UsdtIcon className="size-3 text-fg-win" />
            {isFree ? "Free mode" : `You: ${simStake} USDT`}
          </span>
          <span className="match-micro-sep">=</span>
          <span className="match-micro-tag">
            {isFree ? "Coach AI" : `Rival: ${simStake} USDT`}
          </span>
        </div>
      ),
    },
    {
      index: "03",
      icon: "trophy",
      tone: "accent",
      featured: true,
      label: "Win",
      value: isFree
        ? "XP & ELO progress"
        : `${payout.toFixed(2)} USDT (${SETTLEMENT.winnerPercent}% pot)`,
      note: isFree
        ? `Switch to ${SIM_MODES[1]} or ${SIM_MODES[2]} USDT above to preview the ${SETTLEMENT.winnerPercent}% pot credit.`
        : `Your ${simStake} USDT stake + ${(payout - simStake).toFixed(2)} USDT net gain. ${feePercent}% covers platform & referrals.`,
      visual: (
        <div className="match-pot-meter" aria-hidden="true">
          <span className="match-pot-meter-win" style={{ width: `${SETTLEMENT.winnerPercent}%` }} />
          <span className="match-pot-meter-fee" style={{ width: `${feePercent}%` }} />
        </div>
      ),
    },
    {
      index: "04",
      icon: "scales",
      tone: "neutral",
      label: "Draw",
      value: "Both stakes returned",
      note: "Stalemate, repetition, or agreed draw refunds each player 100% with zero fee.",
      visual: (
        <div className="match-micro-bar">
          <span className="match-micro-tag match-micro-tag--accent">
            {isFree ? "½ – ½ Draw" : `${simStake.toFixed(2)} USDT ↺`}
          </span>
          <span className="match-micro-muted">0% house fee</span>
        </div>
      ),
    },
    {
      index: "05",
      icon: "lightning",
      tone: "neutral",
      label: "First move",
      value: `${MATCH_RULES.firstMoveSeconds} seconds`,
      note: `${MATCH_RULES.offlineFirstMoveMinutes} min grace if matched while closed; missed start aborts & refunds.`,
      visual: (
        <div className="match-micro-bar">
          <span className="match-micro-tag">{MATCH_RULES.firstMoveSeconds}s live</span>
          <span className="match-micro-tag">{MATCH_RULES.offlineFirstMoveMinutes}m offline</span>
        </div>
      ),
    },
    {
      index: "06",
      icon: "arrow-counter-clockwise",
      tone: "neutral",
      label: "Disconnect",
      value: "Clock keeps running",
      note: "Reconnect before 0:00 to resume your game; flagging at 0:00 loses on time.",
      visual: (
        <div className="match-micro-bar">
          <span className="match-micro-live">
            <i aria-hidden="true" />
            Server clock
          </span>
          <span className="match-micro-muted">Auto-resume &lt; 0:00</span>
        </div>
      ),
    },
  ];

  return (
    <Card className="match-sheet bento-canopy">
      <div className="match-sheet-head">
        <div className="match-sheet-title">
          <Badge tone="accent" icon="shield-check">
            Match Rules Sheet
          </Badge>
          <span className="match-sheet-sub">Tap a stake or clock to preview</span>
        </div>
        <div className="match-sim-toggle" role="group" aria-label="Preview match stake">
          {SIM_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={simStake === mode}
              onClick={() => setSimStake(mode)}
              className="match-sim-btn"
            >
              {mode === 0 ? "Free" : `${mode} USDT`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5 border-b border-line bg-inset px-4 py-2 sm:hidden" role="group" aria-label="Filter match rules">
        {(
          [
            { id: "all", label: "All 6" },
            { id: "stakes", label: "Stakes & Pot" },
            { id: "clocks", label: "Clocks" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={mobileGroup === tab.id}
            onClick={() => setMobileGroup(tab.id)}
            className={`min-h-9 rounded-full border px-3 text-caption font-semibold cursor-pointer ${
              mobileGroup === tab.id
                ? "border-mint-border bg-mint-tint text-fg-win"
                : "border-line bg-surface text-fg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <dl className="match-rules">
        {rules.map((rule, idx) => {
          const isStakeRule = idx >= 1 && idx <= 3;
          const hiddenOnMobile =
            (mobileGroup === "stakes" && !isStakeRule) ||
            (mobileGroup === "clocks" && isStakeRule);
          return (
            <div
              key={rule.label}
              className={`match-rule ${hiddenOnMobile ? "hidden sm:block" : ""}`}
              data-featured={rule.featured ? "" : undefined}
            >
            {rule.featured && <DotPattern width={16} height={16} cr={1} className="opacity-45" />}
            <dt className="relative z-10">
              <div className="match-rule-head">
                <DuotoneIcon name={rule.icon} tone={rule.tone} size="sm" />
                <span>{rule.label}</span>
              </div>
              <span className="match-rule-num" aria-hidden="true">
                {rule.index}
              </span>
            </dt>
            <dd className="relative z-10">
              <p className="match-rule-value tabular-nums">{rule.value}</p>
              <p className="match-rule-note">{rule.note}</p>
              <div className="match-rule-visual">{rule.visual}</div>
            </dd>
          </div>
          );
        })}
      </dl>
    </Card>
  );
}
