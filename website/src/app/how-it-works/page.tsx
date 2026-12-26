import dynamic from "next/dynamic";
import { PlayerJourneyStepper } from "@/components/PlayerJourneyStepper";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PlayButton } from "@/components/PlayButton";
import { PageHero } from "@/components/PageHero";
import { Card } from "@/components/ui/Card";
import { Faq } from "@/components/Faq";
import { MatchRules } from "@/components/MatchRules";
import { EscrowFlowDiagram } from "@/components/EscrowFlowDiagram";
import { ChessSculpture } from "@/components/ChessSculpture";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/icons";
import { PageFinalCta } from "@/components/PageFinalCta";
import { MATCH_RULES } from "@/lib/config";
import { pageMetadata, jsonLd, breadcrumbData, faqData, howToData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { HOW_IT_WORKS_FAQS } from "@/content/subpages";

const AppScreens = dynamic(() => import("@/components/AppScreens").then((m) => m.AppScreens));
const ArenaBento = dynamic(() => import("@/components/ArenaBento").then((m) => m.ArenaBento));

export const metadata = pageMetadata(
  "Telegram Chess Bot: How to Play in Telegram",
  "How to play chess in Telegram with Web3Chess: open the bot, challenge a friend in chat, pick a time control, and check the rules for optional USDT matches.",
  "/how-it-works",
  [
    "how to play chess in telegram",
    "play chess in telegram",
    "telegram chess bot",
    "telegram chess guide",
    "play chess with friends telegram",
    "telegram chess rules",
    "earn crypto playing chess",
  ],
);

export default function HowItWorksPage() {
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
                  { name: "How to Play Chess in Telegram", path: "/how-it-works" },
                ]),
                faqData(HOW_IT_WORKS_FAQS),
                howToData({
                  name: "How to Play Chess in Telegram",
                  description: "Step-by-step guide to starting a chess match in Telegram using Web3Chess",
                  steps: [
                    { name: "Launch Web3Chess", text: "Tap Play inside any Telegram chat to open the lightweight Mini App." },
                    { name: "Choose Game Mode", text: "Select Free Coach practice, Tactics Academy, or PvP Arena." },
                    { name: "Pair Opponent or Invite Friends", text: "Match with a global rival or share an invite link in Telegram chat." },
                  ],
                }),
              ],
            }),
          }}
        />
        <PageHero
          eyebrow="From chat to checkmate"
          icon="telegram-logo"
          title="How to play chess in Telegram"
          lead="Launch Web3Chess in Telegram, invite friends, and choose your pace. Enjoy Free Coach practice or explore optional USDT matches."
          visual={<ChessSculpture variant="howItWorks" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" trackingLocation="how_it_works_hero" />
            <ButtonLink href="/academy" variant="ghost">
              Practise first
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <ul className="hero-proof" aria-label="Key match highlights">
            <li className="hero-proof-chip">
              <Icon name="cpu" size={14} className="hero-proof-icon" />
              <span>Free Coach AI</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="wallet" size={14} className="hero-proof-icon" />
              <span>From {MATCH_RULES.minStakeUsdt} USDT Stakes</span>
            </li>
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="scales" size={14} className="hero-proof-icon" />
              <span>18+ Optional Wagers</span>
            </li>
          </ul>
        </PageHero>
        <section id="journey" aria-labelledby="journey-heading">
          <h2 id="journey-heading" className="editorial-title mb-6">
            How to start a match
          </h2>
          <PlayerJourneyStepper />
          {/* The same steps as real Mini App screens with sample data. */}
          <AppScreens className="mt-6" screens={["lobby", "matchmaking", "game", "result"]} />
        </section>
        <section id="rules-overview" aria-labelledby="match-rules-heading">
          <div className="mb-8">
            <h2 id="match-rules-heading" className="editorial-title">
              Match rules at a glance
            </h2>
            <p className="mt-3 max-w-[52ch] section-lead text-fg-muted">
              Free Coach is practice without a stake. Player wager matches use server-managed clocks and settle to your app balance. Here is how the match rules work.
            </p>
          </div>
          <MatchRules />
          <EscrowFlowDiagram className="mt-4 mb-0" />
        </section>
        <section id="ecosystem" aria-labelledby="ecosystem-heading">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 id="ecosystem-heading" className="editorial-title">
                Built for competitive chess and real crypto rewards
              </h2>
              <p className="max-w-[48ch] section-lead text-fg-muted mt-2">
                Start with Free Coach practice and a first-three-games mystery box. USDT-staked player matches remain optional, with the pot and fees shown before you join.
              </p>
            </div>
            <ButtonLink href="/wagers" variant="secondary">
              Stakes &amp; payout rules
              <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>
          <ArenaBento />
        </section>
        <section id="faq" aria-labelledby="questions-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="space-y-4">
              <span className="eyebrow">Quick answers</span>
              <h2 id="questions-heading" className="editorial-title">
                Play your way
              </h2>
              <p className="text-body text-fg-muted">
                How Telegram launch, Free Coach practice, friend invite links, and desktop browser play work.
              </p>
              <ButtonLink href="/play" variant="secondary">
                Choose Telegram or browser
                <Icon name="arrow-right" size={16} />
              </ButtonLink>
            </div>
            <Card>
              <Faq items={HOW_IT_WORKS_FAQS} groupName="how-it-works-faq" />
            </Card>
          </div>
        </section>
        <RelatedGuides
          heading="Guides for your first matches"
          slugs={["why-telegram-mini-apps-for-chess", "free-ai-chess-practice-three-game-threat-drill", "bankroll-management-for-competitive-chess-wagers"]}
        />
        <PageFinalCta
          location="how_it_works_final"
          title="Know the rules. Enjoy the game"
          body="Matches run on authoritative server clocks. Reconnect promptly if a connection drops — support is available 24/7 in Telegram."
          secondaryHref="/fair-play"
          secondaryLabel="Read fair play & match rules"
        />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
