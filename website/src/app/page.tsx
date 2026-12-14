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
import { ViralBentoShowcase } from "@/components/ViralBentoShowcase";
import { ShowcaseSkeleton } from "@/components/ShowcaseSkeleton";
import { FirstThreeChallenge } from "@/components/FirstThreeChallenge";
import { AppScreens } from "@/components/AppScreens";
import { PageFinalCta } from "@/components/PageFinalCta";
import { HomeShowcaseHub } from "@/components/home/HomeShowcaseHub";
import { HomeAcademySection } from "@/components/home/HomeAcademySection";
import { HomeWagersSection } from "@/components/home/HomeWagersSection";
import { HomeJournalSection } from "@/components/home/HomeJournalSection";
import { AuroraText } from "@/components/magicui/aurora-text";
import { Icon } from "@/icons";
import { buildHomeStructuredData } from "@/content/home-sections";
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
                Play free against Free Coach and 100 tactics levels, or enter optional equal-stake USDT matches in Telegram.
              </p>
            </div>
            <div className="hero-details space-y-4">
              <div className="hero-actions flex flex-wrap gap-2.5">
                <PlayButton size="lg" pulsating trackingLocation="hero" />
                <ButtonLink href="/how-it-works" variant="ghost">
                  See how it works
                  <Icon name="arrow-right" size={18} />
                </ButtonLink>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2" aria-label="Key highlights">
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-inset px-2.5 py-1 text-caption font-medium text-fg-muted">
                  <Icon name="cpu" size={14} className="text-fg-win" />
                  Free Coach AI
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-inset px-2.5 py-1 text-caption font-medium text-fg-muted">
                  <Icon name="graduation-cap" size={14} className="text-fg-win" />
                  100 Puzzles
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-mint-border bg-mint-tint px-2.5 py-1 text-caption font-semibold text-fg-win">
                  <Icon name="trophy" size={14} />
                  95% Winner Pot
                </span>
              </div>
            </div>
          </div>
        </section>

        <ViralBentoShowcase />

        <section id="rewards" className="shell-wide home-section" aria-label="Free first-three Mystery Box challenge">
          <div className="section-index">
            <span>Free Starter Challenge</span>
            <span>3 games · 0 USDT</span>
          </div>
          <FirstThreeChallenge />
        </section>

        {/* Real Mini App screens with sample data, always labelled as examples (see AppScreens). */}
        <section id="app-screens" className="shell-wide home-section" aria-labelledby="app-screens-heading">
          <div className="section-index">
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

        <HomeShowcaseHub
          globeVisual={<GlobeShowcase />}
          orbitVisual={<ChessEcosystemOrbit />}
        />

        <HomeAcademySection />
        <HomeWagersSection />
        <HomeJournalSection />

        <section id="faq" className="shell-wide home-section" aria-labelledby="faq-heading">
          <div className="section-index">
            <span>06 / Before your first move</span>
            <span>Answers &amp; Responsible Play</span>
          </div>
          <div className="faq-layout">
            <div className="faq-intro space-y-3">
              <h2 id="faq-heading" className="editorial-title">
                Good questions. Clear answers
              </h2>
              <p className="text-body text-fg-muted">
                The essentials on practice, stakes, deposits, and fair play.
              </p>
            </div>
            <Card className="faq-card bento-canopy">
              <Faq />
            </Card>
            <div className="faq-compliance rounded-media border border-line bg-inset p-4 space-y-2">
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
