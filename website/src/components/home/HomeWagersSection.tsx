import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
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

      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        {/* Clean flat-on-canvas narrative + hairline Fair-Play guarantees (zero nested outer cards) */}
        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="accent" icon="coins">
              {SETTLEMENT.winnerPercent}% Winner Payout
            </Badge>
            <span className="font-mono text-caption font-semibold text-fg-win">
              Pure skill · No boosters
            </span>
          </div>

          <h2 id="wagers-heading" className="editorial-title">
            Play chess for money: USDT stakes and {SETTLEMENT.winnerPercent}% winner pot
          </h2>

          <p className="max-w-[44ch] section-lead text-fg-muted">
            Both players lock equal USDT from {MATCH_RULES.minStakeUsdt} USDT before move one. Decided winners receive {SETTLEMENT.winnerPercent}% directly in app balance; draws refund 100%.
          </p>

          <ul className="divide-y divide-line border-y border-line">
            {FAIR_PILLARS.map((item) => (
              <li key={item.title} className="flex items-start gap-3 py-3">
                <DuotoneIcon name={item.icon} tone="accent" size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong className="text-body-sm font-semibold text-fg">{item.title}</strong>
                    <span className="font-mono text-overline font-semibold text-fg-win">
                      {item.metric}
                    </span>
                  </div>
                  <p className="mt-0.5 text-caption text-fg-muted">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink href="/wagers" variant="secondary" size="sm">
                <span>Payout calculator</span>
                <Icon name="arrow-right" size={14} />
              </ButtonLink>
              <Link
                href="/fair-play"
                className="inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold text-fg-win transition-colors hover:text-fg"
              >
                <Icon name="shield-check" size={15} />
                <span>Fair play rules</span>
                <Icon name="arrow-up-right" size={14} />
              </Link>
            </div>
            <p className="text-caption text-fg-muted">
              18+ only · Wager matches involve real crypto; you can lose your stake.
            </p>
          </div>
        </div>

        {/* Single Signature Elevated Simulator Card */}
        <WagersQuickSimulator />
      </div>
    </section>
  );
}
