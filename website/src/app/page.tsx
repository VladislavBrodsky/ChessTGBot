import dynamic from "next/dynamic";
import { Badge, HeroContext } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Nav } from "@/components/Nav";
import { PlayButton } from "@/components/PlayButton";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { HeroPaymentCaption } from "@/components/HeroPaymentCaption";
import { ChessSculpture } from "@/components/ChessSculpture";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { PlayOfferStrip } from "@/components/PlayOfferStrip";
import { ViralBentoShowcase } from "@/components/ViralBentoShowcase";
import { ShowcaseSkeleton } from "@/components/ShowcaseSkeleton";
import { RewardsBento } from "@/components/RewardsBento";
import { ArenaSection, InfrastructureSection } from "@/components/MarketingSections";
import { FirstThreeChallenge } from "@/components/FirstThreeChallenge";
import { AppScreens } from "@/components/AppScreens";
import { PageFinalCta } from "@/components/PageFinalCta";
import { HomeFactsCard } from "@/components/home/HomeFactsCard";
import { HomeFairPlaySection } from "@/components/home/HomeFairPlaySection";
import { HomeAcademySection } from "@/components/home/HomeAcademySection";
import { HomeWagersSection } from "@/components/home/HomeWagersSection";
import { HomeJournalSection } from "@/components/home/HomeJournalSection";
import { Marquee } from "@/components/magicui/marquee";
import { AuroraText } from "@/components/magicui/aurora-text";
import { WordRotate } from "@/components/magicui/word-rotate";
import { Icon } from "@/icons";
import { FEATURE_STRIP, buildHomeStructuredData } from "@/content/home-sections";
import { jsonLd, pageMetadata } from "@/lib/seo";

const ChessEcosystemOrbit = dynamic(
  () => import("@/components/ChessEcosystemOrbit").then((m) => m.ChessEcosystemOrbit),
  { loading: () => <ShowcaseSkeleton kind="ecosystem" /> },
);
const GlobeShowcase = dynamic(
  () => import("@/components/GlobeShowcase").then((m) => m.GlobeShowcase),
  { loading: () => <ShowcaseSkeleton kind="globe" /> },
);

export const metadata = pageMetadata(
  "Play Chess Online in Telegram & Win Real Crypto",
  "Play chess inside Telegram. Practise free with Free Coach and 100 tactics levels, or play optional USDT matches with equal stakes. No download needed.",
  "",
  [
    "telegram chess bot",
    "play chess in telegram",
    "telegram chess mini app",
    "crypto chess game",
    "play chess for crypto",
    "earn crypto playing chess",
    "free chess puzzles online",
    "online chess tactics trainer",
    "play chess vs computer online",
    "usdt chess wager",
    "web3 chess",
  ],
);

// Re-render regularly so newly scheduled articles reach the home page on time.
export const revalidate = 60;

export default function HomePage() {
  const structuredData = buildHomeStructuredData();

  return (
    <div id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
      <Nav />
      <main id="main" className="home-main">
        <section className="shell-wide hero-section" aria-labelledby="home-title">
          <div className="home-hero-context">
            <HeroContext tone="accent" icon="telegram-logo">Telegram Chess Bot · Live PvP Arena · Real Crypto Stakes</HeroContext>
          </div>
          <div className="hero-visual">
            <ChessSculpture footer={<HeroPaymentCaption />} />
          </div>
          <div className="hero-copy">
            <div className="hero-intro">
              <h1 id="home-title" className="poster hero-title">
                <span className="block whitespace-normal sm:whitespace-nowrap">
                  Play chess
                </span>
                {/* Keeps "chess Win" two words for crawlers that read text without CSS. */}
                {" "}
                <span className="block whitespace-normal sm:whitespace-nowrap">
                  <span className="hero-emphasis inline-block">
                    <AuroraText>Win real crypto</AuroraText>
                  </span>
                </span>
              </h1>
              <p className="hero-lead max-w-[42ch] text-fg-muted">
                Play chess inside Telegram. Practice free against the Free Coach computer opponent, work through 100 Academy levels, and earn one Mystery Box after three qualifying games. Optional USDT matches pay 95% of the combined pot to the winner’s app balance.
              </p>
            </div>
            <div className="hero-details space-y-4">
              <div className="hero-fomo-strip">
                <span className="hero-fomo-dot" aria-hidden="true" />
                <WordRotate
                  className="text-caption font-semibold text-fg"
                  words={[
                    "95% Winner Pot · +90% Net Gain",
                    "3 Free Coach Games → Mystery Box",
                    "100 Free Tactics Levels Included",
                    "1-Tap Telegram Matchmaking",
                  ]}
                />
              </div>
              <div className="hero-actions flex flex-wrap gap-2.5">
                <PlayButton size="lg" pulsating trackingLocation="hero" />
                <ButtonLink href="/how-it-works" variant="ghost">
                  See how it works
                  <Icon name="arrow-right" size={18} />
                </ButtonLink>
              </div>

              <PlayOfferStrip />
            </div>
          </div>
        </section>

        <section className="shell-wide my-3" aria-label="Ways to play Web3Chess">
          <div className="relative rounded-full border border-line bg-surface/70 px-3 py-2 backdrop-blur-md">
            <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)] sm:[mask-image:linear-gradient(to_right,transparent,black_64px,black_calc(100%-64px),transparent)]">
              <Marquee duration={35} pauseOnHover>
                {FEATURE_STRIP.map((item) => (
                  <span key={item.text} className="live-strip-item">
                    <i className={item.dot} aria-hidden="true" />
                    <strong className={item.tone}>{item.amount}</strong>
                    <span>{item.text}</span>
                  </span>
                ))}
              </Marquee>
            </div>
          </div>
        </section>

        <ViralBentoShowcase />

        <section id="rewards" className="shell-wide home-section" aria-labelledby="rewards-heading">
          <div className="section-index">
            <span>02 / Start free, choose your match</span>
            <span>Free practice · Optional stakes</span>
          </div>

          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 id="rewards-heading" className="editorial-title">
                Start free. See the pot before you play
              </h2>
              <p className="max-w-[48ch] section-lead text-fg-muted mt-2">
                Start with free chess practice and a three-game Mystery Box challenge. If you choose an optional USDT wager match, the winner receives 95% of the combined pot in their app balance.
              </p>
            </div>
            <ButtonLink href="/how-it-works" variant="secondary">
              Explore game ecosystem
              <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>

          <FirstThreeChallenge />
          <RewardsBento />
        </section>

        <HomeFactsCard />

        {/* Real Mini App screens with sample data, always labelled as examples (see AppScreens). */}
        <section id="app-screens" className="shell-wide home-section" aria-labelledby="app-screens-heading">
          <div className="mb-8">
            <span className="eyebrow">Inside the Mini App</span>
            <h2 id="app-screens-heading" className="editorial-title mt-4">
              What you see when you tap Play
            </h2>
            <p className="max-w-[48ch] section-lead text-fg-muted mt-2">
              Pick a stake in the lobby, play on the board, and check your result. The Academy is one tab away for puzzles and lessons.
            </p>
          </div>
          <AppScreens screens={["lobby", "game", "result", "academy"]} />
        </section>

        <ArenaSection visual={<GlobeShowcase />} />
        <InfrastructureSection visual={<ChessEcosystemOrbit />} />

        <HomeFairPlaySection />
        <HomeAcademySection />
        <HomeWagersSection />
        <HomeJournalSection />

        <aside id="philosophy" className="shell-wide home-section" aria-labelledby="break-heading">
          <div className="responsible-note">
            <div className="grid gap-2">
              <Badge tone="neutral" icon="scales">Responsible Play · 18+</Badge>
              <h2 id="break-heading">A grandmaster knows when to take a break</h2>
            </div>
            <p>Set limits before you play, never chase losses, and return with a clear head. Free Coach practice is always there for a game without a stake.</p>
          </div>
        </aside>

        <section id="faq" className="shell-wide home-section" aria-labelledby="faq-heading">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="space-y-4">
              <span className="eyebrow">Before your first move</span>
              <h2 id="faq-heading" className="editorial-title">
                Good questions. Clear answers
              </h2>
              <p className="text-body text-fg-muted">
                The essentials on practice, stakes, deposits, and fair play.
              </p>
            </div>
            <Card>
              <Faq />
            </Card>
          </div>
        </section>

        <PageFinalCta
          className="shell-wide home-section"
          badgeText="The Board Is Set"
          location="final_banner"
        />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
