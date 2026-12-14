"use client";

import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FeatureList } from "@/components/ui/FeatureList";
import { MetaLine } from "@/components/ui/MetaLine";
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
        <DotPattern width={18} height={18} cr={1} className="opacity-30" />
        <ShineBorder duration={14} borderWidth={1.25} />

        {/* Tab Bar Header */}
        <div className="relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="accent" icon={tab === "arena" ? "globe" : "cpu"}>
              {tab === "arena" ? "Global Matchmaking" : "Telegram & Wallet Rails"}
            </Badge>
            <MetaLine
              className="hidden sm:block"
              items={
                tab === "arena"
                  ? "Online opponents · optional USDT stakes"
                  : "No separate app download · 1-tap launch"
              }
            />
          </div>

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
              className={`min-h-9 whitespace-nowrap rounded-control border px-2.5 text-caption font-semibold transition-colors cursor-pointer ${
                tab === "arena" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              Matchmaking
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "rails"}
              onClick={() => setTab("rails")}
              className={`min-h-9 whitespace-nowrap rounded-control border px-2.5 text-caption font-semibold transition-colors cursor-pointer ${
                tab === "rails" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              Telegram Rails
            </button>
          </div>
        </div>

        <div className="showcase-section-layout relative z-10">
          {tab === "arena" ? (
            <>
              <div className="showcase-section-copy">
                <div className="showcase-section-intro">
                  <h2 id="play-heading" className="editorial-title">
                    Challenge rivals worldwide
                  </h2>
                  <p>
                    Choose a time control and an available stake before an optional wager match. Both stakes are held during play; the result determines a winner credit or a refund.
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
                <div className="showcase-actions">
                  <PlayButton size="md" pulsating trackingLocation="facts_banner" />
                  <ButtonLink href="/how-it-works" variant="secondary">
                    How matchmaking works
                    <Icon name="arrow-right" size={18} />
                  </ButtonLink>
                </div>
              </div>
              <div className="showcase-section-visual">{globeVisual}</div>
            </>
          ) : (
            <>
              <div className="showcase-section-copy">
                <div className="showcase-section-intro">
                  <h2 id="play-heading" className="editorial-title">
                    Play in Telegram, track rewards in app
                  </h2>
                  <p>
                    Open Web3Chess in Telegram without a separate download. Follow the wallet instructions for USDT deposits; match settlement updates your app balance, while withdrawals use a separate confirmation flow.
                  </p>
                </div>
                <FeatureList
                  variant="embedded"
                  items={[
                    {
                      icon: "lightning",
                      title: "USDT deposits",
                      status: "Follow the reference instructions",
                      body: "Send the supported asset with the unique reference shown in Wallet so the platform can identify your deposit.",
                    },
                    {
                      icon: "telegram-logo",
                      title: "Telegram access",
                      status: "No separate app download",
                      body: "Open the chess Mini App from Telegram and start with Free Coach practice.",
                    },
                    {
                      icon: "shield-check",
                      title: "Withdrawal confirmation",
                      status: "Check status in Wallet",
                      body: "Withdrawals follow a separate request and confirmation process; an in-app winner credit is not an on-chain transfer.",
                    },
                  ]}
                />
                <div className="showcase-actions">
                  <PlayButton size="md" pulsating trackingLocation="infrastructure" />
                  <ButtonLink href="/how-it-works" variant="secondary">
                    See how it works
                    <Icon name="arrow-right" size={18} />
                  </ButtonLink>
                </div>
              </div>
              <div className="showcase-section-visual">{orbitVisual}</div>
            </>
          )}
        </div>
      </Card>
    </section>
  );
}
