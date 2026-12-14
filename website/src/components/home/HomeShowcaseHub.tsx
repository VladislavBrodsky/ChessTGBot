"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface TempoPreset {
  id: "bullet" | "blitz3" | "blitz5" | "rapid";
  clock: string;
  label: string;
  spec: string;
  note: string;
}

const TEMPO_PRESETS: readonly TempoPreset[] = [
  {
    id: "bullet",
    clock: "1m",
    label: "Bullet",
    spec: "1+0 Ultra-Fast",
    note: "Instant intuition · Server clocks",
  },
  {
    id: "blitz3",
    clock: "3m",
    label: "Blitz",
    spec: "3+2 Popular",
    note: "Fast FIDE queue · Most active",
  },
  {
    id: "blitz5",
    clock: "5m",
    label: "Standard",
    spec: "5+0 Balanced",
    note: "Clean tactics · Equal stakes",
  },
  {
    id: "rapid",
    clock: "10m",
    label: "Rapid",
    spec: "10+0 Deep",
    note: "Full endgame · Zero pauses",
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
    label: "Open Bot",
    tag: "Zero installs",
    detail: "Launch inside Telegram with your profile ready—no passwords or downloads.",
  },
  {
    id: "deposit",
    step: "02",
    label: "ref_ Memo",
    tag: "Sub-cent fee",
    detail: "Copy your personal ref_ tag in Wallet so USDT transfers auto-credit.",
  },
  {
    id: "withdraw",
    step: "03",
    label: "1-Tap Confirm",
    tag: "Bot approved",
    detail: "Approve every wallet withdrawal directly inside Telegram bot chat.",
  },
];

export function HomeShowcaseHub({
  orbitVisual,
}: {
  orbitVisual: React.ReactNode;
}) {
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
      className="shell-wide home-section showcase-section"
      aria-labelledby="play-heading"
    >
      <div className="section-index">
        <span>02 / Global Arena &amp; Telegram Rails</span>
        <span>Server clocks · In-app balances</span>
      </div>

      <div className="showcase-section-layout items-start">
        {/* Flat-on-canvas left column: eliminates outer box-inside-box bloat */}
        <div className="showcase-section-copy gap-5">
          {/* Compact 1-row switcher + inline live beacon */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="grid w-full grid-cols-2 gap-1 rounded-pill border border-line bg-surface p-1 sm:inline-grid sm:w-auto"
              role="tablist"
              aria-label="Choose platform showcase"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "arena"}
                onClick={() => setTab("arena")}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-pill border px-3.5 text-caption font-semibold transition-colors cursor-pointer ${
                  tab === "arena"
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-transparent text-fg-muted hover:text-fg"
                }`}
              >
                <Icon name="globe" size={14} className="shrink-0" />
                <span>Matchmaking</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "rails"}
                onClick={() => setTab("rails")}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-pill border px-3.5 text-caption font-semibold transition-colors cursor-pointer ${
                  tab === "rails"
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-transparent text-fg-muted hover:text-fg"
                }`}
              >
                <Icon name="telegram-logo" size={14} className="shrink-0" />
                <span>Telegram Rails</span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-caption font-medium text-fg-muted">
              <i className="showcase-live-dot" aria-hidden="true" />
              {tab === "arena" ? "Live ELO Queue" : "@chess_matbot"}
            </span>
          </div>

          {tab === "arena" ? (
            <>
              <div className="showcase-section-intro gap-2.5">
                <h2 id="play-heading" className="editorial-title">
                  Challenge rivals worldwide
                </h2>
                <p>
                  Lock equal stakes or practise free. Every move validates on the server with instant{" "}
                  <strong className="font-semibold text-fg">{SETTLEMENT.winnerPercent}% winner payouts</strong>{" "}
                  and 100% draw refunds.
                </p>
              </div>

              {/* Single compact surface: Tempo selector + live match readout joined by hairline */}
              <div className="showcase-tempo-card" aria-live="polite">
                <div
                  className="showcase-tempo-strip"
                  role="group"
                  aria-label="Preview match time control"
                >
                  {TEMPO_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={tempoId === preset.id}
                      onClick={() => setTempoId(preset.id)}
                      className="showcase-tempo-btn"
                    >
                      <strong>{preset.clock}</strong>
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>

                <div className="showcase-tempo-readout">
                  <div className="min-w-0">
                    <span className="font-mono text-overline font-semibold uppercase text-fg-win">
                      {activeTempo.spec}
                    </span>
                    <p className="mt-0.5 text-caption text-fg-muted">
                      {activeTempo.note}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-caption font-medium text-fg">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="lock" size={13} className="text-fg-win" />
                      Equal lock
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="shield-check" size={13} className="text-fg-win" />
                      Server FIDE
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="showcase-section-intro gap-2.5">
                <h2 id="play-heading" className="editorial-title">
                  Play in Telegram, settle in app
                </h2>
                <p>
                  Launch inside Telegram with zero app store installs. Transfers route by personal{" "}
                  <code className="font-mono text-fg">ref_</code> memo and confirm directly in bot chat.
                </p>
              </div>

              <div className="showcase-tempo-card" aria-live="polite">
                <div
                  className="showcase-rail-strip"
                  role="group"
                  aria-label="Inspect Telegram rails"
                >
                  {RAIL_STEPS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={railId === item.id}
                      onClick={() => setRailId(item.id)}
                      className="showcase-tempo-btn"
                    >
                      <strong>{item.step}</strong>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>

                <div className="showcase-tempo-readout">
                  <div className="min-w-0">
                    <span className="font-mono text-overline font-semibold uppercase text-fg-win">
                      {activeRail.tag}
                    </span>
                    <p className="mt-0.5 text-caption leading-relaxed text-fg-muted">
                      {activeRail.detail}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Clean hairline metric bar (zero nested boxes) */}
          <dl className="showcase-facts showcase-facts--flat">
            <div>
              <dd>{MATCH_RULES.minStakeUsdt} USDT</dd>
              <dt>min stake</dt>
            </div>
            <div>
              <dd className="text-fg-win">{SETTLEMENT.winnerPercent}%</dd>
              <dt>winner share</dt>
            </div>
            <div>
              <dd>Free</dd>
              <dt>Free Coach</dt>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <PlayButton
              size="md"
              pulsating
              trackingLocation={tab === "arena" ? "facts_banner" : "infrastructure"}
              className="w-full sm:w-auto"
            />
            <Link
              href="/how-it-works"
              className="link-inline inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold text-fg-win"
            >
              <span>{tab === "arena" ? "How matchmaking works" : "See wallet & rails"}</span>
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </div>

        <div className="showcase-section-visual">
          {orbitVisual}
        </div>
      </div>
    </section>
  );
}
