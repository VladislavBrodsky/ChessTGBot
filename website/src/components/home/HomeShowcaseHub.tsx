"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/icons";
import { BOT_USERNAME, SETTLEMENT } from "@/lib/config";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { MagicCard } from "@/components/magicui/magic-card";

interface TempoPreset {
  id: "bullet" | "blitz3" | "blitz5" | "rapid";
  clock: string;
  timer: string;
  label: string;
  spec: string;
  note: string;
}

const TEMPO_PRESETS: readonly TempoPreset[] = [
  {
    id: "bullet",
    clock: "1m",
    timer: "01:00",
    label: "Bullet",
    spec: "1+0 · Bullet",
    note: "60 seconds flat per side — pure instinct and premove speed.",
  },
  {
    id: "blitz3",
    clock: "3m",
    timer: "03:00",
    label: "Blitz",
    spec: "3+0 · Blitz",
    note: "3 minutes flat per side — sharp tactics on an authoritative server clock.",
  },
  {
    id: "blitz5",
    clock: "5m",
    timer: "05:00",
    label: "Blitz",
    spec: "5+0 · Blitz",
    note: "5 minutes flat per side — room for middlegame plans and clean endgames.",
  },
  {
    id: "rapid",
    clock: "10m",
    timer: "10:00",
    label: "Rapid",
    spec: "10+0 · Rapid",
    note: "10 minutes flat per side — deliberate calculation for higher stakes.",
  },
];

interface RailStep {
  id: "launch" | "deposit" | "withdraw";
  step: string;
  label: string;
  tag: string;
  detail: string;
}

const RAIL_STEPS: readonly RailStep[] = [
  {
    id: "launch",
    step: "01",
    label: "Open bot",
    tag: "Zero installs",
    detail: `Open @${BOT_USERNAME} directly in Telegram — no downloads, passwords, or seed phrases needed to practise.`,
  },
  {
    id: "deposit",
    step: "02",
    label: "Deposit",
    tag: "USDT on TON",
    detail: "Send USDT on TON with your personal ref_ comment so your in-app match balance credits automatically.",
  },
  {
    id: "withdraw",
    step: "03",
    label: "Withdraw",
    tag: "Bot confirmation",
    detail: "Request a payout to your TON address and confirm standard withdrawals in one tap inside bot chat.",
  },
];

/** Open-canvas editorial header + one lean interactive format/rail explorer (no duplicated KPI wall). */
export function HomeShowcaseHub({
  orbitVisual,
}: {
  orbitVisual?: React.ReactNode;
} = {}) {
  const [tab, setTab] = useState<"arena" | "rails">("arena");
  const [tempoId, setTempoId] = useState<TempoPreset["id"]>("blitz3");
  const [railId, setRailId] = useState<RailStep["id"]>("launch");

  const activeTempo =
    TEMPO_PRESETS.find((item) => item.id === tempoId) ?? TEMPO_PRESETS[1];
  const activeRail =
    RAIL_STEPS.find((item) => item.id === railId) ?? RAIL_STEPS[0];

  return (
    <section
      id="play"
      className="shell-wide home-section"
      aria-labelledby="play-heading"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12">
        {/* Open-Canvas Editorial Intro (breaks monotonous stacked-card wall) */}
        <div className="section-head flex flex-col items-center text-center gap-3 lg:items-start lg:text-start">
          <Eyebrow icon={tab === "arena" ? "clock" : "wallet"}>
            {tab === "arena" ? "Match formats" : "Telegram wallet"}
          </Eyebrow>
          <h2 id="play-heading" className="editorial-title">
            {tab === "arena"
              ? "Challenge rivals worldwide"
              : "Play in Telegram, settle in app"}
          </h2>
          <p className="max-w-[44ch] section-lead text-fg-muted">
            {tab === "arena"
              ? `Flat server clocks with 0s increment, ${SETTLEMENT.winnerPercent}% winner pot, and full stake refunds on draws`
              : "No app store download — fund your match balance via TON USDT and confirm withdrawals in bot chat"}
          </p>
          <div className="hidden items-center gap-4 pt-2 lg:flex">
            <PlayButton
              size="md"
              trackingLocation={tab === "arena" ? "facts_banner" : "infrastructure"}
            />
            <Link
              href={tab === "arena" ? "/how-it-works" : "/wagers"}
              className="link-inline inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-win"
            >
              <span>{tab === "arena" ? "How matchmaking works" : "See wallet guide"}</span>
              <Icon name="arrow-right" size={15} />
            </Link>
          </div>
        </div>

        {/* Single Lean Interactive Format & Wallet Explorer */}
        <MagicCard
          className="border border-line bg-surface p-5 sm:p-6 space-y-5"
          data-interactive-workspace
        >
          <SegmentedControl
            label="Choose platform showcase"
            options={["arena", "rails"] as const}
            value={tab}
            onChange={setTab}
            columns={2}
            renderLabel={(option) =>
              option === "arena" ? "Matchmaking" : "Telegram wallet"
            }
          />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 font-mono text-overline uppercase text-fg-muted">
              <span>{tab === "arena" ? "Clock examples" : `@${BOT_USERNAME}`}</span>
              <span>{tab === "arena" ? "0s increment" : "TON · USDT"}</span>
            </div>

            {tab === "arena" ? (
              <div
                role="group"
                aria-label="Preview match time control"
                className="grid grid-cols-4 gap-1 rounded-control border border-line bg-inset p-1"
              >
                {TEMPO_PRESETS.map((preset) => {
                  const active = tempoId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTempoId(preset.id)}
                      className={`flex min-h-12 flex-col items-center justify-center rounded-control px-1 transition-colors cursor-pointer ${
                        active
                          ? "border border-mint-border bg-mint-tint text-fg-win"
                          : "border border-transparent text-fg-muted hover:text-fg"
                      }`}
                    >
                      <strong className="font-mono text-body-sm font-bold leading-tight tabular-nums">
                        {preset.clock}
                      </strong>
                      <span className="text-overline leading-tight">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                role="group"
                aria-label="Inspect Telegram rails"
                className="grid grid-cols-3 gap-1 rounded-control border border-line bg-inset p-1"
              >
                {RAIL_STEPS.map((item) => {
                  const active = railId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRailId(item.id)}
                      className={`flex min-h-12 flex-col items-center justify-center rounded-control px-1 transition-colors cursor-pointer ${
                        active
                          ? "border border-mint-border bg-mint-tint text-fg-win"
                          : "border border-transparent text-fg-muted hover:text-fg"
                      }`}
                    >
                      <strong className="font-mono text-overline font-bold leading-tight">
                        {item.step}
                      </strong>
                      <span className="text-caption font-medium leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div aria-live="polite" className="pt-1">
              {tab === "arena" ? (
                <BlurCrossfade contentKey={activeTempo.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <strong className="text-body font-semibold text-fg">
                      {activeTempo.spec}
                    </strong>
                    <span className="font-mono text-caption font-semibold text-fg-win tabular-nums">
                      {activeTempo.timer}
                    </span>
                  </div>
                  <p className="text-caption leading-relaxed text-fg-muted">
                    {activeTempo.note}
                  </p>
                </BlurCrossfade>
              ) : (
                <BlurCrossfade contentKey={activeRail.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <strong className="text-body font-semibold text-fg">
                      {activeRail.tag}
                    </strong>
                    <span className="font-mono text-overline text-fg-win">
                      Step {activeRail.step}
                    </span>
                  </div>
                  <p className="text-caption leading-relaxed text-fg-muted">
                    {activeRail.detail}
                  </p>
                </BlurCrossfade>
              )}
            </div>
          </div>

          {orbitVisual}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5 text-caption text-fg-muted">
            <span>18+ · You can lose your stake</span>
            <Link
              href={tab === "arena" ? "/how-it-works" : "/wagers"}
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-fg-win transition-colors hover:text-fg lg:hidden"
            >
              <span>{tab === "arena" ? "Matchmaking rules" : "Wallet guide"}</span>
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </MagicCard>
      </div>
    </section>
  );
}
