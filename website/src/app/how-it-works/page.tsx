import dynamic from "next/dynamic";
import { PlayerJourneyStepper } from "@/components/PlayerJourneyStepper";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PlayButton } from "@/components/PlayButton";
import { PageHero } from "@/components/PageHero";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { Faq } from "@/components/Faq";
import { MatchRules } from "@/components/MatchRules";
import { ComparisonMatrix } from "@/components/ComparisonMatrix";
import { ChessSculpture } from "@/components/ChessSculpture";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/icons";
import { PageFinalCta } from "@/components/PageFinalCta";
import { MATCH_RULES } from "@/lib/config";
import { pageMetadata, jsonLd, breadcrumbData, faqData, howToData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { HOW_IT_WORKS_FAQS } from "@/content/subpages";

const AppScreens = dynamic(() => import("@/components/AppScreens").then((m) => m.AppScreens));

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
          lead="Launch Web3Chess in Telegram, invite friends, and choose Free Coach practice or optional USDT matches"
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
              <span>From {MATCH_RULES.minStakeUsdt} USDT</span>
            </li>
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="scales" size={14} className="hero-proof-icon" />
              <span>18+ Wagers</span>
            </li>
          </ul>
        </PageHero>
        <section id="journey" aria-labelledby="journey-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="telegram-logo">Step-by-step onboarding</Eyebrow>
            <h2 id="journey-heading" className="editorial-title">
              How to start a match
            </h2>
          </div>
          <PlayerJourneyStepper />
          {/* The same steps as real Mini App screens with sample data. */}
          <AppScreens className="mt-6" screens={["lobby", "matchmaking", "game", "result"]} />
        </section>
        <section id="rules-overview" aria-labelledby="match-rules-heading">
          <div className="section-head mb-8 space-y-2">
            <Eyebrow icon="scales">Match formats &amp; clocks</Eyebrow>
            <h2 id="match-rules-heading" className="editorial-title">
              Match rules at a glance
            </h2>
            <p className="max-w-[52ch] section-lead text-fg-muted">
              Free Coach needs zero stake, while player wager matches run on authoritative server clocks and settle to your app balance
            </p>
          </div>
          <MatchRules />
          <div
            data-hue="emerald"
            className="hue-surface hue-surface--quiet mt-4 flex flex-col items-start gap-3 rounded-media border border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="hue-chip shrink-0" aria-hidden="true">
                <Icon name="wallet" size={16} />
              </span>
              <p className="text-body-sm text-fg">
                <strong className="font-semibold">Want to model exact payouts?</strong>
                <span className="text-fg-muted"> · Inspect the 95/3/2 calculator and TON deposit rails</span>
              </p>
            </div>
            <ButtonLink href="/wagers#flow" variant="secondary" size="sm" className="w-full shrink-0 sm:w-auto">
              Deposit &amp; settlement flow
              <Icon name="arrow-right" size={14} />
            </ButtonLink>
          </div>
        </section>
        <section id="ecosystem" aria-labelledby="ecosystem-heading">
          <div className="section-head mb-8 flex flex-col items-center text-center gap-4 md:flex-row md:items-end md:justify-between md:text-start">
            <div className="flex flex-col items-center space-y-2 md:items-start">
              <Eyebrow icon="sword">Platform comparison</Eyebrow>
              <h2 id="ecosystem-heading" className="editorial-title">
                Why play chess in Telegram
              </h2>
              <p className="max-w-[48ch] section-lead text-fg-muted">
                Zero app store downloads, free 100-level tactics, and optional matched USDT stakes with a 0% draw fee
              </p>
            </div>
            <ButtonLink href="/wagers" variant="secondary" className="shrink-0">
              Stakes &amp; payout rules
              <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>
          <ComparisonMatrix />
        </section>
        <section id="faq" aria-labelledby="questions-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="faq-intro space-y-4">
              <Eyebrow icon="chats-circle">Quick answers</Eyebrow>
              <h2 id="questions-heading" className="editorial-title">
                Play your way
              </h2>
              <p className="text-body text-fg-muted">
                How Telegram launch, Free Coach practice, friend invite links, and desktop browser play work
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
          body="Matches run on authoritative server clocks — reconnect promptly if a connection drops, with 24/7 support in Telegram"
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
