"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface TraceStage {
  id: "lock" | "validate" | "settle" | "withdraw";
  step: string;
  label: string;
  status: string;
  metric: string;
  icon: IconName;
  detail: string;
}

const TRACE_STAGES: readonly TraceStage[] = [
  {
    id: "lock",
    step: "01",
    label: "Match Queue & Stake Lock",
    status: "LOCKED",
    metric: `From ${MATCH_RULES.minStakeUsdt} USDT`,
    icon: "lock",
    detail:
      "Both players commit equal stakes before move one—or launch Free Coach with 0 USDT at risk.",
  },
  {
    id: "validate",
    step: "02",
    label: "Server FIDE Move Validation",
    status: "VERIFIED",
    metric: "Authoritative clock",
    icon: "cpu",
    detail:
      "Every legal move and clock tick is verified server-side outside the browser for anti-tamper integrity.",
  },
  {
    id: "settle",
    step: "03",
    label: "Instant Result Settlement",
    status: "SETTLED",
    metric: `${SETTLEMENT.winnerPercent}% winner pot`,
    icon: "lightning",
    detail: `Decided wins credit ${SETTLEMENT.winnerPercent}% of the combined pot to app balance; draws refund 100% with 0% fee.`,
  },
  {
    id: "withdraw",
    step: "04",
    label: "Bot-Confirmed Payout",
    status: "CONFIRMED",
    metric: "1-tap HMAC",
    icon: "shield-check",
    detail:
      "Request wallet payouts anytime and approve them directly inside Telegram bot chat before release.",
  },
];

/**
 * AffectUI-inspired structured execution trace: calm hairline rows, crisp monospace
 * state chips, and progressive disclosure on click without nested card clutter.
 */
export function MatchLifecycleTrace() {
  const [activeId, setActiveId] = useState<TraceStage["id"]>("settle");

  return (
    <Card
      className="viral-dark-card flex flex-col justify-between gap-4 border border-line bg-surface lg:col-span-2"
      data-interactive-workspace
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-6 items-center justify-center rounded-control border border-mint-border bg-mint-tint text-fg-win">
            <Icon name="lightning" size={14} />
          </span>
          <span className="text-body-sm font-semibold text-fg">
            Match Execution Trace
          </span>
        </div>
        <span className="viral-live-badge">
          <i aria-hidden="true" />
          4 verified stages
        </span>
      </div>

      <ol className="divide-y divide-line">
        {TRACE_STAGES.map((stage) => {
          const isOpen = stage.id === activeId;
          return (
            <li key={stage.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setActiveId(stage.id)}
                className="flex min-h-11 w-full items-start gap-3 py-3 text-left transition-colors cursor-pointer"
              >
                <span
                  className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-control border font-mono text-overline font-bold ${
                    isOpen
                      ? "border-mint-border bg-mint-tint text-fg-win"
                      : "border-line bg-inset text-fg-muted"
                  }`}
                >
                  {stage.step}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-fg">
                      <Icon
                        name={stage.icon}
                        size={14}
                        className={isOpen ? "text-fg-win" : "text-fg-muted"}
                      />
                      <span>{stage.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-2 font-mono text-overline">
                      <span className="hidden text-fg-muted sm:inline">
                        {stage.metric}
                      </span>
                      <span
                        className={`rounded-pill border px-2 py-0.5 font-semibold ${
                          isOpen
                            ? "border-mint-border bg-mint-tint text-fg-win"
                            : "border-line bg-inset text-fg-muted"
                        }`}
                      >
                        {stage.status}
                      </span>
                    </span>
                  </div>

                  {isOpen && (
                    <p className="mt-1.5 text-caption leading-relaxed text-fg-muted">
                      {stage.detail}
                    </p>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption text-fg-muted">
        <span>Tap any stage to inspect protocol guarantees</span>
        <span className="font-mono text-overline font-semibold text-fg-win">
          0% draw fee · Server-side FIDE
        </span>
      </div>
    </Card>
  );
}
