"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/icons";
import { PlayButton } from "@/components/PlayButton";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { UsdtIcon } from "@/components/UsdtIcon";
import { KingIcon, KnightIcon, RookIcon, PawnIcon } from "@/components/ChessPieceIcon";
import { MATCH_RULES, SETTLEMENT, LARGEST_LOBBY_PRESET } from "@/lib/config";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ShineBorder } from "@/components/magicui/shine-border";

const LIVE_FEED_CARDS = [
  {
    key: "arena",
    tone: "coral",
    icon: "lightning" as const,
    title: "Live PvP Arena",
    body: `Equal USDT stakes from $${MATCH_RULES.minStakeUsdt} to $${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} presets. Winner claims ${SETTLEMENT.winnerPercent}%.`,
    pill: "Bullet & Blitz",
  },
  {
    key: "box",
    tone: "volt",
    icon: "gift" as const,
    title: "Free Mystery Box",
    body: "Finish 3 Free Coach games to reveal 250 XP, 24h XP boost, or Gold Border.",
    pill: "No deposit",
  },
  {
    key: "affiliate",
    tone: "cobalt",
    icon: "users-three" as const,
    title: `${SETTLEMENT.referralFeePercent}% Lifetime 6-Tier Rake`,
    body: "Share 1 Telegram invite link and earn passive USDT rewards across 6 levels.",
    pill: "6 tiers",
  },
  {
    key: "academy",
    tone: "charcoal",
    icon: "graduation-cap" as const,
    title: "100 Tactical Academy Levels",
    body: "Train forks, pins, and endgames free against Free Coach on any device.",
    pill: "100% Free",
  },
] as const;

const CAPABILITY_TILES = [
  {
    label: "Telegram",
    icon: "telegram-logo" as const,
    detail: "Instant Mini App launch — zero app store downloads",
  },
  {
    label: "USDT",
    icon: "coins" as const,
    detail: `Equal stakes on GRAM rails — ${SETTLEMENT.winnerPercent}% winner pot`,
  },
  {
    label: "FIDE",
    icon: "scales" as const,
    detail: "Server-validated legal moves and authoritative clocks",
  },
  {
    label: "100 Lv",
    icon: "graduation-cap" as const,
    detail: "Step-by-step tactical puzzles and opening traps",
  },
  {
    label: "Box",
    icon: "gift" as const,
    detail: "Play 3 Free Coach games to unlock a Mystery Box",
  },
  {
    label: "ELO",
    icon: "trophy" as const,
    detail: "Skill-matched pairings across Bullet, Blitz & Rapid",
  },
] as const;

const REFERRAL_LEVELS = [
  {
    level: "Tier 1 · Direct",
    code: "L1",
    rate: "0.80%",
    icon: KnightIcon,
    detail: "Earn 0.80% of every wagered pot played by friends you invite directly.",
  },
  {
    level: "Tier 2 · Circle",
    code: "L2",
    rate: "0.45%",
    icon: RookIcon,
    detail: "Earn 0.45% when players invited by your friends compete in matches.",
  },
  {
    level: "Tiers 3–6 · Club",
    code: "L3–6",
    rate: "0.75%",
    icon: PawnIcon,
    detail: "Earn 0.75% combined across deeper group & club tiers up to level 6.",
  },
] as const;

/**
 * Homepage overview that introduces the product before the detailed free-play and
 * settlement sections. Clean single-container bento layout without mobile slicing.
 */
export function ViralBentoShowcase() {
  const [activeCapability, setActiveCapability] = useState<number>(0);
  const [activeRefLevel, setActiveRefLevel] = useState<0 | 1 | 2>(0);

  const activeTile = CAPABILITY_TILES[activeCapability];
  const activeReferral = REFERRAL_LEVELS[activeRefLevel];

  return (
    <section
      id="viral-highlights"
      className="shell-wide home-section"
      aria-labelledby="viral-bento-heading"
    >
      <div className="section-index">
        <span>01 / Web3Chess at a glance</span>
        <span>Practice · learn · choose your pace</span>
      </div>

      <Card className="viral-bento-shell relative overflow-hidden rounded-block p-4 sm:p-6 lg:p-8">
        <div className="viral-aurora-mesh" aria-hidden="true" />
        {/* Header */}
        <div className="relative z-10 mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <span className="viral-pill">
              <i className="size-2 rounded-full bg-win-fill" aria-hidden="true" />
              A clear path from practice to play
            </span>
            <h2 id="viral-bento-heading" className="editorial-title text-fg">
              One place to play, learn, and progress
            </h2>
          </div>
          <p className="max-w-[44ch] text-body-sm text-fg-muted">
            Start with free practice, explore the Academy, and choose an optional USDT match when you are ready.
          </p>
        </div>

        {/* Product overview grid */}
        <div className="viral-bento-grid relative z-10">
          {/* Lead fact: settlement details are expanded in the next section. */}
          <div className="viral-volt-card">
            <ShineBorder duration={10} borderWidth={1.25} colorFrom="var(--color-volt)" colorTo="var(--color-win-fill)" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="viral-volt-badge">
                <UsdtIcon className="size-3.5" />
                Top Winner Share
              </span>
              <span className="font-mono text-caption font-bold whitespace-nowrap text-fg-win">
                +{SETTLEMENT.winnerNetGainPercent}% NET
              </span>
            </div>

            <div className="relative z-10 my-4 space-y-2">
              <div className="poster viral-volt-figure text-display leading-none text-fg-win">
                <NumberTicker value={SETTLEMENT.winnerPercent} suffix="%" />
              </div>
              <h3 className="text-heading-sm font-bold tracking-tight text-fg">
                Winner takes {SETTLEMENT.winnerPercent}% of every decided pot
              </h3>
              <p className="text-body-sm text-fg-muted">
                Equal stakes locked at match start. Instant credit to your app balance the moment checkmate hits.
              </p>
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <PlayButton
                size="md"
                pulsating
                label="Enter Arena"
                trackingLocation="viral_volt_cta"
                className="w-full sm:w-auto"
              />
            </div>
          </div>

          {/* Live product modes */}
          <Card className="viral-dark-card bento-canopy lg:col-span-2">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-caption font-semibold text-fg">
                Inside Telegram
              </span>
              <span className="viral-live-badge">
                <i aria-hidden="true" />
                4 highlights
              </span>
            </div>

            <div className="divide-y divide-line">
              {LIVE_FEED_CARDS.map((card) => (
                <div key={card.key} className="viral-feed-row flex items-start gap-3 py-2.5 first:pt-0 last:pb-0" data-tone={card.tone}>
                  <span className="viral-feed-icon" aria-hidden="true">
                    <Icon name={card.icon} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="viral-feed-heading">
                      <strong className="text-body-sm font-semibold leading-tight text-fg">
                        {card.title}
                      </strong>
                      <Badge tone="neutral" className="viral-feed-pill">{card.pill}</Badge>
                    </div>
                    <p className="mt-0.5 text-caption text-fg-muted">{card.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* Supporting bento modules stack cleanly on mobile (zero sliced side-peek) & span 2 cols on tablet+ */}
        <div className="relative z-10 mt-3.5 lg:mt-4">
          <div className="viral-bento-pair grid gap-3.5 md:grid-cols-2">
            {/* 1. Interactive 3-Step Referral Tree */}
            <Card className="viral-dark-card bento-canopy relative overflow-hidden">
              <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                <div className="flex items-center justify-between text-caption">
                  <span className="font-semibold text-fg-win">6-Tier Affiliate Tree</span>
                  <span className="font-mono font-bold text-fg-win">+{SETTLEMENT.referralFeePercent}% Rake</span>
                </div>

                <div className="ref-tree" role="group" aria-label="6-tier chess referral payout breakdown">
                  <div className="ref-tree-root">
                    <span className="ref-tree-node ref-tree-node--root">
                      <KingIcon className="size-4 shrink-0" />
                      <span>Your Invite Link</span>
                    </span>
                  </div>
                  <div className="ref-tree-stem" aria-hidden="true" />
                  <div className="ref-tree-bar ref-tree-bar--wide" aria-hidden="true" />
                  <div className="ref-tree-row ref-tree-row--3">
                    {REFERRAL_LEVELS.map((tier, idx) => {
                      const TierIcon = tier.icon;
                      return (
                        <button
                          key={tier.code}
                          type="button"
                          aria-pressed={activeRefLevel === idx}
                          onClick={() => setActiveRefLevel(idx as 0 | 1 | 2)}
                          className="ref-tree-node ref-tree-node--tier min-h-11"
                        >
                          <span className="inline-flex items-center gap-1">
                            <TierIcon className="size-3.5 shrink-0" />
                            <span>{tier.code}</span>
                          </span>
                          <span className="text-fg-win">{tier.rate}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="viral-tile-readout mt-0!" aria-live="polite">
                  <strong className="text-fg-win">{activeReferral.level}:</strong> {activeReferral.detail}
                </p>

                <div>
                  <h3 className="text-title font-semibold text-fg">
                    Invite friends, earn {SETTLEMENT.referralFeePercent}%
                  </h3>
                  <p className="mt-1 text-caption text-fg-muted">
                    Share one invite link in Telegram and earn lifetime rewards across 6 referral tiers.
                  </p>
                </div>
              </div>
            </Card>

            {/* 2. Platform Architecture Inspector */}
            <Card className="viral-dark-card bento-canopy">
              <div className="mb-2.5 flex items-center justify-between text-caption">
                <span className="font-semibold text-fg-win">Core Capabilities</span>
                <span className="font-mono text-fg-muted">Instant Mini App</span>
              </div>

              <div className="grid grid-cols-3 gap-2 py-1" role="group" aria-label="Platform capabilities">
                {CAPABILITY_TILES.map((cell, idx) => (
                  <button
                    key={cell.label}
                    type="button"
                    aria-pressed={activeCapability === idx}
                    onClick={() => setActiveCapability(idx)}
                    className="viral-mini-tile"
                  >
                    <Icon name={cell.icon} size={17} />
                    <span>{cell.label}</span>
                  </button>
                ))}
              </div>

              <p className="viral-tile-readout" aria-live="polite">
                <strong className="text-fg-win">{activeTile.label}:</strong> {activeTile.detail}
              </p>

              <div className="mt-auto pt-3 flex items-end justify-between gap-2">
                <div>
                  <h3 className="text-title font-semibold text-fg">
                    100% Telegram-native
                  </h3>
                  <p className="mt-1 text-caption text-fg-muted">
                    Zero app store downloads or seed phrases.
                  </p>
                </div>
                <Link
                  href="/how-it-works"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-pill border border-line bg-inset px-3.5 text-caption font-semibold text-fg transition-colors hover:border-mint-border hover:text-fg-win"
                >
                  Explore
                  <Icon name="arrow-up-right" size={14} />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </Card>
    </section>
  );
}
