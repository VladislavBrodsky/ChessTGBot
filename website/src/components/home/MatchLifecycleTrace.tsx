"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { MagicCard } from "@/components/magicui/magic-card";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface TraceStage {
  id: "lock" | "validate" | "settle" | "withdraw";
  step: string;
  label: string;
  metric: string;
  detail: string;
}

const TRACE_STAGES: readonly TraceStage[] = [
  {
    id: "lock",
    step: "01",
    label: "Stake lock",
    metric: `From ${MATCH_RULES.minStakeUsdt} USDT`,
    detail:
      "Both players commit equal stakes before move one. Free Coach runs separately with 0 USDT required.",
  },
  {
    id: "validate",
    step: "02",
    label: "Move validation",
    metric: "Server clocks",
    detail:
      "The server validates every legal move and runs both clocks centrally. Legal-move checks alone do not prove unaided play.",
  },
  {
    id: "settle",
    step: "03",
    label: "Result settlement",
    metric: `${SETTLEMENT.winnerPercent}% pot`,
    detail: `Decided matches credit ${SETTLEMENT.winnerPercent}% of the combined pot to the winner’s app balance, including their stake. Draws refund 100% with 0% fee.`,
  },
  {
    id: "withdraw",
    step: "04",
    label: "Wallet withdrawal",
    metric: "Bot confirm",
    detail:
      "Standard TON USDT withdrawals broadcast after you tap Confirm in Telegram bot chat; larger requests undergo manual review.",
  },
];

/** Minimalist 4-stage match lifecycle card paired beside WagersQuickSimulator. */
export function MatchLifecycleTrace() {
  const traceId = useId();
  const [activeId, setActiveId] = useState<TraceStage["id"] | null>("settle");
  const activeIdx = TRACE_STAGES.findIndex((stage) => stage.id === activeId);

  return (
    <MagicCard
      className="wager-sim-card flex min-w-0 flex-col justify-between gap-4 border border-line bg-surface p-5 sm:p-6"
      data-interactive-workspace
      data-match-trace="example"
    >
      {/* Clean Header + Razor-Thin 4-Segment Progress Hairline (zero nested boxes) */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-title font-semibold tracking-tight text-fg">
            How a match settles
          </h3>
          <span className="shrink-0 font-mono text-overline uppercase text-fg-muted">
            Example flow
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {TRACE_STAGES.map((stage, idx) => (
            <span
              key={stage.id}
              className={`h-0.5 rounded-full transition-colors duration-200 ${
                activeIdx === idx
                  ? "bg-win-fill"
                  : activeIdx > idx
                    ? "bg-mint-border"
                    : "bg-line-strong"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Quiet Editorial Stepper (no icon boxes, no nested pills) */}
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
                onClick={() => setActiveId((current) => (current === stage.id ? null : stage.id))}
                className="trace-step-btn flex min-h-12 w-full items-center gap-3 py-3 text-left cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={`w-6 shrink-0 font-mono text-caption font-semibold tabular-nums transition-colors duration-150 ${
                    isOpen ? "text-fg-win" : "text-fg-muted"
                  }`}
                >
                  {stage.step}
                </span>
                <span className="min-w-0 flex-1 truncate text-body-sm font-medium text-fg">
                  {stage.label}
                </span>
                <span
                  className={`shrink-0 font-mono text-overline tabular-nums ${
                    isOpen ? "font-semibold text-fg-win" : "text-fg-muted"
                  }`}
                >
                  {stage.metric}
                </span>
                <Icon
                  name="caret-right"
                  size={14}
                  className={`trace-caret shrink-0 ${isOpen ? "rotate-90 text-fg-win" : "text-fg-muted"}`}
                />
              </button>
              <p
                id={panelId}
                hidden={!isOpen}
                className="showcase-selection-feedback pb-3.5 pl-9 pr-2 text-caption leading-relaxed text-fg-muted"
              >
                {stage.detail}
              </p>
            </li>
          );
        })}
      </ol>

      {/* Single Quiet Footer Row */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5 text-caption text-fg-muted">
        <p className="min-w-0 flex-1">
          Example only, not live match or payout status. 18+ · You can lose your stake.
        </p>
        <Link
          href="/wagers#flow"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-fg-win transition-colors hover:text-fg"
        >
          <span>Wallet rails</span>
          <Icon name="arrow-right" size={14} />
        </Link>
      </div>
    </MagicCard>
  );
}
