"use client";

import { useState, type CSSProperties } from "react";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { Button } from "@/components/ui/Button";
import { FogBoard } from "@/components/FogBoard";
import { playChessAudio } from "@/lib/chess-audio";
import { Icon } from "@/icons";

const ITALIAN_STEPS = [
  {
    move: "1. e4 e5",
    title: "Claim the center",
    note: "Control d5 and f5 immediately while opening lines for your bishop and queen.",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    boardLabel: "Italian Game after 1. e4 e5. White to move.",
    highlights: ["e4", "e5"] as const,
    origin: null as string | null,
    target: null as string | null,
  },
  {
    move: "2. Nf3 Nc6",
    title: "Develop with purpose",
    note: "Bring the knight to its best central square and put immediate pressure on e5.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    boardLabel: "Italian Game after 1. e4 e5 2. Nf3 Nc6. White to move.",
    highlights: ["f3", "c6"] as const,
    origin: "g1" as string | null,
    target: null as string | null,
  },
  {
    move: "3. Bc4",
    title: "Activate the bishop",
    note: "Target the vulnerable f7 square and clear the kingside to castle early.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
    boardLabel: "Italian Game after 1. e4 e5 2. Nf3 Nc6 3. Bc4. Black to move.",
    highlights: ["c4"] as const,
    origin: "f1" as string | null,
    target: "f7" as string | null,
  },
] as const;

/**
 * Interactive opening trainer preview: tapping any move step updates the live FogBoard.
 */
export function OpeningStepper() {
  const [stepIndex, setStepIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const current = ITALIAN_STEPS[stepIndex];

  const selectStep = (next: number) => {
    if (next !== stepIndex && soundEnabled) playChessAudio("move");
    setStepIndex(next);
  };
  const squareStyles: Record<string, CSSProperties> = {};
  if (current.origin) {
    squareStyles[current.origin] = { backgroundColor: "rgba(34, 165, 89, 0.22)" };
  }
  for (const sq of current.highlights) {
    squareStyles[sq] = { backgroundColor: "rgba(34, 197, 94, 0.32)" };
  }
  if (current.target) {
    squareStyles[current.target] = { boxShadow: "inset 0 0 0 2px rgba(255, 77, 79, 0.65)" };
  }

  return (
    <section
      id="openings"
      aria-labelledby="opening-heading"
      className="section-split"
    >
      <div>
        <span className="eyebrow">A plan you understand</span>
        <h2 id="opening-heading" className="editorial-title mt-5">
          Make the first moves make sense
        </h2>
        <p className="mt-5 max-w-[42ch] section-lead text-fg-muted">
          Start with the Italian Game: control the center, develop your pieces,
          and prepare to castle. Tap any move below to step through the board.
        </p>

        <ol className="opening-steps mt-6" aria-label="The ideas behind the Italian Game">
          {ITALIAN_STEPS.map((item, idx) => {
            const active = idx === stepIndex;
            return (
              <li key={item.move}>
                <button
                  type="button"
                  onClick={() => selectStep(idx)}
                  aria-pressed={active}
                  className="opening-step-btn"
                >
                  <span className="opening-step-move font-mono">{item.move}</span>
                  <span>
                    <strong className="block text-fg">{item.title}</strong>
                    <span className="text-body-sm text-fg-muted">{item.note}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <Card className="relative mx-auto w-full max-w-100 overflow-hidden border border-line">
        <div className="relative z-10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <Eyebrow>Opening principles</Eyebrow>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-full border border-mint-border bg-mint-tint px-2.5 py-0.5 font-mono text-caption font-semibold text-fg-win">
                {current.move}
              </span>
              <button
                type="button"
                aria-pressed={soundEnabled}
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playChessAudio("move");
                }}
                aria-label={soundEnabled ? "Mute opening board sound" : "Enable opening board sound"}
                className={`inline-flex min-h-11 items-center justify-center rounded-control border px-2.5 font-mono text-overline uppercase transition-colors cursor-pointer ${
                  soundEnabled
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-line bg-inset text-fg-muted hover:text-fg"
                }`}
              >
                {soundEnabled ? "SFX on" : "SFX off"}
              </button>
            </div>
          </div>
          <FogBoard
            key={current.move}
            position={current.fen}
            label={current.boardLabel}
            showNotation
            squareStyles={squareStyles}
          />
          <BlurCrossfade contentKey={current.move} className="mt-4">
            <p className="text-caption text-fg-muted" aria-live="polite">
              <strong className="text-fg">{current.title}:</strong> {current.note}
            </p>
          </BlurCrossfade>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={stepIndex === 0}
              onClick={() => selectStep(Math.max(0, stepIndex - 1))}
            >
              <Icon name="arrow-left" size={14} />
              Prev
            </Button>
            <span className="font-mono text-caption font-semibold tabular-nums text-fg-muted">
              0{stepIndex + 1} / 0{ITALIAN_STEPS.length}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={stepIndex === ITALIAN_STEPS.length - 1}
              onClick={() => selectStep(Math.min(ITALIAN_STEPS.length - 1, stepIndex + 1))}
            >
              Next
              <Icon name="arrow-right" size={14} />
            </Button>
          </div>
        </div>
      </Card>
    </section>
  );
}
