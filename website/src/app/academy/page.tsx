import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PlayButton } from "@/components/PlayButton";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PageHero } from "@/components/PageHero";
import { ChessSculpture } from "@/components/ChessSculpture";
import { MoveOfTheDay } from "@/components/MoveOfTheDay";
import { OpeningStepper } from "@/components/OpeningStepper";
import { AcademyPracticeTabs } from "@/components/AcademyPracticeTabs";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { PageFinalCta } from "@/components/PageFinalCta";
import { Icon } from "@/icons";
import { AcademyRoadmap } from "@/components/AcademyRoadmap";
import { Faq } from "@/components/Faq";
import { getPublicPlatformStats } from "@/lib/public-stats";
import { pageMetadata, jsonLd, breadcrumbData, faqData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { ACADEMY_FAQS } from "@/content/subpages";

export const metadata = pageMetadata(
  "Free Chess Puzzles Online & Tactics Trainer",
  "Solve free chess puzzles online with instant feedback. Practice 100 tactical levels, master opening traps, and play unlimited games vs the computer for free.",
  "/academy",
  [
    "free chess puzzles online",
    "online chess tactics trainer",
    "play chess vs computer online",
    "chess puzzles free",
    "chess tactics trainer",
    "learn chess tactics",
    "free chess practice vs computer",
    "free chess academy",
  ],
);

export const revalidate = 60;

export default async function AcademyPage() {
  const liveStats = await getPublicPlatformStats();
  const puzzlesSolved = liveStats?.puzzlesSolved;
  const showSolvedStat = typeof puzzlesSolved === "number" && puzzlesSolved >= 100;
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
                  { name: "Free Chess Puzzles & Academy", path: "/academy" },
                ]),
                faqData(ACADEMY_FAQS),
              ],
            }),
          }}
        />
        <PageHero
          variant="editorial"
          eyebrow="Free Chess Tactics Academy"
          icon="graduation-cap"
          title="Free chess puzzles & computer practice"
          lead="Sharpen your tactical vision with 100 interactive puzzle levels, opening traps, and unlimited games against Free Coach"
          visual={<ChessSculpture variant="academy" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" label="Train in Telegram" trackingLocation="academy_hero" />
            <ButtonLink href="#challenge" variant="ghost">
              Solve a free puzzle
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <ul className="hero-proof" aria-label="Academy highlights">
            {showSolvedStat ? (
              <li className="hero-proof-chip">
                <Icon name="check-circle" size={14} className="hero-proof-icon" />
                <span>{puzzlesSolved.toLocaleString("en-US")}+ Solved</span>
              </li>
            ) : (
              <li className="hero-proof-chip">
                <Icon name="cpu" size={14} className="hero-proof-icon" />
                <span>Free Coach AI</span>
              </li>
            )}
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="target" size={14} className="hero-proof-icon" />
              <span>100 Free Levels</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="gift" size={14} className="hero-proof-icon" />
              <span>0 USDT Risk</span>
            </li>
          </ul>
          <p className="text-caption text-fg-muted">
            Free lessons, puzzles, and Free Coach practice. Opens straight into the Academy inside Telegram.
          </p>
        </PageHero>
        <AcademyPracticeTabs
          challengeSection={
            <section id="challenge" aria-label="Try a chess challenge">
              <MoveOfTheDay />
              <p className="mt-4 text-caption text-fg-muted">
                These website challenges are practice examples. Open the Mini App
                for the daily puzzle and your saved progress.
              </p>
            </section>
          }
          openingSection={<OpeningStepper />}
        />
        <section id="roadmap" aria-labelledby="tracks-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="graduation-cap">Structured progression</Eyebrow>
            <h2 id="tracks-heading" className="editorial-title">
              From the first move to the final square
            </h2>
          </div>
          <AcademyRoadmap />
        </section>
        <section aria-labelledby="guides-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="book-open-text">Featured study paths</Eyebrow>
            <h2 id="guides-heading" className="editorial-title">
              Learn it. Then try it
            </h2>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            <li>
              <Link
                href="/blog/opening-mastery-tactics"
                className="flex min-h-11 flex-col gap-3 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <DuotoneIcon name="book-open-text" tone="accent" size="sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-body font-medium text-fg">
                        Opening principles for beginners
                      </strong>
                      <span className="font-mono text-overline font-semibold text-fg-win">
                        6 min read
                      </span>
                    </div>
                    <p className="mt-1 text-caption text-fg-muted">
                      Control the center, develop with purpose, and keep your king safe before memorizing long variations.
                    </p>
                  </div>
                </div>
                <span className="link-inline inline-flex shrink-0 items-center gap-1.5 text-caption font-semibold text-fg-win">
                  Read guide <Icon name="arrow-right" size={14} />
                </span>
              </Link>
            </li>
            <li>
              <Link
                href="/blog/the-3-minute-blitz-blueprint-tactics-time-management"
                className="flex min-h-11 flex-col gap-3 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <DuotoneIcon name="clock" tone="neutral" size="sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-body font-medium text-fg">
                        Blitz chess time management
                      </strong>
                      <span className="font-mono text-overline font-semibold text-fg-muted">
                        7 min read
                      </span>
                    </div>
                    <p className="mt-1 text-caption text-fg-muted">
                      Learn when to calculate deeply and when to choose a sound move quickly under a three-minute clock.
                    </p>
                  </div>
                </div>
                <span className="link-inline inline-flex shrink-0 items-center gap-1.5 text-caption font-semibold text-fg-win">
                  Read guide <Icon name="arrow-right" size={14} />
                </span>
              </Link>
            </li>
          </ul>
        </section>
        <section id="faq" aria-labelledby="academy-faq-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="faq-intro space-y-4">
              <Eyebrow icon="chats-circle">Clear training answers</Eyebrow>
              <h2 id="academy-faq-heading" className="editorial-title">
                Frequently asked questions on chess practice
              </h2>
              <p className="text-body text-fg-muted">
                How our 100 tactical levels, Free Coach practice games, Stockfish post-game review, and mobile puzzle modes operate
              </p>
            </div>
            <Card>
              <Faq items={ACADEMY_FAQS} groupName="academy-faq" />
            </Card>
          </div>
        </section>
        <RelatedGuides
          heading="Tactics to study next"
          slugs={["top-5-opening-traps-every-beginner-falls-into", "how-to-calculate-candidate-moves-in-30-seconds", "the-art-of-the-in-between-move-zwischenzug"]}
        />
        <PageFinalCta location="academy_ai_practice" title="Try the idea. Learn from the game" body="Test a new opening or tactical pattern with Free Coach on Easy, Medium, or Hard in Telegram" secondaryHref="/how-it-works" secondaryLabel="See how matches work" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
