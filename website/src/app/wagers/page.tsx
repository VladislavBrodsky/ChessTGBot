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
import { SettlementBreakdown } from "@/components/SettlementBreakdown";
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
          eyebrow="Real-Money Chess · 18+"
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
              <span>18+ Equal Stakes</span>
            </li>
          </ul>
          <p className="text-caption text-fg-muted">
            You can lose your stake. Check the in-app fees and local eligibility
            before playing.
          </p>
        </PageHero>
        <section id="calculator" aria-labelledby="example-heading">
          <div className="section-head flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-8">
            <div className="space-y-2">
              <Eyebrow icon="coins">Interactive estimator</Eyebrow>
              <h2 id="example-heading" className="editorial-title">
                Calculate a match payout
              </h2>
              <p className="max-w-[56ch] section-lead text-fg-muted">
                Model equal stakes from {STAKE_RANGE} or a custom amount — fees round down to whole cents with about {SETTLEMENT.winnerPercent}% credited to the winner
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-caption text-fg-muted">
              <Icon name="check-circle" size={16} className="text-fg-win" />
              <span>Transparent {SETTLEMENT.winnerPercent}/{SETTLEMENT.platformFeePercent + SETTLEMENT.referralFeePercent} settlement</span>
            </div>
          </div>

          <WagerDemo />
        </section>
        <section id="flow" aria-labelledby="balance-heading" className="space-y-6">
          <div className="section-head flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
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
          <SettlementBreakdown />

          <details className="home-extra-details">
            <summary>Compare 5, 25, and 100 USDT win vs draw examples</summary>
            <div className="mt-4">
              <EscrowFlowDiagram className="mb-0" />
            </div>
          </details>

          <details className="home-extra-details">
            <summary>Read the detailed wallet safeguards</summary>
            <ol className="mt-3 divide-y divide-line border-t border-line">
              {[
                {
                  step: "01",
                  icon: "wallet" as const,
                  title: "Deposit USDT on TON",
                  chip: "ref_ comment required",
                  body: "Use the deposit instructions in the Wallet tab, including your unique reference comment. Verify network, token, address, and displayed fee before sending; your app balance credits once confirmed on-chain.",
                },
                {
                  step: "02",
                  icon: "lightning" as const,
                  title: "Locked stakes & settlement",
                  chip: `${SETTLEMENT.winnerPercent}% pot credit`,
                  body: `Both players’ equal stakes lock from their platform balances at move one. After checkmate, resignation, or timeout, ${SETTLEMENT.winnerPercent}% of the combined pot credits to the winner’s platform balance.`,
                },
                {
                  step: "03",
                  icon: "paper-plane-tilt" as const,
                  title: "Request & confirm withdrawal",
                  chip: "1-tap HMAC confirm",
                  body: "Choose withdrawal details in the app, then tap Confirm in the Telegram bot chat. Standard requests broadcast right after confirmation; larger requests wait for manual review.",
                },
                {
                  step: "04",
                  icon: "shield-check" as const,
                  title: "Track the completed transfer",
                  chip: "Tonviewer receipt",
                  body: "Once broadcast, verify the transfer on Tonviewer using the immutable blockchain hash. Platform balances remain held by Web3Chess until you withdraw.",
                },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-3 py-4">
                  <DuotoneIcon name={item.icon} tone={item.step === "01" || item.step === "04" ? "accent" : "neutral"} size="sm" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-body-sm font-semibold text-fg">
                        <span className="me-1.5 font-mono text-overline tabular-nums text-fg-muted">{item.step}</span>
                        {item.title}
                      </strong>
                      <span className="rounded-pill border border-line bg-inset px-2.5 py-0.5 font-mono text-overline font-semibold text-fg-win">
                        {item.chip}
                      </span>
                    </div>
                    <p className="text-caption leading-relaxed text-fg-muted">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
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
