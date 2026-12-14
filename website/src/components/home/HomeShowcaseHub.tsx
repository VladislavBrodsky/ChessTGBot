"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { PlayButton } from "@/components/PlayButton";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { ShineBorder } from "@/components/magicui/shine-border";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

interface TempoPreset {
  id: "bullet" | "blitz3" | "blitz5" | "rapid";
  clock: string;
  label: string;
  category: string;
  paceNote: string;
}

const TEMPO_PRESETS: readonly TempoPreset[] = [
  {
    id: "bullet",
    clock: "1m",
    label: "Bullet",
    category: "1+0 Ultra-Fast",
    paceNote: "Split-second intuition · Server timestamps",
  },
  {
    id: "blitz3",
    clock: "3m",
    label: "Blitz",
    category: "3+2 Competitive",
    paceNote: "Most popular PvP queue · FIDE increment",
  },
  {
    id: "blitz5",
    clock: "5m",
    label: "Classic Blitz",
    category: "5+0 Balanced",
    paceNote: "Clean calculation window · Instant settlement",
  },
  {
    id: "rapid",
    clock: "10m",
    label: "Rapid",
    category: "10+0 Deep Play",
    paceNote: "Full endgame strategy · Zero client pauses",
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
    label: "Bot Launch",
    tag: "Zero installs",
    detail: "Tap Play inside any Telegram chat. Your profile loads inside the Mini App—no apps, forms, or seed phrases.",
  },
  {
    id: "deposit",
    step: "02",
    label: "ref_ Deposit",
    tag: "Sub-cent fee",
    detail: "Copy your personal ref_ memo from Wallet so USDT transfers auto-credit cleanly to your app balance.",
  },
  {
    id: "withdraw",
    step: "03",
    label: "1-Tap Payout",
    tag: "Bot confirmed",
    detail: "Request any payout from app balance and confirm it directly in Telegram bot chat before release.",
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

      <Card className="bento-canopy relative overflow-hidden border border-line">
        <DotPattern width={18} height={18} cr={1} className="opacity-20" />
        <ShineBorder duration={14} borderWidth={1.25} />

        {/* Single-source Tab Bar Header */}
        <div className="relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div
            className="grid w-full grid-cols-2 gap-1 rounded-control border border-line bg-inset p-1 sm:inline-grid sm:w-auto"
            role="tablist"
            aria-label="Choose platform showcase"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "arena"}
              onClick={() => setTab("arena")}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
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
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
                tab === "rails"
                  ? "border-mint-border bg-mint-tint text-fg-win"
                  : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              <Icon name="telegram-logo" size={14} className="shrink-0" />
              <span>Telegram Rails</span>
            </button>
          </div>

          <span className="showcase-live-badge">
            <i className="showcase-live-dot" aria-hidden="true" />
            {tab === "arena"
              ? `Live ELO Queue · From ${MATCH_RULES.minStakeUsdt} USDT`
              : "1-Tap Telegram · Personal ref_"}
          </span>
        </div>

        <div className="showcase-section-layout relative z-10">
          <div className="showcase-section-copy">
            {tab === "arena" ? (
              <>
                <div className="showcase-section-intro">
                  <h2 id="play-heading" className="editorial-title">
                    Challenge rivals worldwide
                  </h2>
                  <p>
                    Lock equal USDT stakes or train free. Authoritative server clocks lock every move cleanly until checkmate or 100% draw refund.
                  </p>
                </div>

                {/* Interactive Tempo Selector + Arena Queue Card */}
                <div className="space-y-3">
                  <div
                    className="showcase-tempo-grid"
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

                  <div className="showcase-arena-preview" aria-live="polite">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-overline font-semibold uppercase text-fg-win">
                          {activeTempo.category}
                        </span>
                        <p className="mt-0.5 text-caption text-fg-muted">
                          {activeTempo.paceNote}
                        </p>
                      </div>
                      <span className="rounded-pill border border-mint-border bg-mint-tint px-2.5 py-1 font-mono text-overline font-bold text-fg-win">
                        {SETTLEMENT.winnerPercent}% Pot Payout
                      </span>
                    </div>

                    <div className="showcase-mini-pillars">
                      <span className="showcase-pillar-chip">
                        <Icon name="lock" size={15} />
                        Equal Stakes Lock
                      </span>
                      <span className="showcase-pillar-chip">
                        <Icon name="shield-check" size={15} />
                        Server FIDE Moves
                      </span>
                      <span className="showcase-pillar-chip">
                        <Icon name="lightning" size={15} />
                        0% Draw Fee
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="showcase-section-intro">
                  <h2 id="play-heading" className="editorial-title">
                    Play in Telegram, track rewards in app
                  </h2>
                  <p>
                    Open Web3Chess inside Telegram with zero separate app download. Deposits route by your unique memo; payouts confirm right in chat.
                  </p>
                </div>

                {/* Interactive Telegram Rails Flow */}
                <div className="space-y-3">
                  <div
                    className="showcase-rail-grid"
                    role="group"
                    aria-label="Inspect Telegram deposit and payout rails"
                  >
                    {RAIL_STEPS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={railId === item.id}
                        onClick={() => setRailId(item.id)}
                        className="showcase-rail-node"
                      >
                        <span>{item.step}</span>
                        <strong>{item.label}</strong>
                      </button>
                    ))}
                  </div>

                  <div className="showcase-arena-preview" aria-live="polite">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-overline font-semibold uppercase text-fg-win">
                        Stage {activeRail.step} · {activeRail.tag}
                      </span>
                      <span className="font-mono text-overline font-semibold text-fg-muted">
                        @chess_matbot
                      </span>
                    </div>
                    <p className="text-caption leading-relaxed text-fg-muted">
                      {activeRail.detail}
                    </p>
                  </div>
                </div>
              </>
            )}

            <dl className="showcase-facts">
              <div>
                <dd>{MATCH_RULES.minStakeUsdt} USDT</dd>
                <dt>min stake</dt>
              </div>
              <div className="showcase-fact--featured">
                <dd>{SETTLEMENT.winnerPercent}%</dd>
                <dt>winner share</dt>
              </div>
              <div>
                <dd>Free</dd>
                <dt>Free Coach</dt>
              </div>
            </dl>

            <div className="showcase-actions flex flex-wrap items-center gap-3 pt-1">
              <PlayButton
                size="md"
                pulsating
                trackingLocation={tab === "arena" ? "facts_banner" : "infrastructure"}
                className="w-full sm:w-auto"
              />
              <ButtonLink
                href="/how-it-works"
                variant="secondary"
                size="md"
                className="w-full sm:w-auto"
              >
                <span>{tab === "arena" ? "How matchmaking works" : "See wallet & rails"}</span>
                <Icon name="arrow-right" size={15} />
              </ButtonLink>
            </div>
          </div>

          <div className="showcase-section-visual">
            {orbitVisual}
          </div>
        </div>
      </Card>
    </section>
  );
}
