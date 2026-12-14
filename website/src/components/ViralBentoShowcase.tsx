"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/icons";
import { PlayButton } from "@/components/PlayButton";
import { AnimatedList } from "@/components/magicui/animated-list";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { UsdtIcon } from "@/components/UsdtIcon";
import { KingIcon, KnightIcon, QueenIcon, RookIcon, BishopIcon, PawnIcon } from "@/components/ChessPieceIcon";
import { MATCH_RULES, SETTLEMENT, LARGEST_LOBBY_PRESET, winnerReceives } from "@/lib/config";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SnapRail } from "@/components/ui/SnapRail";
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

const STAKE_PRESETS = [MATCH_RULES.minStakeUsdt, 5, 25, 100, LARGEST_LOBBY_PRESET];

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
    level: "L1 · Direct",
    rate: "0.80%",
    detail: "Direct friends: Earn 0.80% of every wagered pot they play",
  },
  {
    level: "L2 · Circle",
    rate: "0.45%",
    detail: "2nd-degree circle: Earn 0.45% when your friends invite rivals",
  },
  {
    level: "L3–6 · Club",
    rate: "0.75%",
    detail: "Deep network: Earn 0.75% across Telegram group & club tiers",
  },
] as const;

const fmtUsd = (amount: number) =>
  amount.toLocaleString("en-US", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

/**
 * Homepage overview that introduces the product before the detailed free-play and
 * settlement sections. Shared cards and responsive grids keep every item visible.
 */
export function ViralBentoShowcase() {
  const [selectedStake, setSelectedStake] = useState<number>(25);
  const [activeCapability, setActiveCapability] = useState<number>(0);
  const [activeRefLevel, setActiveRefLevel] = useState<0 | 1 | 2>(0);

  const winnerPot = winnerReceives(selectedStake);
  const netProfit = winnerPot - selectedStake;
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

            <div className="overflow-hidden rounded-media">
              <AnimatedList delay={2800} maxItems={3}>
                {LIVE_FEED_CARDS.map((card) => (
                  <div key={card.key} className="viral-feed-item" data-tone={card.tone}>
                    <span className="viral-feed-icon" aria-hidden="true">
                      <Icon name={card.icon} size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="viral-feed-heading">
                        <strong className="text-body-sm font-semibold leading-tight">
                          {card.title}
                        </strong>
                        <Badge tone="neutral" className="viral-feed-pill">{card.pill}</Badge>
                      </div>
                      <p className="mt-0.5 text-caption opacity-90">{card.body}</p>
                    </div>
                  </div>
                ))}
              </AnimatedList>
            </div>
          </Card>

        </div>

        {/* Supporting details stay visible on desktop and compact swipe-rail on mobile. */}
        <div className="relative z-10 mt-3.5 lg:mt-4">
          <SnapRail className="viral-bento-subgrid" label="Ways to play and progress" breakpoint="md">
            {/* 3. Invite & Earn 3-Level Chess Referral Tree Card */}
            <Card className="viral-dark-card bento-canopy relative overflow-hidden">
              <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                <div className="flex items-center justify-between text-caption">
                  <span className="font-semibold text-fg-win">3-Level Chess Tree</span>
                  <span className="font-mono font-bold text-fg-win">+{SETTLEMENT.referralFeePercent}% Rake</span>
                </div>

                <div className="ref-tree" role="group" aria-label="3-level chess referral tree">
                  {/* Level 0: Root (You) */}
                  <div className="ref-tree-root">
                    <span className="ref-tree-node ref-tree-node--root">
                      <KingIcon className="size-4 shrink-0" />
                      <span>You</span>
                    </span>
                  </div>

                  {/* Connector stem + branch */}
                  <div className="ref-tree-stem" aria-hidden="true" />
                  <div className="ref-tree-bar" aria-hidden="true" />

                  {/* Level 1: Direct Invites (0.80%) */}
                  <div className="ref-tree-row ref-tree-row--2">
                    <button
                      type="button"
                      aria-pressed={activeRefLevel === 0}
                      onClick={() => setActiveRefLevel(0)}
                      className="ref-tree-node"
                    >
                      <QueenIcon className="size-4 shrink-0" />
                      <span>L1 · 0.80%</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeRefLevel === 0}
                      onClick={() => setActiveRefLevel(0)}
                      className="ref-tree-node"
                    >
                      <KnightIcon className="size-4 shrink-0" />
                      <span>L1 · 0.80%</span>
                    </button>
                  </div>

                  {/* Connector stem + branch */}
                  <div className="ref-tree-stem" aria-hidden="true" />
                  <div className="ref-tree-bar ref-tree-bar--wide" aria-hidden="true" />

                  {/* Level 2 & 3–6: Circle (0.45%) & Network (0.75%) */}
                  <div className="ref-tree-row ref-tree-row--3">
                    <button
                      type="button"
                      aria-pressed={activeRefLevel === 1}
                      onClick={() => setActiveRefLevel(1)}
                      className="ref-tree-node"
                    >
                      <RookIcon className="size-3.5 shrink-0" />
                      <span>L2 · 0.45%</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeRefLevel === 1}
                      onClick={() => setActiveRefLevel(1)}
                      className="ref-tree-node"
                    >
                      <BishopIcon className="size-3.5 shrink-0" />
                      <span>L2 · 0.45%</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeRefLevel === 2}
                      onClick={() => setActiveRefLevel(2)}
                      className="ref-tree-node"
                    >
                      <PawnIcon className="size-3.5 shrink-0" />
                      <span>L3–6 · 0.75%</span>
                    </button>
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
                    Share one invite link in any Telegram group and collect lifetime rewards across 6 tiers.
                  </p>
                </div>
              </div>
            </Card>

            {/* Interactive Stake Preset Micro-Calculator */}
            <Card className="viral-dark-card bento-canopy">
              <div className="mb-2.5 flex items-center justify-between text-caption">
                <span className="font-semibold text-fg-win">Stake presets</span>
                <span className="font-mono text-fg-muted">$1 → $1,000</span>
              </div>

              <div className="viral-stake-steps" role="group" aria-label="Select example stake preset in USDT">
                {STAKE_PRESETS.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    aria-pressed={selectedStake === amount}
                    onClick={() => setSelectedStake(amount)}
                  >
                    ${amount.toLocaleString("en-US")}
                  </button>
                ))}
              </div>

              <div className="viral-stake-readout" aria-live="polite">
                <span className="text-caption font-mono tabular-nums text-fg-muted whitespace-nowrap">
                  ${fmtUsd(selectedStake)} stake
                </span>
                <span className="text-caption font-mono tabular-nums text-fg-win font-semibold whitespace-nowrap">
                  ${fmtUsd(winnerPot)} (+${fmtUsd(netProfit)})
                </span>
              </div>

              <div className="mt-3">
                <h3 className="text-title font-semibold text-fg">
                  Climb ranks &amp; stakes
                </h3>
                <p className="mt-1 text-caption text-fg-muted">
                  Start free with Free Coach, then scale from ${MATCH_RULES.minStakeUsdt} USDT micro-duels to ${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} classics. 18+.
                </p>
              </div>
            </Card>

            {/* 5. Zero-Friction 100% Integrated Interactive Inspector */}
            <Card className="viral-dark-card bento-canopy">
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
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-pill border border-line bg-inset px-3 text-caption font-semibold text-fg transition-colors hover:border-mint-border hover:text-fg-win"
                >
                  Explore
                  <Icon name="arrow-up-right" size={14} />
                </Link>
              </div>
            </Card>
          </SnapRail>
        </div>
      </Card>
    </section>
  );
}
