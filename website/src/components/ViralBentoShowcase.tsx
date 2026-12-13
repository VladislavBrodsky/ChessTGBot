import Link from "next/link";
import { Icon } from "@/icons";
import { PlayButton } from "@/components/PlayButton";
import { AnimatedList } from "@/components/magicui/animated-list";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { UsdtIcon } from "@/components/UsdtIcon";
import { KingIcon, KnightIcon, QueenIcon, RookIcon } from "@/components/ChessPieceIcon";
import { MATCH_RULES, SETTLEMENT, LARGEST_LOBBY_PRESET } from "@/lib/config";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SnapRail } from "@/components/ui/SnapRail";
import { ShineBorder } from "@/components/magicui/shine-border";

const LIVE_FEED_CARDS = [
  {
    key: "arena",
    tone: "coral",
    icon: "lightning" as const,
    title: "Live PvP Arena · Bullet & Blitz",
    body: `Equal USDT stakes from $${MATCH_RULES.minStakeUsdt} to $${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} presets. Winner claims ${SETTLEMENT.winnerPercent}%.`,
    pill: "Live mode",
  },
  {
    key: "box",
    tone: "volt",
    icon: "gift" as const,
    title: "Complete 3 games to unlock a Mystery Box",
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

/**
 * Homepage overview that introduces the product before the detailed free-play and
 * settlement sections. Shared cards and responsive grids keep every item visible.
 */
export function ViralBentoShowcase() {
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
              <span className="font-mono text-caption font-bold text-fg-muted">
                +{SETTLEMENT.winnerNetGainPercent}% net on stake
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
            {/* 3. Invite & Earn 6-Tier Card */}
            <Card className="viral-dark-card bento-canopy relative overflow-hidden">
              <div className="relative z-10 flex h-full flex-col justify-between gap-4">
                <div className="flex items-center justify-center py-2">
                  <div className="viral-avatar-cluster" aria-hidden="true">
                    <span className="viral-avatar-ring" data-ring="coral">
                      <KingIcon className="size-5 text-fg" />
                    </span>
                    <span className="viral-avatar-ring" data-ring="cobalt">
                      <QueenIcon className="size-5 text-fg" />
                    </span>
                    <span className="viral-avatar-ring" data-ring="volt">
                      <KnightIcon className="size-5 text-fg" />
                    </span>
                    <span className="viral-avatar-ring" data-ring="emerald">
                      <RookIcon className="size-5 text-fg" />
                    </span>
                    <span className="viral-cursor-tag">+{SETTLEMENT.referralFeePercent}% Rake</span>
                  </div>
                </div>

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

            {/* Stake options use explicit values rather than a decorative growth chart. */}
            <Card className="viral-dark-card bento-canopy">
              <div className="mb-3 flex items-center justify-between text-caption">
                <span className="font-semibold text-fg-win">Stake presets</span>
                <span className="font-mono text-fg-muted">$1 → $1,000</span>
              </div>

              <div className="viral-stake-steps" role="list" aria-label="Example stake presets from 1 to 1,000 USDT">
                {STAKE_PRESETS.map((amount) => (
                  <span
                    key={amount}
                    role="listitem"
                    data-popular={amount === 5 || amount === 25 ? "true" : undefined}
                  >
                    ${amount.toLocaleString("en-US")}
                  </span>
                ))}
              </div>

              <div className="mt-4">
                <h3 className="text-title font-semibold text-fg">
                  Climb ranks &amp; stakes
                </h3>
                <p className="mt-1 text-caption text-fg-muted">
                  Start free with Free Coach, then scale from ${MATCH_RULES.minStakeUsdt} USDT micro-duels to ${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} classics.
                </p>
              </div>
            </Card>

            {/* 5. Zero-Friction 100% Integrated Card */}
            <Card className="viral-dark-card bento-canopy">
              <div className="grid grid-cols-3 gap-2 py-1" aria-hidden="true">
                {[
                  { label: "Telegram", icon: "telegram-logo" as const, accent: true },
                  { label: "USDT", icon: "coins" as const, accent: false },
                  { label: "FIDE", icon: "scales" as const, accent: false },
                  { label: "100 Lv", icon: "graduation-cap" as const, accent: false },
                  { label: "Box", icon: "gift" as const, accent: true },
                  { label: "ELO", icon: "trophy" as const, accent: false },
                ].map((cell) => (
                  <div
                    key={cell.label}
                    className={`viral-mini-tile ${cell.accent ? "viral-mini-tile--accent" : ""}`}
                  >
                    <Icon name={cell.icon} size={17} />
                    <span>{cell.label}</span>
                  </div>
                ))}
              </div>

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
                  aria-label="Explore how Web3Chess works"
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-fg transition-colors hover:bg-inset"
                >
                  <Icon name="arrow-up-right" size={16} />
                </Link>
              </div>
            </Card>
          </SnapRail>
        </div>
      </Card>
    </section>
  );
}
