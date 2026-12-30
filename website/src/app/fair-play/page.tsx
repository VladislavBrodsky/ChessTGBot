import { Eyebrow } from "@/components/ui/Badge";
import { FairPlayVerifier } from "@/components/FairPlayVerifier";
import { FairPlaySafeguards } from "@/components/FairPlaySafeguards";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PlayButton } from "@/components/PlayButton";
import { FairPlayAuditButton } from "@/components/FairPlayAuditButton";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PageHero } from "@/components/PageHero";
import { ChessSculpture } from "@/components/ChessSculpture";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { PageFinalCta } from "@/components/PageFinalCta";
import { Icon } from "@/icons";
import { Faq } from "@/components/Faq";
import { pageMetadata, jsonLd, breadcrumbData, faqData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { FAIR_PLAY_FAQS } from "@/content/subpages";

export const metadata = pageMetadata(
  "Fair Play & Anti-Cheat Rules: Server Move Validation",
  "Learn how Web3Chess protects matches with server-side move validation, tamper-proof clocks, anti-collusion wager pairing, and clear rules against engine use.",
  "/fair-play",
  [
    "online chess anti cheating rules",
    "how online chess validates legal moves",
    "fair play chess rules",
    "skill based chess",
    "tamper proof chess clocks",
    "web3 chess integrity",
  ],
);
export default function FairPlayPage() {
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
                  { name: "Fair Play & Anti-Cheat", path: "/fair-play" },
                ]),
                faqData(FAIR_PLAY_FAQS),
              ],
            }),
          }}
        />
        <PageHero
          eyebrow="Integrity &amp; Anti-Cheat"
          icon="shield-check"
          title="Fair play & anti-cheat rules"
          lead="The server validates every move and keeps both clocks centrally, so no client can force an illegal position"
          visual={<ChessSculpture variant="fairPlay" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" trackingLocation="fair_play_hero" />
            <FairPlayAuditButton />
          </div>
          <ul className="hero-proof" aria-label="Fair play highlights">
            <li className="hero-proof-chip">
              <Icon name="cpu" size={14} className="hero-proof-icon" />
              <span>Server Rules</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="clock" size={14} className="hero-proof-icon" />
              <span>Server Clocks</span>
            </li>
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="scales" size={14} className="hero-proof-icon" />
              <span>0% Draw Fee</span>
            </li>
          </ul>
        </PageHero>
        <section id="fair-play-rules" aria-labelledby="rules-heading" className="space-y-6">
          <div className="section-head space-y-2">
            <Eyebrow icon="shield-check">Interactive rules check</Eyebrow>
            <h2 id="rules-heading" className="editorial-title">
              Same board. Same rules
            </h2>
          </div>

          <FairPlayVerifier />
          <FairPlaySafeguards />
        </section>
        <section data-surface="ink" className="statement-panel relative overflow-hidden border border-line">
          <div className="relative z-10">
            <Eyebrow icon="scales">A clear distinction</Eyebrow>
            <div className="statement-cta">
              <h2 className="poster text-heading-xl">
                Legal moves
                <br />
                Honest play
              </h2>
              <div className="statement-cta-copy">
                <p className="section-lead">
                  Server validation prevents illegal moves while the wager queue excludes same-account, same-IP, direct-referral, and recent-opponent pairings
                </p>
                <p className="text-body">
                  If you ever notice suspicious play or wish to request an in-depth review, note
                  the match identifier and contact support via the Telegram bot chat. Flagged games are
                  reviewed from the move list the server stored for that match.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section id="faq" aria-labelledby="fair-play-faq-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="faq-intro space-y-4">
              <Eyebrow icon="chats-circle">Clear integrity answers</Eyebrow>
              <h2 id="fair-play-faq-heading" className="editorial-title">
                Frequently asked questions on fair play
              </h2>
              <p className="text-body text-fg-muted">
                How server-side move validation, anti-collusion pairing, and tamper-proof clocks protect players
              </p>
            </div>
            <Card>
              <Faq items={FAIR_PLAY_FAQS} groupName="fair-play-faq" />
            </Card>
          </div>
        </section>
        <section className="grid gap-5 border-t border-line pt-8 md:grid-cols-2">
          <Card className="hue-surface hue-surface--quiet flex flex-col items-start gap-3 border border-line" data-hue="coral">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="hue-chip" aria-hidden="true">
                <Icon name="scales" size={16} />
              </span>
              <span className="affect-status-chip hue-badge inline-flex items-center gap-1.5">
                <span className="hue-dot" aria-hidden="true" />
                <span>Match results</span>
              </span>
            </div>
            <h2 className="text-heading-sm font-medium tracking-tight text-fg">
              Understand the outcome
            </h2>
            <p className="text-body-sm text-fg-muted leading-relaxed">
              Checkmate, resignation, timeout, and draw rules determine the result. Wager settlement records in your platform balance; wallet withdrawals are separate.
            </p>
            <ButtonLink href="/wagers" variant="secondary" size="sm" className="mt-auto">
              Read settlement &amp; withdrawals
              <Icon name="arrow-right" size={14} />
            </ButtonLink>
            <p className="text-caption hue-ink font-medium">
              Wager matches involve real money. You can lose your stake. 18+.
            </p>
          </Card>
          <Card className="hue-surface hue-surface--quiet flex flex-col items-start gap-3 border border-line" data-hue="violet">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="hue-chip" aria-hidden="true">
                <Icon name="graduation-cap" size={16} />
              </span>
              <span className="affect-status-chip hue-badge inline-flex items-center gap-1.5">
                <span className="hue-dot" aria-hidden="true" />
                <span>Your next game</span>
              </span>
            </div>
            <h2 className="text-heading-sm font-medium tracking-tight text-fg">
              Play with a clear head
            </h2>
            <p className="text-body-sm text-fg-muted leading-relaxed">
              Set your limits before you join a wager match. If you want to experiment or warm up without a stake, choose Free Coach practice or the Academy.
            </p>
            <ButtonLink href="/academy" variant="secondary" size="sm" className="mt-auto">
              Practise free in the Academy
              <Icon name="arrow-right" size={14} />
            </ButtonLink>
            <p className="text-caption text-fg-muted">
              No stake for Free Coach practice. Choose it inside the Mini App.
            </p>
          </Card>
        </section>
        <RelatedGuides
          heading="More on fair play"
          slugs={["fair-play-in-web3-chess", "chess-cheating-scandals-and-stockfish-telemetry", "elo-xp-progression-guide"]}
        />
        <PageFinalCta location="fair_play_final" title="Same board. Same rules. Your move" body="The server validates every move and keeps both clocks — try a free game and see it for yourself" secondaryHref="/wagers" secondaryLabel="Read settlement rules" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
