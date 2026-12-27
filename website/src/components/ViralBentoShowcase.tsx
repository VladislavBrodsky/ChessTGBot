import { Suspense } from "react";
import dynamic from "next/dynamic";
import { AffiliateNetworkCard } from "@/components/home/AffiliateNetworkCard";
import { TelegramNativeConsole } from "@/components/home/TelegramNativeConsole";
import { MatchLifecycleTrace } from "@/components/home/MatchLifecycleTrace";
import { WagersQuickSimulator } from "@/components/home/WagersQuickSimulator";
import { SETTLEMENT } from "@/lib/config";

const InstantDuelInvite = dynamic(() =>
  import("@/components/home/InstantDuelInvite").then((m) => m.InstantDuelInvite),
);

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
      <div className="mb-7 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="viral-bento-heading" className="editorial-title max-w-[24ch] text-fg">
          Equal stakes, {SETTLEMENT.winnerPercent}% winner pot, and transparent rules
        </h2>
        <p className="max-w-[46ch] text-body-sm text-fg-muted">
          Practise free anytime, or model an optional equal-stake USDT match on TON before you play. Draws refund 100% with zero fee.
        </p>
      </div>

      {/* Row 1: Interactive Payout Estimator + 4-Step Match Settlement Trace */}
      <div className="viral-bento-grid">
        <WagersQuickSimulator showLaunchCta />
        <MatchLifecycleTrace />
      </div>

      {/* Row 2: 1-Tap Viral Telegram Duel & 6-Tier Referral Share Studio */}
      <Suspense fallback={null}>
        <InstantDuelInvite />
      </Suspense>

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
