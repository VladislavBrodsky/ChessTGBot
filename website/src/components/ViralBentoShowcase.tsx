import Link from "next/link";
import { AffiliateNetworkCard } from "@/components/home/AffiliateNetworkCard";
import { TelegramNativeConsole } from "@/components/home/TelegramNativeConsole";
import { MatchLifecycleTrace } from "@/components/home/MatchLifecycleTrace";
import { WagersQuickSimulator } from "@/components/home/WagersQuickSimulator";
import { InstantDuelInvite } from "@/components/home/InstantDuelInvite";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/icons";
import { SETTLEMENT } from "@/lib/config";

/**
 * Unified Arena Economics & Match Lifecycle chapter:
 * Consolidates the interactive Payout Estimator and 4-step Match Settlement Trace
 * into one balanced two-column surface (eliminating the duplicate 95%-pot section on Home),
 * with referrals and Telegram features cleanly tucked into a disclosure below.
 */
export function ViralBentoShowcase() {
  return (
    <section
      id="viral-highlights"
      className="shell-wide home-section"
      aria-labelledby="viral-bento-heading"
    >
      <div className="section-head mb-7 flex flex-col items-center text-center gap-3 lg:flex-row lg:items-end lg:justify-between lg:text-start">
        <div className="flex flex-col items-center space-y-2 lg:items-start">
          <Eyebrow icon="coins">Arena economics</Eyebrow>
          <h2 id="viral-bento-heading" className="editorial-title max-w-[24ch] text-fg">
            Equal stakes, {SETTLEMENT.winnerPercent}% winner pot, and transparent rules
          </h2>
        </div>
        <p className="max-w-[46ch] section-lead text-body-sm text-fg-muted">
          Practise free anytime, or model an optional equal-stake USDT match on TON — draws refund 100% with zero fee
        </p>
      </div>

      {/* Row 1: Interactive Payout Estimator + 4-Step Match Settlement Trace */}
      <div className="viral-bento-grid">
        <WagersQuickSimulator showLaunchCta />
        <MatchLifecycleTrace />
      </div>

      {/* Row 2: 1-Tap Viral Telegram Duel & 6-Tier Referral Share Studio */}
      <InstantDuelInvite />

      {/* High-visibility referral program strip linking to dedicated /referrals page */}
      <div
        data-hue="sapphire"
        className="hue-surface hue-surface--quiet mt-4 flex flex-col items-start gap-2.5 rounded-media border border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="hue-chip shrink-0" aria-hidden="true">
            <Icon name="share-network" size={16} />
          </span>
          <p className="text-body-sm text-fg">
            <strong className="font-semibold">6-tier {SETTLEMENT.referralFeePercent}% referral pool</strong>
            <span className="text-fg-muted"> · Invite friends to Telegram and share in decided match pots</span>
          </p>
        </div>
        <Link
          href="/referrals"
          className="link-inline inline-flex min-h-11 shrink-0 items-center gap-1.5 text-caption font-semibold hue-ink"
        >
          <span>Explore referral program</span>
          <Icon name="arrow-right" size={14} />
        </Link>
      </div>

      {/* Row 3: Interactive 3D Bento Islands */}
      <details className="home-extra-details mt-4">
        <summary>Explore referrals and Telegram features</summary>
        <div className="viral-bento-pair grid gap-4 md:grid-cols-2">
          <AffiliateNetworkCard />
          <TelegramNativeConsole />
        </div>
      </details>
    </section>
  );
}
