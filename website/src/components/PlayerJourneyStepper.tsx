"use client";

import { useRef, useState } from "react";
import { Card } from "./ui/Card";
import { DuotoneIcon } from "./ui/DuotoneIcon";
import { Badge } from "./ui/Badge";
import { MetaLine } from "./ui/MetaLine";
import { Button } from "./ui/Button";
import { BlurCrossfade } from "./ui/BlurCrossfade";
import { useGlideIndicator } from "./ui/useGlideIndicator";
import { type IconName } from "@/icons";
import { BOT_USERNAME, MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface JourneyStep {
  id: "open" | "pace" | "pair" | "settle";
  step: string;
  shortTitle: string;
  icon: IconName;
  title: string;
  body: string;
  tags: readonly string[];
}

const JOURNEY_STEPS: readonly JourneyStep[] = [
  {
    id: "open",
    step: "01",
    shortTitle: "Open app",
    icon: "telegram-logo",
    title: "Open your new arena in Telegram",
    body: "Tap Play in Telegram. Web3Chess opens directly as a Mini App using your Telegram profile—no passwords, seed phrases, or separate app downloads.",
    tags: [`@${BOT_USERNAME}`, "Telegram Mini App"],
  },
  {
    id: "pace",
    step: "02",
    shortTitle: "Settings",
    icon: "coins",
    title: "Pick free practice or a matched stake",
    body: "Warm up for free against Free Coach, our computer opponent, or select a Bullet, Blitz, or Rapid match with an equal USDT stake against another player. You can lose your stake; wager matches are 18+.",
    tags: ["Free Coach AI", "Flat clocks, no increment", `From ${MATCH_RULES.minStakeUsdt} USDT`],
  },
  {
    id: "pair",
    step: "03",
    shortTitle: "Pairing",
    icon: "users-three",
    title: "Find an opponent",
    body: "Matchmaking starts with your rating, requested clock and equal stake. Eligible ratings and clocks may widen as you wait. Telegram can notify you when an opponent is found.",
    tags: ["Rating-based pairing", "Equal stake", "Telegram notification"],
  },
  {
    id: "settle",
    step: "04",
    shortTitle: "Result",
    icon: "shield-check",
    title: "Play and settle the result",
    body: `The backend validates every legal move and keeps both clocks. A decided wager match credits ${SETTLEMENT.winnerPercent}% of the combined pot to the winner’s app balance. Draws return both stakes. Wallet withdrawals are separate.`,
    tags: [`${SETTLEMENT.winnerPercent}% Winner Pot`, "100% Draw Refund", "Separate wallet withdrawal"],
  },
];

export function PlayerJourneyStepper() {
  const [activeId, setActiveId] = useState<JourneyStep["id"]>("open");
  const stepsRef = useRef<HTMLDivElement>(null);
  const currentIndex = Math.max(0, JOURNEY_STEPS.findIndex((step) => step.id === activeId));
  const current = JOURNEY_STEPS[currentIndex] ?? JOURNEY_STEPS[0];
  const progressScale = (currentIndex + 1) / JOURNEY_STEPS.length;

  useGlideIndicator(stepsRef, activeId);

  return (
    <Card className="border border-line bg-surface" data-interactive-workspace>
      <div className="min-w-0 space-y-4">
        <div
          ref={stepsRef}
          className="glide-container grid grid-cols-4 gap-1.5 sm:gap-2"
          role="group"
          aria-label="Player journey steps"
        >
          <span aria-hidden="true" className="glide-pill" />
          {JOURNEY_STEPS.map((item) => {
            const active = item.id === activeId;
            return (
              <Button
                key={item.id}
                variant="soft"
                aria-pressed={active}
                onClick={() => setActiveId(item.id)}
                className={`relative z-10 min-w-0 flex-col gap-0.5 px-1.5 text-overline sm:flex-row sm:gap-1.5 sm:px-3 sm:text-caption ${
                  active ? "border-transparent bg-transparent text-fg-win" : "text-fg-muted"
                }`}
              >
                <span className="font-mono text-overline tabular-nums text-fg-win">{item.step}</span>
                <span className="truncate max-w-full">{item.shortTitle}</span>
              </Button>
            );
          })}
        </div>

        {/* Affect UI Progress Tracker rail showing current step position */}
        <div className="journey-progress-track" aria-hidden="true">
          <div
            className="journey-progress-fill"
            style={{ transform: `scaleX(${progressScale})` }}
          />
        </div>

        <div aria-live="polite" aria-atomic="true">
          <BlurCrossfade contentKey={current.id}>
            <div className="grid gap-4 pt-2 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start">
              <DuotoneIcon name={current.icon} tone="accent" size="lg" />
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Step {current.step} of {JOURNEY_STEPS.length}</Badge>
                  <span className="affect-status-chip affect-status-chip--active">
                    {current.shortTitle}
                  </span>
                </div>
                <h3 className="text-heading-sm font-medium tracking-tight text-fg">{current.title}</h3>
                <p className="max-w-[58ch] text-body-sm leading-relaxed text-fg-muted">{current.body}</p>
                <MetaLine items={[...current.tags]} />
              </div>
            </div>
          </BlurCrossfade>
        </div>
      </div>
    </Card>
  );
}
