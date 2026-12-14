"use client";

import { useState } from "react";
import { Card } from "./ui/Card";
import { DuotoneIcon } from "./ui/DuotoneIcon";
import { Icon, type IconName } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface JourneyStep {
  id: "open" | "pace" | "pair" | "settle";
  step: string;
  shortTitle: string;
  icon: IconName;
  status: string;
  title: string;
  body: string;
  tags: readonly string[];
}

const JOURNEY_STEPS: readonly JourneyStep[] = [
  {
    id: "open",
    step: "01",
    shortTitle: "Open Arena",
    icon: "telegram-logo",
    status: "Zero installs",
    title: "Open your new arena in Telegram",
    body: "Tap Play in Telegram. Web3Chess opens directly as a Mini App using your Telegram profile—no passwords, seed phrases, or separate app downloads.",
    tags: ["@chess_matbot", "Mini App Ready", "1-Tap Launch"],
  },
  {
    id: "pace",
    step: "02",
    shortTitle: "Stake & Clock",
    icon: "coins",
    status: `Free or ${MATCH_RULES.minStakeUsdt}+ USDT`,
    title: "Pick free practice or a matched stake",
    body: "Warm up for free against Free Coach, our computer opponent, or select a Bullet, Blitz, or Rapid match with an optional USDT stake on GRAM rails.",
    tags: ["Free Coach AI", "1m · 3m · 5m · 10m", `From ${MATCH_RULES.minStakeUsdt} USDT`],
  },
  {
    id: "pair",
    step: "03",
    shortTitle: "Matchmaking",
    icon: "users-three",
    status: "Chat notification",
    title: "Pair by ELO without waiting on screen",
    body: "Matchmaking checks your rating, time control, and exact stake. Close the Mini App while waiting and the bot pings you in Telegram the second a rival joins.",
    tags: ["ELO Bracket", "Same Terms", "Live Chat Ping"],
  },
  {
    id: "settle",
    step: "04",
    shortTitle: "95% Payout",
    icon: "shield-check",
    status: `${SETTLEMENT.winnerPercent}% winner pot`,
    title: "Server moves & instant settlement",
    body: `The backend validates every legal move and keeps both clocks. Decided matches credit ${SETTLEMENT.winnerPercent}% of the combined pot to your balance; bot chat confirms withdrawals.`,
    tags: [`${SETTLEMENT.winnerPercent}% Winner Pot`, "100% Draw Refund", "Bot-Confirmed Payout"],
  },
];

export function PlayerJourneyStepper() {
  const [activeId, setActiveId] = useState<JourneyStep["id"]>("open");
  const current =
    JOURNEY_STEPS.find((step) => step.id === activeId) ?? JOURNEY_STEPS[0];

  return (
    <Card className="bento-canopy border border-line bg-surface" data-interactive-workspace>
      <div className="space-y-5">
        <div
          className="grid grid-cols-2 gap-1.5 rounded-control border border-line bg-inset p-1.5 sm:grid-cols-4"
          role="tablist"
          aria-label="Player journey steps"
        >
          {JOURNEY_STEPS.map((item) => {
            const selected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(item.id)}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
                  selected
                    ? "border-mint-border bg-surface text-fg-win"
                    : "border-transparent text-fg-muted hover:text-fg"
                }`}
              >
                <span className="font-mono text-overline">{item.step}</span>
                <span>{item.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div
          className="grid gap-5 border-t border-line pt-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center"
          role="tabpanel"
          aria-live="polite"
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <DuotoneIcon name={current.icon} tone="accent" size="sm" />
              <span className="font-mono text-overline font-semibold uppercase text-fg-win">
                Step {current.step} · {current.status}
              </span>
            </div>
            <h3 className="text-heading-sm font-medium tracking-tight text-fg">
              {current.title}
            </h3>
            <p className="max-w-[58ch] text-body-sm leading-relaxed text-fg-muted">
              {current.body}
            </p>
          </div>

          <ul className="divide-y divide-line rounded-media border border-line bg-inset px-3.5">
            {current.tags.map((tag, index) => (
              <li
                key={tag}
                className="flex items-center justify-between gap-3 py-2.5 text-caption"
              >
                <span className="font-mono text-overline text-fg-muted">
                  0{index + 1}
                </span>
                <span className="flex items-center gap-1.5 font-medium text-fg">
                  <Icon name="check" size={13} className="text-fg-win" />
                  {tag}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
