"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";
import { BOT_USERNAME, MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { useGlideIndicator } from "@/components/ui/useGlideIndicator";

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
    spec: "1+0 · Bullet",
    note: "One minute per side, with no time added after each move.",
  },
  {
    id: "blitz3",
    clock: "3m",
    label: "Blitz",
    spec: "3+0 · Blitz",
    note: "Three minutes per side, with no increment.",
  },
  {
    id: "blitz5",
    clock: "5m",
    label: "Blitz",
    spec: "5+0 · Blitz",
    note: "Five minutes per side, with no increment.",
  },
  {
    id: "rapid",
    clock: "10m",
    label: "Rapid",
    spec: "10+0 · Rapid",
    note: "Ten minutes per side, with no increment.",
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
    detail: "Launch inside Telegram with your profile ready—no passwords or downloads.",
  },
  {
    id: "deposit",
    step: "02",
    label: "Deposit",
    tag: "Personal transfer reference",
    detail: "Send USDT on TON to the deposit address shown in Wallet with your personal ref_ comment for balance credit.",
  },
  {
    id: "withdraw",
    step: "03",
    label: "Withdraw",
    tag: "Separate wallet payout",
    detail: "Confirm standard withdrawals in your Telegram bot chat. Larger requests require manual review.",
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
  const tempoStripRef = useRef<HTMLDivElement>(null);
  const railStripRef = useRef<HTMLDivElement>(null);

  useGlideIndicator(tempoStripRef, tab === "arena" ? tempoId : null);
  useGlideIndicator(railStripRef, tab === "rails" ? railId : null);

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

      <div className="showcase-section-layout items-start">
        {/* Flat-on-canvas left column: eliminates outer box-inside-box bloat */}
        <div className="showcase-section-copy gap-5">
          <div className="grid gap-2.5">
            <SegmentedControl
              label="Choose platform showcase"
              options={["arena", "rails"] as const}
              value={tab}
              onChange={setTab}
              columns={2}
              renderLabel={(option) => option === "arena" ? "Matchmaking" : "Telegram wallet"}
            />
            <p className="text-caption text-fg-muted">{tab === "arena" ? "Clock examples" : `@${BOT_USERNAME}`}</p>
          </div>

          {tab === "arena" ? (
            <>
              <div className="showcase-section-intro gap-2.5">
                <h2 id="play-heading" className="editorial-title">
                  Challenge rivals worldwide
                </h2>
                <p>
                  Practise free with Free Coach, or match with another player at equal stakes. The server validates moves, with{" "}
                  <strong className="font-semibold text-fg">{SETTLEMENT.winnerPercent}% winner balance credit</strong>{" "}
                  and full refunds on draws.
                </p>
              </div>

              {/* Single compact surface: Tempo selector + live match readout joined by hairline */}
              <div className="showcase-tempo-card" data-interactive-workspace>
                <div
                  ref={tempoStripRef}
                  className="showcase-tempo-strip glide-container"
                  role="group"
                  aria-label="Preview match time control"
                >
                  <span aria-hidden="true" className="glide-pill glide-pill--strip" />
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

                <div className="showcase-tempo-readout" aria-live="polite">
                  <BlurCrossfade contentKey={activeTempo.id} className="min-w-0 flex-1">
                    <span className="text-caption font-semibold text-fg-win">
                      {activeTempo.spec}
                    </span>
                    <p className="mt-0.5 text-caption text-fg-muted">
                      {activeTempo.note}
                    </p>
                  </BlurCrossfade>
                  <div className="flex flex-wrap items-center gap-3 text-caption font-medium text-fg">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="lock" size={13} className="text-fg-win" />
                      Equal stakes
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="shield-check" size={13} className="text-fg-win" />
                      Server validation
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
                  Launch inside Telegram without an app store install. Deposits require a personal{" "}
                  <code className="font-mono text-fg">ref_</code> comment; standard withdrawals are confirmed separately in bot chat.
                </p>
              </div>

              <div className="showcase-tempo-card" data-interactive-workspace>
                <div
                  ref={railStripRef}
                  className="showcase-rail-strip glide-container"
                  role="group"
                  aria-label="Inspect Telegram rails"
                >
                  <span aria-hidden="true" className="glide-pill glide-pill--strip" />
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

                <div className="showcase-tempo-readout" aria-live="polite">
                  <BlurCrossfade contentKey={activeRail.id} className="min-w-0 flex-1">
                    <span className="text-caption font-semibold text-fg-win">
                      {activeRail.tag}
                    </span>
                    <p className="mt-0.5 text-caption leading-relaxed text-fg-muted">
                      {activeRail.detail}
                    </p>
                  </BlurCrossfade>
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

          <p className="text-caption text-fg-muted">18+ only · You can lose your stake in player matches</p>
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
              <span>{tab === "arena" ? "How matchmaking works" : "See wallet guide"}</span>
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
