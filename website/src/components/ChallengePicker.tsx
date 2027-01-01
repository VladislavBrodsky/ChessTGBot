"use client";

import { useRef } from "react";
import { CHALLENGES } from "@/content/challenges";
import { useGlideIndicator } from "./ui/useGlideIndicator";

/** Compact 3-tab position switcher with Affect UI gliding indicator and SVG check-draw. */
export function ChallengePicker({
  index = 0,
  solvedIds = [],
  onSelect,
  disabled = false,
}: {
  index?: number;
  solvedIds?: readonly string[];
  onSelect?: (index: number) => void;
  disabled?: boolean;
}) {
  const tabsRef = useRef<HTMLDivElement>(null);
  useGlideIndicator(tabsRef, index);

  return (
    <div className="challenge-position-picker min-w-0">
      <div
        ref={tabsRef}
        className="challenge-tabs glide-container"
        role="group"
        aria-label="Choose a tactical position"
      >
        <span aria-hidden="true" className="glide-pill" />
        {CHALLENGES.map((puzzle, i) => {
          const isSolved = solvedIds.includes(puzzle.id);
          return (
            <button
              key={puzzle.id}
              type="button"
              aria-pressed={i === index}
              disabled={disabled}
              onClick={() => onSelect?.(i)}
              className="challenge-tab"
            >
              <span className="challenge-tab-num hidden sm:inline" aria-hidden="true">0{i + 1}</span>
              <span className="truncate">{puzzle.shortName}</span>
              {isSolved && (
                <span aria-label="Solved" className="inline-flex shrink-0 text-fg-win">
                  <svg
                    aria-hidden="true"
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="check-draw-svg"
                  >
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" opacity="0.35" />
                    <path
                      d="M5 8.25L7 10.25L11 6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      className="check-draw-path"
                    />
                  </svg>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
