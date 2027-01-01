import { Suspense } from "react";
import dynamic from "next/dynamic";
import { Eyebrow, HeroContext } from "@/components/ui/Badge";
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
import { PageFinalCta } from "@/components/PageFinalCta";
import { HomeAcademySection } from "@/components/home/HomeAcademySection";
import { HomeJournalSection } from "@/components/home/HomeJournalSection";
import { ArenaPulseRibbon } from "@/components/home/ArenaPulseRibbon";

const AppScreens = dynamic(() => import("@/components/AppScreens").then((m) => m.AppScreens));
const ViralBentoShowcase = dynamic(() => import("@/components/ViralBentoShowcase").then((m) => m.ViralBentoShowcase));
const FirstThreeChallenge = dynamic(() => import("@/components/FirstThreeChallenge").then((m) => m.FirstThreeChallenge));
const HomeShowcaseHub = dynamic(() => import("@/components/home/HomeShowcaseHub").then((m) => m.HomeShowcaseHub));
import { Icon, type IconName } from "@/icons";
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
  const heroBenefits: readonly { icon: IconName; label: string; accent?: boolean }[] = liveStats
    ? [
        { icon: "users-three", label: `${liveStats.completedGames.toLocaleString("en-US")}+ Matches` },
        { icon: "cpu", label: "Free Coach" },
        { icon: "trophy", label: "95% Winner Pot", accent: true },
      ]
    : [
        { icon: "cpu", label: "Free Coach" },
        { icon: "target", label: "100 Puzzles" },
        { icon: "trophy", label: "95% Winner Pot", accent: true },
      ];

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
              Play free against Free Coach and 100 tactics levels, or enter optional equal-stake USDT matches in Telegram
            </p>
            <div className="hero-actions flex flex-wrap gap-2.5">
              <PlayButton size="lg" trackingLocation="hero" />
              <ButtonLink href="/how-it-works" variant="ghost">
                See how it works <Icon name="arrow-right" size={18} />
              </ButtonLink>
            </div>
            <ul className="hero-proof" aria-label="Key platform benefits">
              {heroBenefits.map((item) => (
                <li
                  key={item.label}
                  className="hero-proof-chip"
                  data-accent={item.accent ? "true" : undefined}
                >
                  <Icon name={item.icon} size={14} className="hero-proof-icon" />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="home-landing-art">
            <ChessSculpture footer={null} />
            <HeroPaymentCaption />
          </div>
        </section>

        <ArenaPulseRibbon />

        {/* Real Mini App screens with sample data, labelled quietly at the footer (see AppScreens). */}
        <section id="app-screens" className="shell-wide home-section" aria-labelledby="app-screens-heading">
          <div className="sr-only">
            <span>Inside the Mini App</span>
            <span>4 interactive views</span>
          </div>
          <div className="section-head mb-8 space-y-2">
            <Eyebrow icon="device-mobile">Inside the Mini App</Eyebrow>
            <h2 id="app-screens-heading" className="editorial-title">
              What you see when you tap Play
            </h2>
            <p className="max-w-[48ch] section-lead text-fg-muted">
              Pick a stake in the lobby, play on the board, and jump to the Academy for free puzzles and lessons
            </p>
          </div>
          <Suspense fallback={null}>
            <AppScreens screens={["lobby", "game", "result", "academy"]} />
          </Suspense>
        </section>

        <Suspense fallback={null}>
          <ViralBentoShowcase />
        </Suspense>

        <section id="rewards" className="shell-wide home-section" aria-label="Free first-three Mystery Box challenge">
          <div className="sr-only">
            <span>Free Starter Challenge</span>
            <span>3 games · 0 USDT</span>
          </div>
          <Suspense fallback={null}>
            <FirstThreeChallenge />
          </Suspense>
        </section>

        <Suspense fallback={null}>
          <HomeShowcaseHub />
        </Suspense>

        <HomeAcademySection />
        <HomeJournalSection />

        <section id="faq" className="shell-wide home-section" aria-labelledby="faq-heading">
          <div className="faq-layout">
            <div className="faq-intro space-y-3">
              <Eyebrow icon="chats-circle">Quick answers</Eyebrow>
              <h2 id="faq-heading" className="editorial-title">
                Good questions. Clear answers
              </h2>
              <p className="text-body text-fg-muted">
                The essentials on practice, stakes, deposits, and fair play
              </p>
            </div>
            <Card className="faq-card">
              <Suspense fallback={null}>
                <Faq />
              </Suspense>
            </Card>
            <div className="faq-compliance space-y-2 p-4 sm:p-5">
              <p className="font-mono text-overline font-semibold uppercase tracking-wide text-fg-muted">
                Responsible Play · 18+
              </p>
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
