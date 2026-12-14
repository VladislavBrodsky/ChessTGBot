import { Eyebrow } from "@/components/ui/Badge";
import { FairPlayVerifier } from "@/components/FairPlayVerifier";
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
import { DotPattern } from "@/components/magicui/dot-pattern";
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
          title={
            <>
              Fair play &amp;
              <br />
              anti-cheat rules
            </>
          }
          lead="Great chess needs clear rules, tamper-proof clocks, and honest opponents. The server validates every move and keeps both clocks, so no client can force an illegal position."
          visual={<ChessSculpture variant="fairPlay" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" pulsating trackingLocation="fair_play_hero" />
            <FairPlayAuditButton />
            <ButtonLink href="#fair-play-rules" variant="ghost">
              Read the essentials
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
        </PageHero>
        <section id="fair-play-rules" aria-labelledby="rules-heading">
          <div className="section-index">
            <span>01 / The essentials</span>
            <span>Fair play starts with you</span>
          </div>
          <h2 id="rules-heading" className="editorial-title mb-6">
            Same board. Same rules
          </h2>

          <FairPlayVerifier />
        </section>
        <section data-surface="ink" className="statement-panel relative overflow-hidden border border-line">
          <DotPattern width={20} height={20} cr={1} className="opacity-15" />
          <div className="relative z-10">
            <Eyebrow>A clear distinction</Eyebrow>
            <div className="statement-cta">
              <h2 className="poster text-heading-xl">
                Legal moves
                <br />
                Honest play
              </h2>
              <div className="statement-cta-copy">
                <p className="section-lead">
                  Deterministic server validation prevents illegal moves, while wager matchmaking
                  refuses to pair accounts on the same IP address, referral-linked accounts, and recent
                  opponents. Engine assistance is banned in every real match, with or without a stake.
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
          <div className="section-index">
            <span>02 / Integrity FAQs</span>
            <span>Anti-cheat, clocks &amp; disputes</span>
          </div>
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="space-y-4">
              <span className="eyebrow">Clear integrity answers</span>
              <h2 id="fair-play-faq-heading" className="editorial-title">
                Frequently asked questions on fair play
              </h2>
              <p className="text-body text-fg-muted">
                How server-side move validation, anti-collusion pairing, and tamper-proof clocks protect players.
              </p>
            </div>
            <Card className="bento-canopy">
              <Faq items={FAIR_PLAY_FAQS} groupName="fair-play-faq" />
            </Card>
          </div>
        </section>
        <section className="grid gap-8 border-t border-line pt-8 md:grid-cols-2">
          <div className="flex flex-col items-start gap-3">
            <span className="eyebrow">Match results</span>
            <h2 className="text-heading-sm font-medium tracking-tight text-fg">
              Understand the outcome
            </h2>
            <p className="text-body-sm text-fg-muted leading-relaxed">
              Checkmate, resignation, timeout, and draw rules determine the result. Wager settlement records in your platform balance; wallet withdrawals are separate.
            </p>
            <ButtonLink href="/wagers" variant="secondary" size="sm">
              Read settlement &amp; withdrawals
              <Icon name="arrow-right" size={14} />
            </ButtonLink>
            <p className="text-caption text-fg-muted">
              Wager matches involve real money. You can lose your stake. 18+.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3">
            <span className="eyebrow">Your next game</span>
            <h2 className="text-heading-sm font-medium tracking-tight text-fg">
              Play with a clear head
            </h2>
            <p className="text-body-sm text-fg-muted leading-relaxed">
              Set your limits before you join a wager match. If you want to experiment or warm up without a stake, choose Free Coach practice or the Academy.
            </p>
            <ButtonLink href="/academy" variant="secondary" size="sm">
              Practise free in the Academy
              <Icon name="arrow-right" size={14} />
            </ButtonLink>
            <p className="text-caption text-fg-muted">
              No stake for Free Coach practice. Choose it inside the Mini App.
            </p>
          </div>
        </section>
        <RelatedGuides
          heading="More on fair play"
          slugs={["fair-play-in-web3-chess", "chess-cheating-scandals-and-stockfish-telemetry", "elo-xp-progression-guide"]}
        />
        <PageFinalCta location="fair_play_final" title="Same board. Same rules. Your move" body="The server validates every move and keeps both clocks. Try a free game and see it for yourself." secondaryHref="/wagers" secondaryLabel="Read settlement rules" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
