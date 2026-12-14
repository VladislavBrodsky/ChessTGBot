"use client";

import { useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { Icon } from "@/icons";
import { UsdtIcon } from "./UsdtIcon";
import { AnimatedBeam } from "./magicui/animated-beam";
import { BorderBeam } from "./magicui/border-beam";
import { DotPattern } from "./magicui/dot-pattern";
import { useShowcaseActivity } from "./home/useShowcaseActivity";
import { SETTLEMENT, winnerReceives } from "@/lib/config";

type FlowMode = 5 | 25 | 100 | "draw";
const FLOW_MODES: { value: FlowMode; label: string }[] = [
  { value: 5, label: "5 USDT" },
  { value: 25, label: "25 USDT" },
  { value: 100, label: "100 USDT" },
  { value: "draw", label: "Draw" },
];

/**
 * Interactive Settlement Pipeline with non-crossing S-curve AnimatedBeams, BorderBeam vault hub,
 * and live stake / draw simulation pills.
 */
export function EscrowFlowDiagram({ className = "" }: { className?: string }) {
  const [mode, setMode] = useState<FlowMode>(25);
  const { ref: visibilityRef, active } = useShowcaseActivity();
  const stageRef = useRef<HTMLDivElement>(null);
  const p1Ref = useRef<HTMLDivElement>(null);
  const p2Ref = useRef<HTMLDivElement>(null);
  const escrowRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const feeRef = useRef<HTMLDivElement>(null);
  const refPoolRef = useRef<HTMLDivElement>(null);

  const isDraw = mode === "draw";
  const stake = isDraw ? 25 : mode;
  const pot = stake * 2;
  const winAmount = winnerReceives(stake);
  const platformFee = (pot * SETTLEMENT.platformFeePercent) / 100;
  const affiliateFee = (pot * SETTLEMENT.referralFeePercent) / 100;

  return (
    <Card className={`escrow-flow bento-canopy mb-4 border border-line ${className}`} data-interactive-workspace>
      <div ref={visibilityRef} className="space-y-3">
        <div className="escrow-flow-header">
          <div className="flex items-center gap-2 min-w-0">
            <Badge tone="accent" icon="scales">
              Settlement Pipeline
            </Badge>
            <span className="hidden md:inline text-caption text-fg-muted">
              {isDraw ? "Stalemate / draw → 100% refunded" : "Equal stakes → Locked pot → Instant balance credit"}
            </span>
          </div>

          <div className="match-sim-toggle" role="group" aria-label="Simulate settlement mode">
            {FLOW_MODES.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                aria-pressed={mode === opt.value}
                onClick={() => setMode(opt.value)}
                className="match-sim-btn"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={stageRef}
          className="escrow-stage relative grid grid-cols-1 items-center justify-items-stretch gap-3 overflow-hidden rounded-media px-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-6 sm:px-5 sm:py-3.5"
          role="region"
          aria-label="Live escrow and payout settlement flow"
        >
          <p className="sr-only" aria-live="polite">
            {isDraw
              ? `In a drawn ${stake} USDT match, both players receive their ${stake} USDT stake back with zero fee.`
              : `Two ${stake} USDT stakes form a ${pot} USDT locked pot, settling ${winAmount.toFixed(2)} USDT (${SETTLEMENT.winnerPercent}%) to the winner, ${platformFee.toFixed(2)} USDT (${SETTLEMENT.platformFeePercent}%) to platform infrastructure, and ${affiliateFee.toFixed(2)} USDT (${SETTLEMENT.referralFeePercent}%) to affiliates.`}
          </p>
          <DotPattern width={16} height={16} cr={1} className="opacity-70" />

          {/* Left fan-in S-curve beams (reverse in Draw mode to visualize refund!) */}
          <AnimatedBeam
            containerRef={stageRef}
            fromRef={p1Ref}
            toRef={escrowRef}
            reverse={isDraw}
            duration={2.6}
            pathWidth={2.25}
            pathColor="var(--line-strong)"
            pathOpacity={0.55}
            gradientStartColor="var(--color-volt)"
            gradientStopColor="var(--color-win-fill)"
            paused={!active}
          />
          <AnimatedBeam
            containerRef={stageRef}
            fromRef={p2Ref}
            toRef={escrowRef}
            reverse={isDraw}
            delay={0.35}
            duration={2.6}
            pathWidth={2.25}
            pathColor="var(--line-strong)"
            pathOpacity={0.55}
            gradientStartColor="var(--color-volt)"
            gradientStopColor="var(--color-win-fill)"
            paused={!active}
          />

          {/* Right fan-out S-curve beams (never cross!) */}
          <AnimatedBeam
            containerRef={stageRef}
            fromRef={escrowRef}
            toRef={winRef}
            delay={0.7}
            duration={2.8}
            pathWidth={2.5}
            pathColor="var(--line-strong)"
            pathOpacity={0.65}
            gradientStartColor="var(--color-volt)"
            gradientStopColor="var(--color-win-fill)"
            paused={!active}
          />
          <AnimatedBeam
            containerRef={stageRef}
            fromRef={escrowRef}
            toRef={feeRef}
            delay={0.95}
            duration={3.1}
            gradientStartColor="var(--color-slate)"
            gradientStopColor="var(--color-smoke)"
            paused={!active}
            dimmed={isDraw}
          />
          <AnimatedBeam
            containerRef={stageRef}
            fromRef={escrowRef}
            toRef={refPoolRef}
            delay={1.15}
            duration={3.1}
            gradientStartColor="var(--color-win-fill)"
            gradientStopColor="var(--color-mint-border)"
            paused={!active}
            dimmed={isDraw}
          />

          {/* Column 1: Two Equal Players */}
          <div className="escrow-players relative z-10 flex flex-col gap-2.5">
            <div ref={p1Ref} className="escrow-node">
              <span className="escrow-token-pill">
                <UsdtIcon className="size-3.5 text-fg-win" />
              </span>
              <div>
                <strong>Player A</strong>
                <span className="tabular-nums">
                  {isDraw ? `↺ ${stake} USDT` : `${stake} USDT`}
                </span>
              </div>
            </div>
            <div ref={p2Ref} className="escrow-node">
              <span className="escrow-token-pill">
                <UsdtIcon className="size-3.5 text-fg-win" />
              </span>
              <div>
                <strong>Player B</strong>
                <span className="tabular-nums">
                  {isDraw ? `↺ ${stake} USDT` : `${stake} USDT`}
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Sculpted Central Locked Pot Hub */}
          <div className="escrow-pot relative z-10 flex flex-col items-center">
            <div ref={escrowRef} className="escrow-hub relative overflow-hidden">
              <BorderBeam
                size={96}
                duration={8}
                colorFrom="var(--color-win-fill)"
                colorTo="var(--color-win)"
                radius={16}
                paused={!active}
              />
              <DuotoneIcon name={isDraw ? "scales" : "lock"} tone="accent" size="sm" />
              <strong className="tabular-nums">{pot} USDT</strong>
              <span>{isDraw ? "Refunded" : "Locked Pot"}</span>
            </div>
          </div>

          {/* Column 3: 95 / 3 / 2 Distribution */}
          <div className="escrow-outcomes relative z-10 flex flex-col gap-2">
            <div ref={winRef} className="escrow-node escrow-node--winner">
              <Icon name={isDraw ? "scales" : "trophy"} size={15} className="shrink-0" />
              <div>
                <strong className="tabular-nums">
                  {isDraw
                    ? "100% Returned"
                    : `+${winAmount.toFixed(2)} USDT`}
                </strong>
                <span>
                  {isDraw ? "Each player" : `${SETTLEMENT.winnerPercent}% Winner`}
                </span>
              </div>
            </div>
            <div
              ref={feeRef}
              className={`escrow-node transition-opacity ${isDraw ? "opacity-45" : ""}`}
            >
              <Icon name="cpu" size={14} className="text-fg-muted shrink-0" />
              <div>
                <strong className="tabular-nums">
                  {isDraw ? "0.00 USDT" : `${platformFee.toFixed(2)} USDT`}
                </strong>
                <span>{SETTLEMENT.platformFeePercent}% Platform</span>
              </div>
            </div>
            <div
              ref={refPoolRef}
              className={`escrow-node transition-opacity ${isDraw ? "opacity-45" : ""}`}
            >
              <Icon name="users-three" size={14} className="text-fg-muted shrink-0" />
              <div>
                <strong className="tabular-nums">
                  {isDraw ? "0.00 USDT" : `${affiliateFee.toFixed(2)} USDT`}
                </strong>
                <span>{SETTLEMENT.referralFeePercent}% Affiliates</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
