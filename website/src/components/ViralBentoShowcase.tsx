import { PlayButton } from "@/components/PlayButton";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { UsdtIcon } from "@/components/UsdtIcon";
import { SETTLEMENT } from "@/lib/config";
import { ShineBorder } from "@/components/magicui/shine-border";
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
      <div className="section-index">
        <span>01 / Web3Chess at a glance</span>
        <span>Practice · learn · choose your pace</span>
      </div>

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
          <ShineBorder
            duration={10}
            borderWidth={1.25}
            colorFrom="var(--color-volt)"
            colorTo="var(--color-win-fill)"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="viral-volt-badge">
              <UsdtIcon className="size-3.5" />
              Top Winner Share
            </span>
            <span className="font-mono text-caption font-bold whitespace-nowrap text-fg-win">
              +{SETTLEMENT.winnerNetGainPercent}% NET
            </span>
          </div>

          <div className="relative z-10 my-4 space-y-2">
            <div className="poster viral-volt-figure text-display leading-none text-fg-win">
              <NumberTicker value={SETTLEMENT.winnerPercent} suffix="%" />
            </div>
            <h3 className="text-heading-sm font-bold tracking-tight text-fg">
              Winner takes {SETTLEMENT.winnerPercent}% of every decided pot
            </h3>
            <p className="text-body-sm text-fg-muted">
              Equal stakes locked at match start. Instant credit to your app balance the moment checkmate hits.
            </p>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            <PlayButton
              size="md"
              pulsating
              label="Enter Arena"
              trackingLocation="viral_volt_cta"
              className="w-full sm:w-auto"
            />
          </div>
        </div>

        <MatchLifecycleTrace />
      </div>

      {/* Row 2: Interactive 3D Bento Islands */}
      <div className="viral-bento-pair mt-4 grid gap-4 md:grid-cols-2">
        <AffiliateNetworkCard />
        <TelegramNativeConsole />
      </div>
    </section>
  );
}
