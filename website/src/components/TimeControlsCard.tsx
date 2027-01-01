"use client";

import { useRef, useState } from "react";
import { MagicCard } from "./magicui/magic-card";
import { BlurCrossfade } from "./ui/BlurCrossfade";
import { useGlideIndicator } from "./ui/useGlideIndicator";
import { Icon } from "@/icons";
import { MATCH_RULES } from "@/lib/config";

const CLOCK_PRESETS = [
  {
    minutes: 1,
    category: "Bullet",
    title: "1 min Bullet",
    pace: "Lightning calculation",
    detail: "60 seconds total per player, zero increment. Pure instinct and premove speed decide scrambles.",
  },
  {
    minutes: 3,
    category: "Blitz",
    title: "3 min Blitz",
    pace: "Fast tactical duel",
    detail: "180 seconds flat per player. Standard competitive blitz tempo with rapid tactical swings.",
  },
  {
    minutes: 5,
    category: "Blitz",
    title: "5 min Blitz",
    pace: "Balanced speed chess",
    detail: "300 seconds flat per player. Enough time for opening traps and endgame conversion.",
  },
  {
    minutes: 10,
    category: "Rapid",
    title: "10 min Rapid",
    pace: "Structured thinking",
    detail: "600 seconds flat per player. Deeper middlegame calculation with steady clock pressure.",
  },
  {
    minutes: 15,
    category: "Rapid / Classic",
    title: "15 / 30 / 60 min",
    pace: "Full classical depth",
    detail: "Up to 60 minutes per side for high-precision strategic preparation and tournament play.",
  },
] as const;

/** Interactive FIDE clock & flagging explorer for /rules Section 04 with gliding selector & BlurCrossfade. */
export function TimeControlsCard() {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(5);
  const stripRef = useRef<HTMLDivElement>(null);
  const current = CLOCK_PRESETS.find((p) => p.minutes === selectedMinutes) ?? CLOCK_PRESETS[2];

  useGlideIndicator(stripRef, current.minutes);

  return (
    <div data-interactive-workspace className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <MagicCard className="border border-line space-y-4">
        <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-line pb-3 text-caption">
          <span className="inline-flex items-center gap-2 font-semibold text-fg">
            <Icon name="clock" size={16} className="text-fg-win" />
            <span>{current.category} tempo</span>
          </span>
          <span className="font-mono text-caption text-fg-muted">0s increment</span>
        </div>

        <div
          ref={stripRef}
          className="glide-container grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(4.25rem,1.5fr)] gap-1 rounded-media border border-line bg-inset p-1"
          role="group"
          aria-label="Inspect match time controls"
        >
          <span aria-hidden="true" className="glide-pill" />
          {CLOCK_PRESETS.map((preset) => {
            const active = preset.minutes === current.minutes;
            return (
              <button
                key={preset.minutes}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedMinutes(preset.minutes)}
                className={`relative z-10 min-h-11 rounded-control px-1 text-caption font-mono font-bold transition-colors cursor-pointer ${
                  active ? "text-fg-win" : "text-fg-muted hover:text-fg"
                }`}
              >
                {preset.minutes === 15 ? "15–60m" : `${preset.minutes}m`}
              </button>
            );
          })}
        </div>

        <div className="affiliate-payout-dock" aria-live="polite">
          <BlurCrossfade contentKey={current.minutes}>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-title font-semibold text-fg">{current.title}</strong>
                <span className="font-mono text-caption font-semibold text-fg-win">{current.pace}</span>
              </div>
              <p className="text-body-sm text-fg-muted">{current.detail}</p>
            </div>
          </BlurCrossfade>
        </div>

        <p className="text-caption text-fg-muted">
          Lobby clocks include {MATCH_RULES.clockMinutes.join(", ")} minutes per side. Both clocks are maintained server-side with automatic {MATCH_RULES.firstMoveSeconds}s first-move abort protection.
        </p>
      </MagicCard>

      <MagicCard className="border border-line flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-line pb-3 text-caption">
            <span className="inline-flex items-center gap-2 font-semibold text-fg">
              <Icon name="lightning" size={16} className="text-fg-muted" />
              <span>Timeout rules</span>
            </span>
            <span className="font-mono text-caption text-fg-win">0:00 flagfall</span>
          </div>
          <h3 className="text-heading-sm font-semibold text-fg">
            What happens when a clock hits 0:00
          </h3>
          <p className="text-body-sm text-fg-muted">
            When your timer reaches zero, you are flagged. The outcome depends on whether your opponent still holds mating material:
          </p>
        </div>

        <ul className="divide-y divide-line border-y border-line">
          <li className="flex items-start gap-2.5 py-2.5 text-caption">
            <Icon name="x" size={15} className="mt-0.5 shrink-0 text-fg-loss" />
            <span className="text-fg-muted">
              <strong className="text-fg">Opponent can checkmate:</strong> Timeout counts as a loss (95% pot settles to opponent).
            </span>
          </li>
          <li className="flex items-start gap-2.5 py-2.5 text-caption">
            <Icon name="check-circle" size={15} className="mt-0.5 shrink-0 text-fg-win" />
            <span className="text-fg-muted">
              <strong className="text-fg">Bare King / K+N / K+B left:</strong> Declared a Draw (FIDE 6.9) — both stakes return 100%.
            </span>
          </li>
        </ul>
      </MagicCard>
    </div>
  );
}
