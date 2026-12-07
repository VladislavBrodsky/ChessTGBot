import { Eyebrow } from "@/components/ui/Badge";
import { DetailCard, DetailGrid } from "@/components/ui/DetailCard";
import { MetaLine } from "@/components/ui/MetaLine";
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
import { MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { pageMetadata, jsonLd, breadcrumbData, faqData, howToData } from "@/lib/seo";
import { ArenaBento } from "@/components/ArenaBento";
import { AppScreens } from "@/components/AppScreens";
import { RelatedGuides } from "@/components/RelatedGuides";
import { DotPattern } from "@/components/magicui/dot-pattern";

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

const questions = [
  {
    question: "Can I play chess inside Telegram without another download?",
    answer: "Yes. Web3Chess launches directly inside Telegram as a lightweight Mini App. Tap Play in chat and the full interactive board opens instantly with your Telegram profile — no separate app to install and zero password friction.",
  },
  {
    question: "Can I practise chess for free?",
    answer: `Yes. Interactive board vision puzzles, opening trainers, and Free Coach games are 100% free with unlimited games. Real-money player matches use optional USDT stakes starting from ${MATCH_RULES.minStakeUsdt} USDT.`,
  },
  {
    question: "How do I play chess with a friend?",
    answer: "Open the game lobby and tap Create Invite Link, then share it directly in any Telegram chat. Your friend taps the link to enter the match table with matching stakes and real-time synchronized clocks.",
  },
  {
    question: "Can I play on a computer?",
    answer: "Yes. Play on any desktop browser using Telegram Web authentication, or scan the desktop QR code with your mobile camera to launch the board immediately.",
  },
] as const;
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
                faqData(questions),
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
          title={
            <>
              How to play chess
              <br />
              in Telegram
            </>
          }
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
          <MetaLine
            className="text-fg-muted"
            items={`Free Coach practice · Human matches from ${MATCH_RULES.minStakeUsdt} USDT · 18+ wagers`}
          />
        </PageHero>
        <section id="rules-overview" aria-labelledby="match-rules-heading">
          <div className="mb-8">
            <span className="eyebrow">Match rules at a glance</span>
            <h2 id="match-rules-heading" className="editorial-title mt-5">
              No surprises at the board
            </h2>
            <p className="mt-3 max-w-[52ch] section-lead text-fg-muted">
              Free or staked, every player match runs on the same server clock
              and settles the same way. Here is what happens to your time and
              your stake.
            </p>
          </div>
          <MatchRules />
          <EscrowFlowDiagram className="mt-4 mb-0" />
        </section>
        <section id="journey" aria-labelledby="journey-heading">
          <div className="section-index">
            <span>01 / The player journey</span>
            <span>Four simple steps</span>
          </div>
          <h2 id="journey-heading" className="editorial-title mb-6">
            An opening anyone can learn
          </h2>
          <DetailGrid sliderLabel="Player journey steps">
            <DetailCard
              span="wide"
              tone="accent"
              icon="telegram-logo"
              badge="Step 01"
              status="Instant onboarding"
              title="Open your new arena"
              meta="One-tap Telegram launch · Zero friction"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag match-micro-tag--accent">@chess_matbot</span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag">Mini App Ready</span>
                  <span className="match-micro-muted">Zero installs</span>
                </div>
              }
            >
              <p>Tap Play in Telegram. Web3Chess opens as a Mini App, with your Telegram profile ready to get started. No passwords, seed phrases, or separate app downloads required.</p>
            </DetailCard>
            <DetailCard
              icon="coins"
              badge="Step 02"
              status="Sub-cent fees"
              title="Pick your pace"
              meta="Free Coach or USDT on GRAM"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag">Free Coach AI</span>
                  <span className="match-micro-sep">or</span>
                  <span className="match-micro-tag match-micro-tag--accent">From {MATCH_RULES.minStakeUsdt} USDT</span>
                </div>
              }
            >
              <p>Choose your time control and match stake. Practise for free with Free Coach, a computer opponent, or join a real-money player match with a USDT stake on GRAM rails.</p>
            </DetailCard>
            <DetailCard
              icon="clock"
              badge="Step 03"
              status="Bullet · Blitz · Rapid"
              title="Meet your next rival"
              meta="Smart ELO matchmaking"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag">1m · 3m · 5m · 10m</span>
                  <span className="match-micro-live">
                    <i aria-hidden="true" />
                    Chat ping
                  </span>
                </div>
              }
            >
              <p>Matchmaking considers your rating, time control, and stake. You can close the Mini App while you wait; the bot notifies you in chat the second an opponent is paired.</p>
            </DetailCard>
            <DetailCard
              span="wide"
              tone="accent"
              icon="shield-check"
              badge="Step 04"
              status={`${SETTLEMENT.winnerPercent}% winner payout`}
              title="Make every move count"
              meta="Instant pot credit · Bot confirmed withdrawal"
              visual={
                <div className="detail-flow-strip">
                  <span className="match-micro-tag match-micro-tag--accent">{SETTLEMENT.winnerPercent}% Winner Pot</span>
                  <Icon name="arrow-right" size={12} />
                  <span className="match-micro-tag">1-Tap Bot Confirm</span>
                </div>
              }
            >
              <p>Play on the board while the backend engine validates legal moves and tracks the clock. Decided matches immediately settle {SETTLEMENT.winnerPercent}% of the pot to your balance. Confirm each withdrawal with one tap in bot chat.</p>
            </DetailCard>
          </DetailGrid>
          {/* The same steps as real Mini App screens with sample data. */}
          <AppScreens className="mt-6" screens={["lobby", "matchmaking", "game", "result"]} />
        </section>
        <section id="ecosystem" aria-labelledby="ecosystem-heading">
          <div className="section-index">
            <span>02 / The Web3Chess ecosystem</span>
            <span>Features, rewards &amp; game modes</span>
          </div>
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
          <div className="section-index">
            <span>03 / Before your first move</span>
            <span>Clear answers</span>
          </div>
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
              <Faq items={questions} groupName="how-it-works-faq" />
            </Card>
          </div>
        </section>
        <section data-surface="ink" className="statement-panel relative overflow-hidden border border-line">
          <DotPattern width={20} height={20} cr={1} className="opacity-15" />
          <div className="relative z-10">
            <Eyebrow>Before you sit down</Eyebrow>
            <div className="statement-cta">
              <h2 className="poster text-heading-xl">
                Know the rules
                <br />
                Enjoy the game
              </h2>
              <div className="statement-cta-copy">
                <p className="text-body">
                  Matches run on authoritative server clocks. If your connection
                  drops, reconnect promptly — the clock keeps ticking to guarantee
                  fair pacing for both sides. Support is available 24/7 in the
                  Telegram bot chat.
                </p>
                <ButtonLink href="/fair-play" variant="secondary">
                  Read fair play &amp; match rules
                  <Icon name="arrow-right" size={16} />
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
        <RelatedGuides
          heading="Guides for your first matches"
          slugs={["why-telegram-mini-apps-for-chess", "free-ai-chess-practice-three-game-threat-drill", "bankroll-management-for-competitive-chess-wagers"]}
        />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
