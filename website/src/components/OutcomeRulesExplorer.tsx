"use client";

import { useState, type CSSProperties } from "react";
import { FogBoard } from "./FogBoard";
import { MagicCard } from "./magicui/magic-card";
import { Badge } from "./ui/Badge";
import { DotPattern } from "./magicui/dot-pattern";
import { SETTLEMENT } from "@/lib/config";

interface OutcomeDemo {
  id: "checkmate" | "stalemate" | "insufficient";
  tabLabel: string;
  badge: string;
  outcomeCode: string;
  payoutLabel: string;
  fen: string;
  summary: string;
  ruleCheck: string;
  settlementNote: string;
  kingSquare: string;
  highlightSquares: string[];
  accentType: "win" | "draw";
}

const OUTCOME_DEMOS: readonly OutcomeDemo[] = [
  {
    id: "checkmate",
    tabLabel: "Checkmate",
    badge: "Decisive Win (1–0)",
    outcomeCode: "1–0",
    payoutLabel: `${SETTLEMENT.winnerPercent}% Winner Pot`,
    fen: "3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1",
    summary:
      "Black’s king on g8 is attacked by Rd8, f7/g7/h7 block any retreat, and no defender can capture the rook or interpose.",
    ruleCheck: "King is IN check + 0 legal moves available.",
    settlementNote: `Match ends immediately. Decided winner receives ${SETTLEMENT.winnerPercent}% of the combined pot.`,
    kingSquare: "g8",
    highlightSquares: ["d8", "f8", "h8"],
    accentType: "win",
  },
  {
    id: "stalemate",
    tabLabel: "Stalemate",
    badge: "Immediate Draw (½–½)",
    outcomeCode: "½–½",
    payoutLabel: "100% Stake Refund",
    fen: "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1",
    summary:
      "Black’s king on h8 is NOT in check, yet Qf7 and Kg6 cover every adjacent square (g8, g7, h7) leaving zero legal moves.",
    ruleCheck: "King is NOT in check + 0 legal moves available.",
    settlementNote: "Declared an instant draw — both players keep 100% of their locked stakes with 0% fee.",
    kingSquare: "h8",
    highlightSquares: ["f7", "g8", "g7", "h7"],
    accentType: "draw",
  },
  {
    id: "insufficient",
    tabLabel: "FIDE 6.9 Draw",
    badge: "Timeout Draw (½–½)",
    outcomeCode: "½–½",
    payoutLabel: "100% Stake Refund",
    fen: "4k3/8/8/8/8/8/4N3/4K3 w - - 0 1",
    summary:
      "King + single Knight cannot construct checkmate by any sequence of legal moves against a lone King.",
    ruleCheck: "Neither side has mating material (or timeout vs bare K / K+N / K+B).",
    settlementNote: "Even if White’s clock hits 0:00 here, FIDE 6.9 scores a draw and refunds both stakes cleanly.",
    kingSquare: "e8",
    highlightSquares: ["e2", "e1"],
    accentType: "draw",
  },
];

/** Interactive 8x8 visualizer contrasting Checkmate, Stalemate, and FIDE 6.9 draws. */
export function OutcomeRulesExplorer() {
  const [selectedId, setSelectedId] = useState<OutcomeDemo["id"]>("checkmate");
  const current = OUTCOME_DEMOS.find((item) => item.id === selectedId) ?? OUTCOME_DEMOS[0];

  const squareStyles: Record<string, CSSProperties> = {
    [current.kingSquare]: {
      boxShadow:
        current.accentType === "win"
          ? "inset 0 0 0 3px rgba(255, 77, 79, 0.85)"
          : "inset 0 0 0 3px rgba(200, 255, 61, 0.78)",
      backgroundColor:
        current.accentType === "win"
          ? "rgba(255, 77, 79, 0.22)"
          : "rgba(200, 255, 61, 0.24)",
    },
  };
  for (const sq of current.highlightSquares) {
    squareStyles[sq] = { backgroundColor: "rgba(34, 165, 89, 0.28)" };
  }

  return (
    <MagicCard data-interactive-workspace className="relative overflow-hidden border border-line">
      <DotPattern width={18} height={18} cr={1} className="opacity-20" />
      <div className="relative z-10 grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone={current.accentType === "win" ? "accent" : "neutral"} icon="scales">
              {current.badge}
            </Badge>
            <span className="font-mono text-caption font-semibold text-fg-win">
              {current.payoutLabel}
            </span>
          </div>

          <div
            className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-1.5 rounded-control border border-line bg-inset p-1"
            role="group"
            aria-label="Select chess ending outcome"
          >
            {OUTCOME_DEMOS.map((demo) => {
              const active = demo.id === current.id;
              return (
                <button
                  key={demo.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(demo.id)}
                  className={`min-h-11 rounded-control border px-2 text-caption font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-mint-border bg-mint-tint text-fg-win"
                      : "border-transparent text-fg-muted hover:text-fg"
                  }`}
                >
                  {demo.tabLabel}
                </button>
              );
            })}
          </div>

          <div className="affiliate-payout-dock space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-title font-semibold text-fg">{current.tabLabel}</h3>
              <span className="font-mono text-caption font-bold text-fg-win">
                Score {current.outcomeCode}
              </span>
            </div>
            <p className="text-body-sm text-fg-muted">{current.summary}</p>
            <div className="border-t border-line pt-2.5 space-y-1 text-caption">
              <p className="font-semibold text-fg">{current.ruleCheck}</p>
              <p className="text-fg-win font-medium">{current.settlementNote}</p>
            </div>
          </div>

          <p className="text-caption text-fg-muted">
            Threefold repetition (same board 3 times), the 50-move rule without captures or pawn advances, and mutual agreement also conclude as drawn matches.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[20rem]">
          <FogBoard
            key={current.id}
            position={current.fen}
            label={`${current.tabLabel} board position example`}
            showNotation
            squareStyles={squareStyles}
          />
        </div>
      </div>
    </MagicCard>
  );
}
