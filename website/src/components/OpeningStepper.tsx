"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { FogBoard } from "@/components/FogBoard";
import { DotPattern } from "@/components/magicui/dot-pattern";

const ITALIAN_STEPS = [
  {
    move: "1. e4 e5",
    title: "Claim the center",
    note: "Control d5 and f5 immediately while opening lines for your bishop and queen.",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    boardLabel: "Italian Game after 1. e4 e5. White to move.",
  },
  {
    move: "2. Nf3 Nc6",
    title: "Develop with purpose",
    note: "Bring the knight to its best central square and put immediate pressure on e5.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    boardLabel: "Italian Game after 1. e4 e5 2. Nf3 Nc6. White to move.",
  },
  {
    move: "3. Bc4",
    title: "Activate the bishop",
    note: "Target the vulnerable f7 square and clear the kingside to castle early.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
    boardLabel: "Italian Game after 1. e4 e5 2. Nf3 Nc6 3. Bc4. Black to move.",
  },
] as const;

/**
 * Interactive opening trainer preview: tapping any move step updates the live FogBoard.
 */
export function OpeningStepper() {
  const [stepIndex, setStepIndex] = useState(2);
  const current = ITALIAN_STEPS[stepIndex];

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
                  onClick={() => setStepIndex(idx)}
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
        <DotPattern width={18} height={18} cr={1} className="opacity-35" />
        <div className="relative z-10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <Eyebrow>Opening principles</Eyebrow>
            <span className="rounded-full border border-mint-border bg-mint-tint px-2.5 py-0.5 font-mono text-caption font-semibold text-fg-win">
              {current.move}
            </span>
          </div>
          <FogBoard
            position={current.fen}
            label={current.boardLabel}
            showNotation
          />
          <p className="mt-4 text-caption text-fg-muted" aria-live="polite">
            <strong className="text-fg">{current.title}:</strong> {current.note}
          </p>
        </div>
      </Card>
    </section>
  );
}
