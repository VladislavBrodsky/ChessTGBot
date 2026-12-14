import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { MetaLine } from "@/components/ui/MetaLine";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { ShineBorder } from "@/components/magicui/shine-border";
import { WagersQuickSimulator } from "@/components/home/WagersQuickSimulator";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { FAIR_PILLARS } from "@/content/home-sections";

export function HomeWagersSection() {
  return (
    <section id="wagers" className="shell-wide home-section" aria-labelledby="wagers-heading">
      <div className="section-index">
        <span>04 / Real-stakes PvP payouts &amp; fair play</span>
        <span>{SETTLEMENT.winnerPercent}% winner pot · 18+</span>
      </div>

      <Card className="bento-canopy relative overflow-hidden border border-line">
        <DotPattern width={18} height={18} cr={1} className="opacity-20" />
        <ShineBorder duration={13} borderWidth={1.25} />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div className="min-w-0 space-y-4">
            <div className="feature-card-meta">
              <div className="flex items-center gap-2.5">
                <DuotoneIcon name="coins" tone="accent" size="sm" />
                <Badge tone="accent">
                  {SETTLEMENT.winnerPercent}% Winner Payout
                </Badge>
              </div>
              <span className="feature-card-status text-fg-win font-semibold">
                Fees shown before play
              </span>
            </div>

            <h2 id="wagers-heading" className="editorial-title">
              Play chess for money: USDT stakes and {SETTLEMENT.winnerPercent}% winner pot
            </h2>

            <p className="max-w-[44ch] section-lead text-fg-muted">
              Both players lock equal USDT from {MATCH_RULES.minStakeUsdt} USDT before play begins. No luck or pay-to-win boosts — decided winners receive {SETTLEMENT.winnerPercent}% of the combined pot directly in their app balance.
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-0.5">
              <Link
                href="/wagers"
                className="link-inline inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-win"
              >
                <span>Open payout calculator</span>
                <Icon name="arrow-right" size={15} />
              </Link>
              <Link
                href="/fair-play"
                className="link-inline inline-flex min-h-11 items-center gap-1.5 text-body-sm font-medium text-fg-muted hover:text-fg"
              >
                <Icon name="shield-check" size={15} />
                <span>Settlement rules</span>
              </Link>
            </div>

            <MetaLine
              className="text-fg-muted"
              items="18+ only · You can lose your stake · Draws refund 100%"
            />
          </div>

          <WagersQuickSimulator />
        </div>

        {/* Integrated Compact Fair-Play Assurance Bar */}
        <div className="relative z-10 mt-6 min-w-0 border-t border-line pt-5">
          <div className="fair-strip-head">
            <Badge tone="neutral" icon="shield-check">Pure Skill Only</Badge>
            <Link
              href="/fair-play"
              className="link-inline inline-flex min-h-10 shrink-0 items-center gap-1 text-caption font-semibold text-fg-win"
            >
              <span>Fair play rules</span>
              <Icon name="arrow-up-right" size={14} />
            </Link>
          </div>
          <ul className="fair-strip-grid">
            {FAIR_PILLARS.map((item) => (
              <li key={item.title} className="fair-strip-item">
                <DuotoneIcon name={item.icon} tone="accent" size="sm" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <span className="block font-mono text-overline font-semibold text-fg-win">
                    {item.metric}
                  </span>
                  <strong className="block text-body-sm font-semibold text-fg leading-snug">
                    {item.title}
                  </strong>
                  <p className="text-caption text-fg-muted leading-snug">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </section>
  );
}
