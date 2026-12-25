import dynamic from "next/dynamic";
import { Badge, HeroContext } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { MetaLine } from "@/components/ui/MetaLine";
import { Card } from "@/components/ui/Card";
import { Nav } from "@/components/Nav";
import { PlayButton } from "@/components/PlayButton";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { HeroPaymentCaption } from "@/components/HeroPaymentCaption";
import { ChessSculpture } from "@/components/ChessSculpture";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { MoveOfTheDay } from "@/components/MoveOfTheDay";
import { PageFinalCta } from "@/components/PageFinalCta";
import { HomeAcademySection } from "@/components/home/HomeAcademySection";
import { HomeJournalSection } from "@/components/home/HomeJournalSection";
import { ArenaPulseRibbon } from "@/components/home/ArenaPulseRibbon";

const AppScreens = dynamic(() => import("@/components/AppScreens").then((m) => m.AppScreens));
const ViralBentoShowcase = dynamic(() => import("@/components/ViralBentoShowcase").then((m) => m.ViralBentoShowcase));
const FirstThreeChallenge = dynamic(() => import("@/components/FirstThreeChallenge").then((m) => m.FirstThreeChallenge));
const HomeShowcaseHub = dynamic(() => import("@/components/home/HomeShowcaseHub").then((m) => m.HomeShowcaseHub));
const ArenaMatchPreview = dynamic(() => import("@/components/home/ArenaMatchPreview").then((m) => m.ArenaMatchPreview));
import { Icon } from "@/icons";
import { buildHomeStructuredData } from "@/content/home-sections";
import { getPublicPlatformStats } from "@/lib/public-stats";
import { jsonLd, pageMetadata } from "@/lib/seo";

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

export default async function HomePage() {
  const [structuredData, liveStats] = await Promise.all([
    Promise.resolve(buildHomeStructuredData()),
    getPublicPlatformStats(),
  ]);
  const heroProofItems = liveStats
    ? [
        `${liveStats.completedGames.toLocaleString("en-US")}+ matches played`,
        "Free Coach AI",
        "100 Puzzles",
        "95% Winner Pot",
      ]
    : "Free Coach AI · 100 Puzzles · 95% Winner Pot";

  return (
    <div id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
      <Nav />
      <main id="main" className="home-main">
        <section className="shell-wide home-landing-hero" aria-labelledby="home-title">
          <div className="home-landing-copy">
            <HeroContext tone="accent" icon="telegram-logo">Telegram Chess Bot · Live PvP Arena · Real Crypto Stakes</HeroContext>
            <h1 id="home-title" className="poster hero-title">
              <span className="block">Play chess</span>{" "}
              <span className="block text-fg-win">Win real crypto</span>
            </h1>
            <p className="hero-lead text-fg-muted">
              Play free against Free Coach and 100 tactics levels, or enter optional equal-stake USDT matches in Telegram.
            </p>
            <div className="hero-actions flex flex-wrap gap-2.5">
              <PlayButton size="lg" trackingLocation="hero" />
              <ButtonLink href="/how-it-works" variant="ghost">
                See how it works <Icon name="arrow-right" size={18} />
              </ButtonLink>
            </div>
            <MetaLine className="hero-proof" items={heroProofItems} />
          </div>
          <div className="home-landing-art">
            <ChessSculpture footer={null} />
            <HeroPaymentCaption />
          </div>
        </section>

        <ArenaPulseRibbon />

        {/* Immediate playable chess moment directly on the landing page */}
        <section id="challenge" className="shell-wide home-section" aria-labelledby="home-challenge-title">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="home-challenge-title" className="editorial-title">
                Try a winning move right now
              </h2>
              <p className="mt-2 max-w-[50ch] section-lead text-fg-muted">
                Solve a real mate-in-one directly on the board. No account or deposit required.
              </p>
            </div>
            <ButtonLink href="/academy" variant="ghost" className="self-start sm:self-auto">
              All 100 tactics levels
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <MoveOfTheDay headingId="home-challenge-board-title" headingAs="h3" />
        </section>

        {/* Real Mini App screens with sample data, labelled quietly at the footer (see AppScreens). */}
        <section id="app-screens" className="shell-wide home-section" aria-labelledby="app-screens-heading">
          <div className="sr-only">
            <span>Inside the Mini App</span>
            <span>4 interactive views</span>
          </div>
          <div className="mb-8">
            <h2 id="app-screens-heading" className="editorial-title">
              What you see when you tap Play
            </h2>
            <p className="max-w-[48ch] section-lead text-fg-muted mt-2">
              Pick a stake in the lobby, play on the board, and check your result. The Academy is one tab away for puzzles and lessons.
            </p>
          </div>
          <AppScreens screens={["lobby", "game", "result", "academy"]} />
        </section>

        <ViralBentoShowcase />

        <section id="rewards" className="shell-wide home-section" aria-label="Free first-three Mystery Box challenge">
          <div className="sr-only">
            <span>Free Starter Challenge</span>
            <span>3 games · 0 USDT</span>
          </div>
          <FirstThreeChallenge />
        </section>

        <HomeShowcaseHub orbitVisual={<ArenaMatchPreview />} />

        <HomeAcademySection />
        <HomeJournalSection />

        <section id="faq" className="shell-wide home-section" aria-labelledby="faq-heading">
          <div className="faq-layout">
            <div className="faq-intro space-y-3">
              <h2 id="faq-heading" className="editorial-title">
                Good questions. Clear answers
              </h2>
              <p className="text-body text-fg-muted">
                The essentials on practice, stakes, deposits, and fair play.
              </p>
            </div>
            <Card className="faq-card">
              <Faq />
            </Card>
            <div className="faq-compliance border-t border-line pt-4 space-y-2">
              <Badge tone="neutral" icon="scales">Responsible Play · 18+</Badge>
              <p className="text-caption text-fg-muted">
                Set limits before you play and never chase losses. Free Coach practice is always available without a stake.
              </p>
            </div>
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
