import { SETTLEMENT } from "@/lib/config";
import { Card } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { Icon } from "@/icons";

const parts = [
  {
    percent: SETTLEMENT.winnerPercent,
    name: "Winner’s payout",
    tag: "Instant balance credit",
    barColor: "bg-win-fill",
    featured: true,
    body: "95% of the combined pot credits straight to your platform balance once checkmate, resignation, or timeout is verified.",
  },
  {
    percent: SETTLEMENT.platformFeePercent,
    name: "Platform infrastructure",
    tag: "Move & clock servers",
    barColor: "bg-fg-muted",
    featured: false,
    body: "3% platform fee covers server-authoritative move validation, real-time matchmaking, and cloud hosting.",
  },
  {
    percent: SETTLEMENT.referralFeePercent,
    name: "Referral community pool",
    tag: "6-tier network",
    barColor: "bg-mint-border",
    featured: false,
    body: "2% of every decided pot distributes across up to 6 affiliate tiers in passive community rewards.",
  },
] as const;

export function SettlementBreakdown() {
  return (
    <Card className="flex h-full flex-col justify-between border border-line bg-surface">
      <div className="space-y-3.5">
        <div className="feature-card-meta border-b border-line pb-2.5">
          <Badge tone="neutral" icon="scales">
            Pot Allocation
          </Badge>
          <span className="feature-card-status">Decided matches</span>
        </div>

        <div>
          <h3 className="text-heading-sm font-medium tracking-tight">
            Where every dollar goes
          </h3>
          <p className="mt-1 text-caption text-fg-muted">
            Zero hidden deductions. Every decided match follows transparent 95 / 3 / 2 pot distribution rules.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-caption text-fg-muted">
            <span>Combined pot split</span>
            <span className="font-semibold text-fg">100% accounted</span>
          </div>
          <div
            className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full border border-line bg-inset p-0.5"
            aria-hidden="true"
          >
            {parts.map((part) => (
              <span
                key={part.name}
                className={`${part.barColor} rounded-full`}
                style={{ width: `${part.percent}%` }}
              />
            ))}
          </div>
        </div>

        <ul className="allocation-list">
          {parts.map((part) => (
            <li key={part.name} data-featured={part.featured ? "" : undefined}>
              <span className="allocation-percent">{part.percent}%</span>
              <div className="allocation-copy">
                <div className="allocation-row-head">
                  <strong>{part.name}</strong>
                  <span>{part.tag}</span>
                </div>
                <p>{part.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption text-fg-muted">
        <span className="flex items-center gap-1.5 font-semibold text-fg">
          <Icon name="shield-check" size={14} className="text-fg-win" />
          Stakes locked at match start
        </span>
        <span>100% returned on draws</span>
      </div>
    </Card>
  );
}
