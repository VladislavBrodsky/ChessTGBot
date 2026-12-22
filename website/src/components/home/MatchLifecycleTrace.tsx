"use client";

import { useId, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface TraceStage {
  id: "lock" | "validate" | "settle" | "withdraw";
  step: string;
  label: string;
  metric: string;
  icon: IconName;
  detail: string;
}

const TRACE_STAGES: readonly TraceStage[] = [
  {
    id: "lock",
    step: "01",
    label: "Matchmaking and stake lock",
    metric: `From ${MATCH_RULES.minStakeUsdt} USDT`,
    icon: "lock",
    detail:
      "Both players commit equal stakes before the match. Free Coach is a separate mode with no stake required.",
  },
  {
    id: "validate",
    step: "02",
    label: "Move validation",
    metric: "Server-side rules and clock",
    icon: "cpu",
    detail:
      "The server validates moves and manages the match clock. Legal-move validation alone cannot establish that a player used no outside assistance.",
  },
  {
    id: "settle",
    step: "03",
    label: "Result settlement",
    metric: `${SETTLEMENT.winnerPercent}% winner share`,
    icon: "lightning",
    detail: `Decided matches credit ${SETTLEMENT.winnerPercent}% of the combined pot to the winner’s app balance, including their original stake. Draws return both stakes with no fee.`,
  },
  {
    id: "withdraw",
    step: "04",
    label: "Wallet withdrawal",
    metric: "Separate from settlement",
    icon: "shield-check",
    detail:
      "Standard withdrawals require confirmation in the account owner’s Telegram bot chat before payout. Larger requests require manual review.",
  },
];

/** Illustrative match flow, not live transaction or fair-play telemetry. */
export function MatchLifecycleTrace() {
  const traceId = useId();
  const [activeId, setActiveId] = useState<TraceStage["id"] | null>("settle");

  return (
    <Card
      className="viral-dark-card flex flex-col gap-3 border border-line bg-surface lg:col-span-2"
      data-interactive-workspace
      data-match-trace="example"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h3 className="flex min-w-0 items-center gap-2 text-title font-semibold text-fg">
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-control border border-mint-border bg-mint-tint text-fg-win">
            <Icon name="lightning" size={14} />
          </span>
          How a match settles
        </h3>
        <Badge>Example flow</Badge>
      </div>

      <ol className="trace-step-list divide-y divide-line">
        {TRACE_STAGES.map((stage) => {
          const isOpen = stage.id === activeId;
          const panelId = `${traceId}-${stage.id}`;
          return (
            <li key={stage.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setActiveId((current) => current === stage.id ? null : stage.id)}
                className="trace-step-btn flex min-h-11 w-full items-start gap-3 py-3 text-left cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-control border text-caption font-semibold transition-colors duration-150 ${
                    isOpen
                      ? "border-mint-border bg-mint-tint text-fg-win"
                      : "border-line bg-inset text-fg-muted"
                  }`}
                >
                  {stage.step}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-body-sm font-semibold text-fg">
                    <Icon
                      name={stage.icon}
                      size={14}
                      className={`shrink-0 transition-colors duration-150 ${isOpen ? "text-fg-win" : "text-fg-muted"}`}
                    />
                    <span>{stage.label}</span>
                  </span>
                  <span className="mt-1 block text-caption text-fg-muted">{stage.metric}</span>
                </span>
                <Icon
                  name="caret-right"
                  size={16}
                  className={`trace-caret mt-1 shrink-0 ${isOpen ? "rotate-90 text-fg-win" : "text-fg-muted"}`}
                />
              </button>
              <p id={panelId} hidden={!isOpen} className="showcase-selection-feedback ml-9 pb-3 text-caption leading-relaxed text-fg-muted">
                {stage.detail}
              </p>
            </li>
          );
        })}
      </ol>

      <p className="mt-auto border-t border-line pt-3 text-caption text-fg-muted">
        Example only, not live match or payout status. USDT matches are 18+; you can lose your stake.
      </p>
    </Card>
  );
}
