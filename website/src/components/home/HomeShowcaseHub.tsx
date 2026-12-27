"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { Icon, type IconName } from "@/icons";
import { BOT_USERNAME, MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { MagicCard } from "@/components/magicui/magic-card";
import { Dock, DockItem } from "@/components/magicui/dock";

interface TempoPreset {
  id: "bullet" | "blitz3" | "blitz5" | "rapid";
  clock: string;
  timer: string;
  label: string;
  spec: string;
  cadence: string;
  note: string;
}

const TEMPO_PRESETS: readonly TempoPreset[] = [
  {
    id: "bullet",
    clock: "1m",
    timer: "01:00",
    label: "Bullet",
    spec: "1+0 · Bullet",
    cadence: "60s sprint",
    note: "One minute per side with no time added after each move — built for pure instinct and premove speed.",
  },
  {
    id: "blitz3",
    clock: "3m",
    timer: "03:00",
    label: "Blitz",
    spec: "3+0 · Blitz",
    cadence: "Sharp blitz",
    note: "Three minutes per side with no increment — sharp tactical battles on a server-kept clock.",
  },
  {
    id: "blitz5",
    clock: "5m",
    timer: "05:00",
    label: "Blitz",
    spec: "5+0 · Blitz",
    cadence: "Balanced blitz",
    note: "Five minutes per side with no increment — room for middlegame plans and clean endgame conversion.",
  },
  {
    id: "rapid",
    clock: "10m",
    timer: "10:00",
    label: "Rapid",
    spec: "10+0 · Rapid",
    cadence: "Deep calculation",
    note: "Ten minutes per side with no increment — deliberate calculation when playing for larger pots.",
  },
];

interface RailStep {
  id: "launch" | "deposit" | "withdraw";
  step: string;
  label: string;
  tag: string;
  badge: string;
  detail: string;
  chips: readonly { icon: IconName; text: string }[];
}

const RAIL_STEPS: readonly RailStep[] = [
  {
    id: "launch",
    step: "01",
    label: "Open bot",
    tag: "Zero installs",
    badge: "Instant Mini App",
    detail: "Open Web3Chess inside Telegram with your existing profile ready — no downloads, seed phrases, or passwords required to practise.",
    chips: [
      { icon: "telegram-logo", text: "Native Mini App" },
      { icon: "cpu", text: "Free Coach ready" },
    ],
  },
  {
    id: "deposit",
    step: "02",
    label: "Deposit",
    tag: "Personal transfer reference",
    badge: "USDT on TON",
    detail: "Send USDT on TON to the Wallet deposit address with your personal ref_ comment so your in-app match balance credits automatically.",
    chips: [
      { icon: "wallet", text: "ref_ memo match" },
      { icon: "lock", text: "In-app balance" },
    ],
  },
  {
    id: "withdraw",
    step: "03",
    label: "Withdraw",
    tag: "Separate wallet payout",
    badge: "Bot confirmation",
    detail: "Request a USDT payout to your TON address and confirm standard withdrawals directly in your Telegram bot chat.",
    chips: [
      { icon: "shield-check", text: "Chat confirmation" },
      { icon: "arrow-up-right", text: "On-chain hash" },
    ],
  },
];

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

  const consoleWorkspace = (
    <div className="showcase-console-panel" data-interactive-workspace>
      {/* 1-Line Console Header */}
      <div className="showcase-console-head">
        <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-overline font-semibold uppercase text-fg-muted">
          <Icon
            name={tab === "arena" ? "clock" : "telegram-logo"}
            size={14}
            className="shrink-0 text-fg-win"
          />
          <span className="truncate">
            {tab === "arena" ? "Clock examples" : `@${BOT_USERNAME}`}
          </span>
        </span>
        <span className="affect-status-chip affect-status-chip--active shrink-0">
          {tab === "arena" ? "0s Increment" : "TON · USDT"}
        </span>
      </div>

      {/* Interactive Magic UI Dock Selector */}
      {tab === "arena" ? (
        <Dock
          role="group"
          aria-label="Preview match time control"
          magnification={1.12}
          distance={120}
          className="showcase-dock"
        >
          {TEMPO_PRESETS.map((preset) => (
            <DockItem
              key={preset.id}
              active={tempoId === preset.id}
              onClick={() => setTempoId(preset.id)}
              className="showcase-dock-item"
            >
              <strong className="showcase-dock-primary">{preset.clock}</strong>
              <span className="showcase-dock-sub">{preset.label}</span>
              <span className="magic-dock-pip" aria-hidden="true" />
            </DockItem>
          ))}
        </Dock>
      ) : (
        <Dock
          role="group"
          aria-label="Inspect Telegram rails"
          magnification={1.12}
          distance={130}
          className="showcase-dock showcase-dock--rails"
        >
          {RAIL_STEPS.map((item) => (
            <DockItem
              key={item.id}
              active={railId === item.id}
              onClick={() => setRailId(item.id)}
              className="showcase-dock-item"
            >
              <strong className="showcase-dock-primary">{item.step}</strong>
              <span className="showcase-dock-sub">{item.label}</span>
              <span className="magic-dock-pip" aria-hidden="true" />
            </DockItem>
          ))}
        </Dock>
      )}

      {/* Full-Width Structured Telemetry Stage (zero 1-word-per-line squishing) */}
      <div className="showcase-telemetry-stage" aria-live="polite">
        {tab === "arena" ? (
          <BlurCrossfade contentKey={activeTempo.id} className="space-y-3">
            <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="showcase-timer-pill">{activeTempo.timer}</span>
                <strong className="truncate text-body font-semibold text-fg">
                  {activeTempo.spec}
                </strong>
              </div>
              <span className="shrink-0 font-mono text-overline font-semibold text-fg-win">
                {activeTempo.cadence}
              </span>
            </div>
            <p className="text-caption leading-relaxed text-fg-muted">
              {activeTempo.note}
            </p>
            <div className="showcase-chip-row">
              <span className="showcase-mini-chip">
                <Icon name="lock" size={12} className="text-fg-win" />
                <span>Equal stakes</span>
              </span>
              <span className="showcase-mini-chip">
                <Icon name="shield-check" size={12} className="text-fg-win" />
                <span>Server rules</span>
              </span>
              <span className="showcase-mini-chip">
                <Icon name="scales" size={12} className="text-fg-win" />
                <span>0% draw fee</span>
              </span>
            </div>
          </BlurCrossfade>
        ) : (
          <BlurCrossfade contentKey={activeRail.id} className="space-y-3">
            <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="showcase-timer-pill">STEP {activeRail.step}</span>
                <strong className="truncate text-body font-semibold text-fg">
                  {activeRail.tag}
                </strong>
              </div>
              <span className="shrink-0 font-mono text-overline font-semibold text-fg-win">
                {activeRail.badge}
              </span>
            </div>
            <p className="text-caption leading-relaxed text-fg-muted">
              {activeRail.detail}
            </p>
            <div className="showcase-chip-row">
              {activeRail.chips.map((chip) => (
                <span key={chip.text} className="showcase-mini-chip">
                  <Icon name={chip.icon} size={13} className="text-fg-win" />
                  <span>{chip.text}</span>
                </span>
              ))}
            </div>
          </BlurCrossfade>
        )}
      </div>
    </div>
  );

  const factsBar = (
    <dl className="showcase-kpi-grid">
      <div className="showcase-kpi-tile">
        <dd>{MATCH_RULES.minStakeUsdt} USDT</dd>
        <dt>Min stake</dt>
      </div>
      <div className="showcase-kpi-tile" data-accent="true">
        <dd className="text-fg-win">{SETTLEMENT.winnerPercent}%</dd>
        <dt>Winner pot</dt>
      </div>
      <div className="showcase-kpi-tile">
        <dd>0 USDT</dd>
        <dt>Free Coach</dt>
      </div>
    </dl>
  );

  return (
    <section
      id="play"
      className="shell-wide home-section showcase-section"
      aria-labelledby="play-heading"
    >
      <MagicCard className="showcase-hub-shell border border-line bg-surface">
        <div className="showcase-section-layout items-center">
          <div className="showcase-section-copy gap-5">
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

            {tab === "arena" ? (
              <div className="showcase-section-intro gap-2.5">
                <h2 id="play-heading" className="editorial-title">
                  Challenge rivals worldwide
                </h2>
                <p>
                  Practise free with Free Coach, or match with another player at equal stakes. The server validates moves, with{" "}
                  <strong className="font-semibold text-fg">
                    {SETTLEMENT.winnerPercent}% winner balance credit
                  </strong>{" "}
                  and full refunds on draws.
                </p>
              </div>
            ) : (
              <div className="showcase-section-intro gap-2.5">
                <h2 id="play-heading" className="editorial-title">
                  Play in Telegram, settle in app
                </h2>
                <p>
                  Launch inside Telegram without an app store install. Deposits require a personal{" "}
                  <code className="font-mono text-fg">ref_</code> comment; standard withdrawals are confirmed separately in bot chat.
                </p>
              </div>
            )}

            {factsBar}

            <div className="space-y-2.5 border-t border-line pt-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <PlayButton
                  size="md"
                  trackingLocation={tab === "arena" ? "facts_banner" : "infrastructure"}
                  className="w-full sm:w-auto"
                />
                <Link
                  href={tab === "arena" ? "/how-it-works" : "/wagers"}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-pill border border-line bg-inset px-4 text-caption font-semibold text-fg-win transition-colors hover:border-mint-border hover:bg-mint-tint"
                >
                  <span>
                    {tab === "arena" ? "How matchmaking works" : "See wallet guide"}
                  </span>
                  <Icon name="arrow-right" size={14} />
                </Link>
              </div>
              <p className="text-center text-caption text-fg-muted sm:text-start">
                18+ only · You can lose your stake in player matches
              </p>
            </div>
          </div>

          <div className="showcase-section-visual grid gap-4">
            {orbitVisual ? (
              <>
                {consoleWorkspace}
                {orbitVisual}
              </>
            ) : (
              consoleWorkspace
            )}
          </div>
        </div>
      </MagicCard>
    </section>
  );
}
