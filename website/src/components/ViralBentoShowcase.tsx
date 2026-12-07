import Link from "next/link";
import { Icon } from "@/icons";
import { PlayButton } from "@/components/PlayButton";
import { SnapRail } from "@/components/ui/SnapRail";
import { AnimatedList } from "@/components/magicui/animated-list";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { ShineBorder } from "@/components/magicui/shine-border";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { UsdtIcon } from "@/components/UsdtIcon";
import { KingIcon, KnightIcon, QueenIcon, RookIcon } from "@/components/ChessPieceIcon";
import { MATCH_RULES, SETTLEMENT, LARGEST_LOBBY_PRESET } from "@/lib/config";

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
    title: "Free Mystery Box Unlocked!",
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

const GROWTH_BARS = [28, 44, 38, 62, 54, 78, 68, 92, 84, 100];

/**
 * CMO-grade Dark Ink Viral Bento Showcase:
 * High-contrast dark gallery with Electric Volt hero tile, vibrant coral/cobalt/volt
 * AnimatedList mode stream, player circle invites, and animated equalizer progress bars.
 */
export function ViralBentoShowcase() {
  return (
    <section
      id="viral-highlights"
      className="shell-wide home-section"
      aria-labelledby="viral-bento-heading"
    >
      <div
        data-surface="ink"
        className="viral-bento-shell relative overflow-hidden rounded-block border border-ink-border p-5 sm:p-8 lg:p-10"
      >
        {/* Ambient Emerald + Coral Aurora Mesh */}
        <div className="viral-aurora-mesh" aria-hidden="true" />
        <DotPattern width={20} height={20} cr={1} className="opacity-20" />

        {/* Header */}
        <div className="relative z-10 mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <span className="viral-pill">
              <i className="size-2 rounded-full bg-volt" aria-hidden="true" />
              Why players switch to Web3Chess
            </span>
            <h2 id="viral-bento-heading" className="poster text-heading-lg text-fg">
              Play fast. Win {SETTLEMENT.winnerPercent}% of the pot
            </h2>
          </div>
          <p className="max-w-[44ch] text-body-sm text-fg-muted">
            Built natively for Telegram. Zero downloads, instant skill matchmaking,
            and transparent USDT payouts on GRAM rails.
          </p>
        </div>

        {/* 3-Column Dark Bento Grid */}
        <div className="viral-bento-grid relative z-10">
          {/* 1. Electric Volt Hero Card (Image 2 hero inspiration) */}
          <div className="viral-volt-card">
            <div className="flex items-center justify-between gap-2">
              <span className="viral-volt-badge">
                <UsdtIcon className="size-3.5" />
                Top Winner Share
              </span>
              <span className="font-mono text-caption font-bold text-black/75">
                +{SETTLEMENT.winnerNetGainPercent}% NET
              </span>
            </div>

            <div className="my-4 space-y-2">
              <div className="poster text-display leading-none text-black">
                <NumberTicker value={SETTLEMENT.winnerPercent} suffix="%" />
              </div>
              <h3 className="text-heading-sm font-bold tracking-tight text-black">
                Winner takes {SETTLEMENT.winnerPercent}% of every decided pot
              </h3>
              <p className="text-body-sm text-black/80">
                Equal stakes locked at match start. Instant credit to your app balance the moment checkmate hits.
              </p>
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <PlayButton
                size="md"
                label="Enter Arena"
                trackingLocation="viral_volt_cta"
                className="w-full sm:w-auto"
              />
            </div>
          </div>

          {/* 2. Vibrant Live Mode Feed (Image 1 AnimatedList inspiration) */}
          <div className="viral-dark-card lg:col-span-2">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-caption font-semibold text-fg">
                What&rsquo;s live inside Telegram
              </span>
              <span className="viral-live-badge">
                <i aria-hidden="true" />
                4 Core Modes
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-body-sm font-semibold leading-tight">
                          {card.title}
                        </strong>
                        <span className="viral-feed-pill">{card.pill}</span>
                      </div>
                      <p className="mt-0.5 text-caption opacity-90">{card.body}</p>
                    </div>
                  </div>
                ))}
              </AnimatedList>
            </div>
          </div>

        </div>

        {/* Bottom 3 Bento Cards: horizontal SnapRail on mobile, 3-col grid on desktop */}
        <div className="relative z-10 mt-3.5 lg:mt-4">
          <SnapRail className="viral-bento-subgrid" label="Ecosystem highlights" breakpoint="md">
            {/* 3. Invite & Earn 6-Tier Card (Image 2 AvatarCircles + cursor tag inspiration) */}
            <div className="viral-dark-card relative overflow-hidden">
              <ShineBorder duration={10} borderWidth={1} colorFrom="var(--color-volt)" colorTo="var(--color-win-fill)" />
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
                      <KnightIcon className="size-5 text-black" />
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
            </div>

            {/* 4. Equalizer Stake & Rating Progress Card (Image 2 Growth bars inspiration) */}
            <div className="viral-dark-card">
              <div className="mb-3 flex items-center justify-between text-caption">
                <span className="font-semibold text-volt">Stake &amp; ELO Ladder</span>
                <span className="font-mono text-fg-muted">$1 → $1,000</span>
              </div>

              <div className="viral-eq-chart" aria-hidden="true">
                {GROWTH_BARS.map((height, idx) => (
                  <span
                    key={idx}
                    className="viral-eq-bar"
                    style={{ height: `${height}%`, animationDelay: `${idx * 0.12}s` }}
                  />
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
            </div>

            {/* 5. Zero-Friction 100% Integrated Card (Image 2 icon grid inspiration) */}
            <div className="viral-dark-card">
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
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-ink-border bg-white text-black transition-transform hover:scale-105"
                >
                  <Icon name="arrow-up-right" size={16} />
                </Link>
              </div>
            </div>
          </SnapRail>
        </div>
      </div>
    </section>
  );
}
