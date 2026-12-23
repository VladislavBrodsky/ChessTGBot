import { PlayButton } from "@/components/PlayButton";
import { UsdtIcon } from "@/components/UsdtIcon";
import { SETTLEMENT } from "@/lib/config";
import { AffiliateNetworkCard } from "@/components/home/AffiliateNetworkCard";
import { TelegramNativeConsole } from "@/components/home/TelegramNativeConsole";
import { MatchLifecycleTrace } from "@/components/home/MatchLifecycleTrace";

/**
 * Flat-on-canvas modular Bento overview: eliminates outer box-in-box nesting while
 * pairing a flagship 95% pot metric, AffectUI-style match trace, and 3D interactive islands.
 */
export function ViralBentoShowcase() {
  return (
    <section
      id="viral-highlights"
      className="shell-wide home-section"
      aria-labelledby="viral-bento-heading"
    >

      {/* Editorial Header directly on canvas */}
      <div className="mb-7 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="viral-bento-heading" className="editorial-title max-w-[22ch] text-fg">
          One place to play, learn, and progress
        </h2>
        <p className="max-w-[44ch] text-body-sm text-fg-muted">
          Start with Free Coach and 100 tactics levels, or enter optional equal-stake USDT matches with server-verified moves.
        </p>
      </div>

      {/* Row 1: Flagship 95% Pot Card + AffectUI-style Match Execution Trace */}
      <div className="viral-bento-grid">
        <div className="viral-volt-card">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <span className="viral-volt-badge">
              <UsdtIcon className="size-3.5" />
              Winner share
            </span>
            <span className="font-mono text-caption font-bold tabular-nums whitespace-nowrap text-fg-win">
              +{SETTLEMENT.winnerNetGainPercent}% if you win
            </span>
          </div>

          <div className="relative z-10 my-4 space-y-2">
            <div className="poster viral-volt-figure text-display leading-none tabular-nums text-fg-win">
              {SETTLEMENT.winnerPercent}%
            </div>
            <h3 className="text-heading-sm font-bold tracking-tight text-fg">
              Share of every decided pot
            </h3>
            <p className="text-body-sm text-fg-muted">
              Equal stakes are locked at match start. A decided win credits your app balance, including your original stake. Wallet withdrawal is separate.
            </p>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            <PlayButton
              size="md"
              label="Find a match"
              startapp="arena"
              trackingLocation="viral_volt_cta"
              className="w-full sm:w-auto"
            />
          </div>
          <p className="relative z-10 mt-3 text-caption text-fg-muted">18+ only · You can lose your stake</p>
        </div>

        <MatchLifecycleTrace />
      </div>

      {/* Row 2: Interactive 3D Bento Islands */}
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
