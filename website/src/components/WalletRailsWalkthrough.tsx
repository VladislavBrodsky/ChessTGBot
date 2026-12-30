import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/icons";
import { SETTLEMENT } from "@/lib/config";

interface RailCard {
  step: string;
  hue: "sapphire" | "emerald";
  icon: IconName;
  title: string;
  chip: string;
  summary: string;
  note: string;
}

const RAIL_STEPS: readonly RailCard[] = [
  {
    step: "01",
    hue: "sapphire",
    icon: "wallet",
    title: "Deposit USDT on TON",
    chip: "ref_ memo required",
    summary: "Copy your personal Wallet address and unique ref_ comment inside the Mini App before sending USDT on TON",
    note: "Buying or swapping assets into your personal wallet does not credit your game balance",
  },
  {
    step: "02",
    hue: "emerald",
    icon: "lock",
    title: "Equal Stakes Lock",
    chip: `${SETTLEMENT.winnerPercent}% winner pot`,
    summary: "Both players commit equal stakes from their platform balances at move one under authoritative server clocks",
    note: "Decided wins credit 95% of the pot — draws refund 100% with 0% house fee",
  },
  {
    step: "03",
    hue: "sapphire",
    icon: "paper-plane-tilt",
    title: "Bot-Chat Confirmation",
    chip: "1-tap confirm",
    summary: "Request a payout in Wallet, then tap Confirm in the Telegram bot chat to approve the withdrawal",
    note: "Standard requests broadcast after confirmation; larger requests undergo manual review",
  },
  {
    step: "04",
    hue: "emerald",
    icon: "shield-check",
    title: "On-Chain Tonviewer Proof",
    chip: "Verifiable hash",
    summary: "Track every completed USDT payout on Tonviewer using the immutable transaction hash returned by TON",
    note: "Platform balances remain held by Web3Chess until you withdraw to your own wallet",
  },
];

/**
 * Always-visible 4-step visual guide for the USDT-on-TON deposit and withdrawal rail.
 * Replaces burying the money flow behind a collapsed accordion on /wagers.
 */
export function WalletRailsWalkthrough() {
  return (
    <div id="wallet-rails" className="wallet-rails-grid" role="list" aria-label="Four-step USDT deposit and withdrawal flow">
      {RAIL_STEPS.map((item) => (
        <Card
          key={item.step}
          role="listitem"
          data-hue={item.hue}
          className="hue-surface hue-surface--quiet rail-step-card border border-line"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="hue-chip" aria-hidden="true">
              <Icon name={item.icon} size={17} />
            </span>
            <span className="hue-badge inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 font-mono text-overline font-semibold">
              <span className="hue-dot" aria-hidden="true" />
              <span>{item.step}</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-body font-semibold text-fg">{item.title}</h3>
            <p className="text-caption leading-relaxed text-fg-muted">{item.summary}</p>
          </div>

          <div className="mt-auto space-y-2 border-t border-line pt-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-overline font-semibold hue-ink">
              <Icon name="check-circle" size={14} className="shrink-0" />
              <span>{item.chip}</span>
            </span>
            <p className="text-caption leading-snug text-fg-muted">{item.note}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
