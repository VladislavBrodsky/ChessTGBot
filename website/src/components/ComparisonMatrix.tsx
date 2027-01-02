import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/icons";
import { SETTLEMENT } from "@/lib/config";

interface ComparisonDimension {
  icon: IconName;
  hue: "emerald" | "sapphire" | "violet";
  feature: string;
  web3chess: string;
  traditional: string;
}

const DIMENSIONS: readonly ComparisonDimension[] = [
  {
    icon: "telegram-logo",
    hue: "sapphire",
    feature: "Launch & Setup",
    web3chess: "1-tap Telegram Mini App · Zero downloads",
    traditional: "App store install & email sign-up forms",
  },
  {
    icon: "graduation-cap",
    hue: "violet",
    feature: "Tactics & Coach",
    web3chess: "100 free puzzle levels & Free Coach AI",
    traditional: "Daily puzzle caps & paid subscription tiers",
  },
  {
    icon: "trophy",
    hue: "emerald",
    feature: "Optional Skill Stakes",
    web3chess: `Equal-stake USDT matches (${SETTLEMENT.winnerPercent}% pot, 18+)`,
    traditional: "Rating ladders only — no matched stakes",
  },
  {
    icon: "scales",
    hue: "emerald",
    feature: "Drawn Matches",
    web3chess: "0% house fee · 100% stake refund",
    traditional: "Not applicable",
  },
  {
    icon: "clock",
    hue: "sapphire",
    feature: "Rules & Clocks",
    web3chess: "Authoritative server FIDE clocks (no increment)",
    traditional: "Client-side variations across platforms",
  },
  {
    icon: "wallet",
    hue: "emerald",
    feature: "Payout Verification",
    web3chess: "Bot-confirmed TON transfer + Tonviewer hash",
    traditional: "No on-chain settlement rail",
  },
];

/**
 * Clean, factual comparison replacing the duplicated ArenaBento cards on /how-it-works.
 * Stacks cleanly on phones and expands into a 3-column divided table from 768px.
 */
export function ComparisonMatrix() {
  return (
    <Card id="comparison" className="border border-line">
      <div className="hidden grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)_minmax(0,1fr)] gap-5 border-b border-line pb-3 text-overline font-mono font-semibold uppercase text-fg-muted md:grid">
        <span>Capability</span>
        <span className="inline-flex items-center gap-1.5 text-fg-win">
          <Icon name="crown-simple" size={14} className="shrink-0" />
          <span>Web3Chess in Telegram</span>
        </span>
        <span>Traditional Chess Apps</span>
      </div>

      <ul className="comparison-list divide-y divide-line">
        {DIMENSIONS.map((row) => (
          <li key={row.feature} className="comparison-row" data-hue={row.hue}>
            <div className="flex min-w-0 items-center gap-2.5">
              <Icon name={row.icon} size={16} className="shrink-0 hue-ink" />
              <strong className="text-body-sm font-semibold text-fg">{row.feature}</strong>
            </div>

            <div className="comparison-ours min-w-0 space-y-1">
              <span className="comparison-col-label block md:hidden">Web3Chess in Telegram</span>
              <p className="inline-flex items-start gap-2 text-body-sm font-semibold text-fg">
                <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
                <span>{row.web3chess}</span>
              </p>
            </div>

            <div className="min-w-0 space-y-1">
              <span className="comparison-col-label block md:hidden">Traditional Chess Apps</span>
              <p className="inline-flex items-start gap-2 text-caption text-fg-muted">
                <Icon name="x" size={14} className="mt-0.5 shrink-0 text-fg-muted" />
                <span>{row.traditional}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
