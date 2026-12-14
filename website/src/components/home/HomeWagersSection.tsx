import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { MetaLine } from "@/components/ui/MetaLine";
import { AnimatedList } from "@/components/magicui/animated-list";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { ShineBorder } from "@/components/magicui/shine-border";
import { UsdtIcon } from "@/components/UsdtIcon";
import { Icon } from "@/icons";
import { SETTLEMENT, winnerReceives } from "@/lib/config";
import { FAIR_PILLARS, STAKE_LADDER } from "@/content/home-sections";

const usd = (value: number) => `$${value.toFixed(2)}`;

export function HomeWagersSection() {
  return (
    <section id="wagers" className="shell-wide home-section" aria-labelledby="wagers-heading">
      <div className="section-index">
        <span>04 / Real-stakes PvP payouts &amp; fair play</span>
        <span>{SETTLEMENT.winnerPercent}% winner pot · 18+</span>
      </div>

      <Card className="bento-canopy relative overflow-hidden border border-line">
        <DotPattern width={18} height={18} cr={1} className="opacity-35" />
        <ShineBorder duration={13} borderWidth={1.25} />
        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start relative z-10">
          <div className="space-y-4 sm:space-y-5">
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
              Both players stake equal USDT. No luck or pay-to-win cards — only tactical chess. After a decided result, the winner receives {SETTLEMENT.winnerPercent}% of the combined pot in their app balance.
            </p>

            <div className="rounded-media border border-line bg-inset p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
                <span className="font-semibold text-fg">Combined pot breakdown</span>
                <span className="font-mono font-semibold text-fg-win">0% draw fee (full refund)</span>
              </div>
              <div className="pot-mini-bar" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-fg-muted">
                <span className="font-semibold text-fg-win">{SETTLEMENT.winnerPercent}% Winner</span>
                <span>{SETTLEMENT.platformFeePercent}% Platform</span>
                <span>{SETTLEMENT.referralFeePercent}% 6-Tier Referral</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <ButtonLink href="/wagers" variant="secondary" className="w-full sm:w-auto">
                Calculate your match winnings
                <Icon name="arrow-right" size={18} />
              </ButtonLink>
              <ButtonLink href="/fair-play" variant="secondary" className="w-full sm:w-auto">
                Settlement rules
                <Icon name="shield-check" size={16} />
              </ButtonLink>
            </div>

            <p className="text-caption text-fg-muted">
              Wager matches involve real crypto. You can lose your stake. Play within your limits. 18+.
            </p>
          </div>

          {/* Stake ladder: amounts derive from SETTLEMENT */}
          <div className="grid gap-3 rounded-media border border-line bg-inset p-3.5 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5 text-caption">
              <strong className="font-semibold text-fg">Popular Stakes &amp; Payouts</strong>
              <span className="font-mono text-fg-muted">{SETTLEMENT.platformFeePercent}% + {SETTLEMENT.referralFeePercent}% split</span>
            </div>
            <div className="home-payout-stream relative w-full">
              <AnimatedList delay={2600} maxItems={4}>
                {STAKE_LADDER.map((item) => {
                  const win = winnerReceives(item.stake);
                  return (
                    <div key={item.tier} className="stake-row">
                      <span className="stake-row-mark"><UsdtIcon /></span>
                      <div className="stake-row-main">
                        <div className="stake-row-title">
                          <strong>${item.stake} USDT</strong>
                          <span className="truncate">{item.tier}</span>
                        </div>
                        <MetaLine items={[item.pace, item.tag]} />
                      </div>
                      <div className="stake-row-value">
                        <strong>{usd(win)}</strong>
                        <span>+{usd(win - item.stake)} net</span>
                      </div>
                    </div>
                  );
                })}
              </AnimatedList>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-caption text-fg-muted">
              <MetaLine items={["Fee split: " + SETTLEMENT.platformFeePercent + "% platform", SETTLEMENT.referralFeePercent + "% affiliate"]} />
              <Link href="/wagers" className="link-inline inline-flex min-h-11 items-center gap-1.5 font-semibold text-fg">
                Full math breakdown
                <Icon name="arrow-right" size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* Integrated Compact Fair Play Assurance Bar */}
        <div className="relative z-10 mt-6 border-t border-line pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge tone="neutral" icon="shield-check">Pure Skill · Zero Pay-to-Win</Badge>
              <span className="text-caption text-fg-muted hidden sm:inline">You can’t buy a better bishop</span>
            </div>
            <ButtonLink href="/fair-play" variant="ghost" size="sm">
              Read our fair play approach
              <Icon name="arrow-up-right" size={15} />
            </ButtonLink>
          </div>
          <ul className="grid gap-3 md:grid-cols-3">
            {FAIR_PILLARS.map((item) => (
              <li
                key={item.title}
                className="flex flex-col gap-1.5 rounded-media border border-line bg-inset p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <DuotoneIcon name={item.icon} tone="accent" size="sm" />
                  <span className="text-body-sm font-semibold text-fg">{item.title}</span>
                </div>
                <p className="text-caption text-fg-muted">{item.body}</p>
                <span className="mt-auto pt-1 font-mono text-overline font-semibold text-fg-win">
                  {item.metric}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </section>
  );
}
