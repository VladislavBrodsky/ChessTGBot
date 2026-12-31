import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { Eyebrow } from "@/components/ui/Badge";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PlayButton } from "@/components/PlayButton";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PageHero } from "@/components/PageHero";
import { WagerDemo } from "@/components/WagerDemo";
import { ChessSculpture } from "@/components/ChessSculpture";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { PageFinalCta } from "@/components/PageFinalCta";
import { Icon } from "@/icons";
import { EscrowFlowDiagram } from "@/components/EscrowFlowDiagram";
import { WalletRailsWalkthrough } from "@/components/WalletRailsWalkthrough";
import { Faq } from "@/components/Faq";
import { pageMetadata, jsonLd, breadcrumbData, faqData } from "@/lib/seo";
import { LARGEST_LOBBY_PRESET, MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { RelatedGuides } from "@/components/RelatedGuides";
import { WAGERS_FAQS } from "@/content/subpages";

const STAKE_RANGE = `${MATCH_RULES.minStakeUsdt} to ${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} USDT`;

export const metadata = pageMetadata(
  "Play Chess for Money: Real USDT Stakes",
  "Explore optional USDT chess matches with clear stakes and fees. In a decided match, the winner receives 95% of the combined pot in their app balance.",
  "/wagers",
  [
    "play chess for money",
    "play chess for money online",
    "play chess for crypto",
    "usdt chess wager",
    "real money chess online",
    "chess cash games",
    "earn crypto playing chess",
    "crypto chess stakes",
    "web3 chess betting",
  ],
);
export default function WagersPage() {
  return (
    <div>
      <Nav />
      <main
        id="main"
        className="shell-wide page-flow"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": [
                breadcrumbData([
                  { name: "Home", path: "" },
                  { name: "Play Chess for Money", path: "/wagers" },
                ]),
                faqData(WAGERS_FAQS),
              ],
            }),
          }}
        />
        <PageHero
          eyebrow="18+ Real-Money Chess"
          icon="coins"
          title="Play chess for money with USDT stakes"
          lead={`Equal stakes and clear fees — in a decided match, the winner receives ${SETTLEMENT.winnerPercent}% of the combined pot in their app balance`}
          visual={<ChessSculpture variant="wagers" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" trackingLocation="wagers_hero" />
            <ButtonLink href="/academy" variant="ghost">
              Practise free first
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <ul className="hero-proof" aria-label="Wagers and payout highlights">
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="trophy" size={14} className="hero-proof-icon" />
              <span>{SETTLEMENT.winnerPercent}% Winner Pot</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="scales" size={14} className="hero-proof-icon" />
              <span>0% Draw Fee</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="shield-check" size={14} className="hero-proof-icon" />
              <span>Equal Stakes</span>
            </li>
          </ul>
          <p className="text-caption text-fg-muted">
            You can lose your stake. Check the in-app fees and local eligibility
            before playing.
          </p>
        </PageHero>
        <section id="calculator" aria-labelledby="example-heading">
          <div className="section-head mb-6 flex flex-col items-center text-center gap-3 lg:flex-row lg:items-end lg:justify-between lg:text-start">
            <div className="flex flex-col items-center space-y-1.5 lg:items-start">
              <Eyebrow icon="coins">Interactive estimator</Eyebrow>
              <h2 id="example-heading" className="editorial-title">
                Calculate a match payout
              </h2>
              <p className="max-w-[50ch] section-lead text-fg-muted">
                Equal stakes ({STAKE_RANGE}) — 95% winner pot, 3% platform, 2% referrals, 0% on draws
              </p>
            </div>
            <div className="hidden shrink-0 items-center gap-2 text-caption text-fg-muted lg:flex">
              <Icon name="check-circle" size={16} className="text-fg-win" />
              <span>Transparent {SETTLEMENT.winnerPercent}/{SETTLEMENT.platformFeePercent + SETTLEMENT.referralFeePercent} settlement</span>
            </div>
          </div>

          <WagerDemo />
        </section>
        <section id="flow" aria-labelledby="balance-heading" className="space-y-5">
          <div className="section-head flex flex-col items-center text-center gap-3 md:flex-row md:items-end md:justify-between md:text-start">
            <div className="flex flex-col items-center space-y-1.5 md:items-start">
              <Eyebrow icon="wallet">TON deposit &amp; withdrawal rails</Eyebrow>
              <h2 id="balance-heading" className="editorial-title">
                From deposit to your own wallet
              </h2>
            </div>
            <ButtonLink href="/referrals" variant="secondary" size="sm" className="shrink-0">
              <Icon name="share-network" size={14} />
              <span>2% referral pool</span>
            </ButtonLink>
          </div>

          <WalletRailsWalkthrough />

          <details className="home-extra-details">
            <summary>Compare 5, 25, and 100 USDT win vs draw examples</summary>
            <div className="mt-4">
              <EscrowFlowDiagram className="mb-0" />
            </div>
          </details>

          <details className="home-extra-details">
            <summary>Read the detailed wallet safeguards</summary>
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {[
                {
                  icon: "wallet" as const,
                  title: "Only ref_ USDT transfers on TON credit your game balance",
                  body: "Buying or swapping into your personal wallet (STON.fi, Transak, or external bridges) delivers to your own wallet and never auto-credits Web3Chess.",
                },
                {
                  icon: "paper-plane-tilt" as const,
                  title: "1-tap Telegram bot confirmation & review guard",
                  body: "Standard withdrawals broadcast after you tap Confirm in bot chat; larger requests undergo manual security review.",
                },
                {
                  icon: "shield-check" as const,
                  title: "On-chain Tonviewer verification",
                  body: "Every completed USDT payout publishes an immutable TON transaction hash you can verify independently on Tonviewer.",
                },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3 py-3">
                  <DuotoneIcon name={item.icon} tone="accent" size="sm" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <strong className="block text-body-sm font-semibold text-fg">{item.title}</strong>
                    <p className="text-caption leading-snug text-fg-muted">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        </section>
        <section id="faq" aria-labelledby="wagers-faq-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="faq-intro space-y-4">
              <Eyebrow icon="chats-circle">Everything you need to know</Eyebrow>
              <h2 id="wagers-faq-heading" className="editorial-title">
                Common questions on real-stakes chess
              </h2>
              <p className="text-body text-fg-muted">
                How pot settlements, local eligibility rules, and Telegram-confirmed crypto withdrawals work
              </p>
            </div>
            <Card className="bento-canopy">
              <Faq items={WAGERS_FAQS} groupName="wagers-faq" />
            </Card>
          </div>
        </section>
        <RelatedGuides
          heading="Read before you stake"
          slugs={["bankroll-management-for-competitive-chess-wagers", "can-you-make-money-on-chess-com", "how-to-monetize-your-chess-rating-legally"]}
        />
        <PageFinalCta location="wagers_final" title="Do the math. Then take your seat" body="Set your limits, start free with Free Coach for warm-ups, and only enter USDT matches with stakes you control (18+)" secondaryHref="/academy" secondaryLabel="Practise free first" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
