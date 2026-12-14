"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { FeatureList } from "@/components/ui/FeatureList";
import { PlayButton } from "@/components/PlayButton";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { ShineBorder } from "@/components/magicui/shine-border";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";

export function HomeShowcaseHub({
  globeVisual,
  orbitVisual,
}: {
  globeVisual: ReactNode;
  orbitVisual: ReactNode;
}) {
  const [tab, setTab] = useState<"arena" | "rails">("arena");

  return (
    <section id="play" className="shell-wide home-section showcase-section" aria-labelledby="play-heading">
      <div className="section-index">
        <span>02 / Global Arena &amp; Telegram Rails</span>
        <span>Server clocks · In-app balances</span>
      </div>

      <Card className="bento-canopy relative overflow-hidden border border-line">
        <DotPattern width={18} height={18} cr={1} className="opacity-25" />
        <ShineBorder duration={14} borderWidth={1.25} />

        {/* Single-source Tab Bar Header */}
        <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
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
                tab === "arena" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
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
                tab === "rails" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              <Icon name="telegram-logo" size={14} className="shrink-0" />
              <span>Telegram Rails</span>
            </button>
          </div>

          <span className="hidden text-caption font-medium text-fg-muted sm:inline">
            {tab === "arena"
              ? "Online opponents · Optional USDT stakes"
              : "1-tap Telegram launch · Unique deposit reference"}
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
                    Choose a time control and equal USDT stake before entering a match. Both stakes lock cleanly during play until a result or full refund.
                  </p>
                </div>
                <FeatureList
                  variant="embedded"
                  items={[
                    {
                      icon: "lock",
                      title: "Equal stakes",
                      body: "Both players commit the same USDT amount before a wager match begins.",
                    },
                    {
                      icon: "shield-check",
                      title: "Server-validated moves",
                      body: "The game server validates moves and records the match result.",
                    },
                    {
                      icon: "lightning",
                      title: "Clear settlement",
                      body: `A decided match credits the winner’s in-app balance with ${SETTLEMENT.winnerPercent}% of the combined pot.`,
                    },
                  ]}
                />
              </>
            ) : (
              <>
                <div className="showcase-section-intro">
                  <h2 id="play-heading" className="editorial-title">
                    Play in Telegram, track rewards in app
                  </h2>
                  <p>
                    Open Web3Chess in Telegram without a separate download. Wallet deposits use your unique reference; withdrawals follow a bot-confirmed flow.
                  </p>
                </div>
                <FeatureList
                  variant="embedded"
                  items={[
                    {
                      icon: "lightning",
                      title: "USDT deposits",
                      status: "Unique reference",
                      body: "Copy your personal ref_ memo from Wallet so transfers credit your app balance automatically.",
                    },
                    {
                      icon: "telegram-logo",
                      title: "Telegram access",
                      status: "Zero downloads",
                      body: "Open the Mini App straight inside Telegram and start with Free Coach practice.",
                    },
                    {
                      icon: "shield-check",
                      title: "Bot-confirmed payouts",
                      status: "Owner sign-off",
                      body: "Withdrawals follow a confirmation step in bot chat; in-app balance credits stay separated.",
                    },
                  ]}
                />
              </>
            )}

            <dl className="showcase-facts">
              <div>
                <dd>{MATCH_RULES.minStakeUsdt} USDT</dd>
                <dt>min stake</dt>
              </div>
              <div>
                <dd>{SETTLEMENT.winnerPercent}%</dd>
                <dt>winner share</dt>
              </div>
              <div>
                <dd>Free</dd>
                <dt>Free Coach</dt>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                <span>{tab === "arena" ? "How matchmaking works" : "See how it works"}</span>
                <Icon name="arrow-right" size={14} />
              </Link>
            </div>
          </div>

          {/* Keep both visual panels mounted to prevent WebGL teardown on tab switch */}
          <div className="showcase-section-visual">
            <div className={tab === "arena" ? "block w-full" : "hidden"}>{globeVisual}</div>
            <div className={tab === "rails" ? "block w-full" : "hidden"}>{orbitVisual}</div>
          </div>
        </div>
      </Card>
    </section>
  );
}
