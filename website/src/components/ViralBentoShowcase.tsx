import { Icon } from "@/icons";
import { PlayButton } from "@/components/PlayButton";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { UsdtIcon } from "@/components/UsdtIcon";
import { MATCH_RULES, SETTLEMENT, LARGEST_LOBBY_PRESET } from "@/lib/config";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ShineBorder } from "@/components/magicui/shine-border";
import { AffiliateNetworkCard } from "@/components/home/AffiliateNetworkCard";
import { TelegramNativeConsole } from "@/components/home/TelegramNativeConsole";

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

/**
 * Homepage overview that introduces the product before the detailed free-play and
 * settlement sections. Shared cards and modular client islands keep every item responsive.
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

        {/* Interactive modular 3D Bento Islands */}
        <div className="relative z-10 mt-3.5 lg:mt-4">
          <div className="viral-bento-pair grid gap-3.5 md:grid-cols-2">
            <AffiliateNetworkCard />
            <TelegramNativeConsole />
          </div>
        </div>
      </Card>
    </section>
  );
}
