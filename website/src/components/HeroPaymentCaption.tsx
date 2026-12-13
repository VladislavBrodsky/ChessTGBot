import { DuotoneIcon } from "./ui/DuotoneIcon";
import { CurrencyBadge } from "./ui/CurrencyBadge";
import { MetaLine } from "./ui/MetaLine";

export function HeroPaymentCaption() {
  return (
    <div className="hero-payment-support">
      <span className="hero-payment-label">
        <DuotoneIcon name="lightning" tone="accent" size="sm" />
        <span>Reward balances</span>
      </span>
      <span className="hero-payment-currencies">
        <CurrencyBadge asset="gram" />
        <span>&amp;</span>
        <CurrencyBadge asset="usdt" />
        <span>in app</span>
      </span>
      <MetaLine className="hero-payment-note hidden sm:flex" items="Withdrawals are separate · No download required" />
    </div>
  );
}
