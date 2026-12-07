import { Eyebrow } from "@/components/ui/Badge";
import { DetailCard, DetailGrid } from "@/components/ui/DetailCard";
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
import { Icon } from "@/icons";
import { SettlementBreakdown } from "@/components/SettlementBreakdown";
import { EscrowFlowDiagram } from "@/components/EscrowFlowDiagram";
import { Faq } from "@/components/Faq";
import { pageMetadata, jsonLd, breadcrumbData, faqData } from "@/lib/seo";
import { LARGEST_LOBBY_PRESET, MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { RelatedGuides } from "@/components/RelatedGuides";
import { DotPattern } from "@/components/magicui/dot-pattern";

const STAKE_RANGE = `${MATCH_RULES.minStakeUsdt} to ${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} USDT`;

const WAGERS_FAQS = [
  {
    question: "Is playing chess for real money legal?",
    answer:
      "Rules for real-money chess vary by location. Check the platform's eligibility terms and the requirements that apply where you live before joining a USDT match.",
  },
  {
    question: "How do USDT match stakes and 95% pot payouts work?",
    answer:
      `Both players commit equal USDT stakes from their app balances before play. The lobby offers presets from ${STAKE_RANGE} or a custom amount, and a friend challenge takes any stake from ${MATCH_RULES.minStakeUsdt} USDT, up to your balance. In decided matches, 95% of the combined pot is credited to the winner's app balance (+90% net gain on the winner's stake).`,
  },
  {
    question: "What happens if a match ends in a draw or stalemate?",
    answer:
      "In decided draws (by stalemate, threefold repetition, 50-move rule, or mutual agreement), both players receive 100% of their staked capital returned to their balance. There is zero house fee deduction on drawn matches.",
  },
  {
    question: "How fast are crypto withdrawals on GRAM rails?",
    answer:
      "Withdrawal timing depends on processing and network confirmation. Follow the status in Wallet; eligible requests may require a confirmation step in the Telegram bot before payout.",
  },
  {
    question: "Can I practice for free before wagering real stakes?",
    answer:
      "Yes. The Web3Chess Academy offers 100 tactical puzzle levels and unlimited practice matches against Free Coach, a computer opponent with three levels (Easy, Medium, and Hard), completely free with zero deposit requirement.",
  },
] as const;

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
          title={
            <>
              Play chess for money
              <br />
              with USDT stakes
            </>
          }
          lead="Equal stakes and clear fees. In a decided match, the winner receives 95% of the combined pot in their app balance. Review the rules and eligibility before wagering."
          visual={<ChessSculpture variant="wagers" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" trackingLocation="wagers_hero" />
            <ButtonLink href="/academy" variant="ghost">
              Practise free first
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <p className="text-caption text-fg-muted">
            You can lose your stake. Check the in-app fees and local eligibility
            before playing.
          </p>
        </PageHero>
        <section id="calculator" aria-labelledby="example-heading">
          <div className="section-index">
            <span>01 / See a worked example</span>
            <span>Worked pot &amp; fee breakdown</span>
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-8">
            <div>
              <h2 id="example-heading" className="editorial-title">
                Do the math before the match
              </h2>
              <p className="mt-3 max-w-[56ch] section-lead text-fg-muted">
                Pick one of the lobby&rsquo;s stake presets, from {STAKE_RANGE}, to model the combined prize pool. In decided matches, {SETTLEMENT.winnerPercent}% of the total pot is credited directly to the winner’s balance, yielding a +{SETTLEMENT.winnerNetGainPercent}% net gain on your stake.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-caption text-fg-muted">
              <Icon name="check-circle" size={16} className="text-fg-win" />
              <span>Transparent {SETTLEMENT.winnerPercent}/{SETTLEMENT.platformFeePercent + SETTLEMENT.referralFeePercent} settlement</span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2 items-stretch" data-interactive-workspace>
            <WagerDemo />
            <SettlementBreakdown />
          </div>

          <p className="mt-4 text-caption text-fg-muted text-center sm:text-left">
            Applies to decided matches. Draws follow separate match rules.
            You can lose your stake. 18+.
          </p>
        </section>
        <section id="flow" aria-labelledby="balance-heading">
          <div className="section-index">
            <span>02 / How your balance moves</span>
            <span>From GRAM transfer to wallet payout</span>
          </div>
          <h2 id="balance-heading" className="editorial-title mb-6">
            From deposit to your own wallet
          </h2>

          <EscrowFlowDiagram />

          <DetailGrid sliderLabel="Balance and settlement steps">
            <DetailCard
              span="wide"
              tone="accent"
              icon="wallet"
              badge="Deposit Rails"
              status="Reference comment required"
              title="Deposit USDT on GRAM"
              meta="USDT on GRAM · Credited by ref comment"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag match-micro-tag--accent">USDT · GRAM</span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag">ref_ comment</span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag">App balance</span>
                </div>
              }
            >
              <p>Use the deposit instructions in the Wallet tab, including your unique reference comment. Check the network, token, address, and displayed fee before sending. The deposit is credited to your platform balance once the transfer is confirmed on-chain.</p>
            </DetailCard>
            <DetailCard
              icon="lightning"
              badge="Locked Stakes"
              status={`${SETTLEMENT.winnerPercent}% pot credit`}
              title="Locked stakes & settlement"
              meta="Held by Web3Chess until the result"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag">1× + 1× Locked</span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag match-micro-tag--accent">{SETTLEMENT.winnerPercent}% Winner</span>
                </div>
              }
            >
              <p>Both players’ equal stakes are locked from their platform balances when the match starts. After checkmate, resignation, or timeout, {SETTLEMENT.winnerPercent}% of the combined pot is credited to the winner’s platform balance.</p>
            </DetailCard>
            <DetailCard
              icon="paper-plane-tilt"
              badge="Telegram Confirmation"
              status="1-tap HMAC verification"
              title="Request & confirm withdrawal"
              meta="Bot chat confirmation"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag">Wallet request</span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag match-micro-tag--accent">Bot Confirm</span>
                </div>
              }
            >
              <p>Choose your withdrawal details in the app, then tap Confirm in the Telegram bot chat. Standard requests are sent to your wallet after you confirm; larger ones also wait for a manual review.</p>
            </DetailCard>
            <DetailCard
              span="wide"
              tone="accent"
              icon="shield-check"
              badge="On-Chain Audit"
              status="Tonviewer verification"
              title="Track the completed transfer"
              meta="Verifiable on Tonviewer · Public ledger finality"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-live">
                    <i aria-hidden="true" />
                    On-chain hash
                  </span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag">Tonviewer receipt</span>
                </div>
              }
            >
              <p>Once a transfer is broadcast, verify it on Tonviewer using the immutable blockchain hash. Platform balances are held by Web3Chess until you withdraw.</p>
            </DetailCard>
          </DetailGrid>
        </section>
        <section id="faq" aria-labelledby="wagers-faq-heading" className="space-y-6">
          <div className="section-index">
            <span>03 / Transparent answers</span>
            <span>Wagers, legality &amp; payouts</span>
          </div>
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="space-y-4">
              <span className="eyebrow">Everything you need to know</span>
              <h2 id="wagers-faq-heading" className="editorial-title">
                Common questions on real-stakes chess
              </h2>
              <p className="text-body text-fg-muted">
                How pot settlements, local eligibility rules, and Telegram-confirmed crypto withdrawals work.
              </p>
            </div>
            <Card>
              <Faq items={WAGERS_FAQS} groupName="wagers-faq" />
            </Card>
          </div>
        </section>
        <section data-surface="ink" className="statement-panel relative overflow-hidden border border-line">
          <DotPattern width={20} height={20} cr={1} className="opacity-15" />
          <div className="relative z-10">
            <Eyebrow>A better starting point</Eyebrow>
            <div className="statement-cta">
              <h2 className="poster text-heading-xl">
                Set your limits
                <br />
                Keep your perspective
              </h2>
              <div className="statement-cta-copy">
                <p className="text-body">
                  Only play with a stake you can afford to lose. Never chase
                  losses. If you want to train or try a new idea, Free Coach
                  practice is always an option.
                </p>
                <ButtonLink href="/academy" variant="secondary">
                  Explore free practice
                  <Icon name="arrow-right" size={16} />
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
        <RelatedGuides
          heading="Read before you stake"
          slugs={["bankroll-management-for-competitive-chess-wagers", "can-you-make-money-on-chess-com", "how-to-monetize-your-chess-rating-legally"]}
        />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
