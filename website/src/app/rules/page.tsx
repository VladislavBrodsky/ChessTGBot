import { DetailCard, DetailGrid } from "@/components/ui/DetailCard";
import { PieceMovementExplorer } from "@/components/PieceMovementExplorer";
import { OutcomeRulesExplorer } from "@/components/OutcomeRulesExplorer";
import { TimeControlsCard } from "@/components/TimeControlsCard";
import { Faq } from "@/components/Faq";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PlayButton } from "@/components/PlayButton";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PageHero } from "@/components/PageHero";
import { HeroBoardArt } from "@/components/HeroBoardArt";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PageFinalCta } from "@/components/PageFinalCta";
import { Icon } from "@/icons";
import { pageMetadata, jsonLd, breadcrumbData, faqData, howToData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { RULES_FAQS } from "@/content/subpages";

export const metadata = pageMetadata(
  "Chess Rules for Beginners: Step-by-Step Guide",
  "Learn how to play chess step by step. Complete beginner rules: piece movements, castling, en passant, checkmate, stalemate, and chess clocks.",
  "/rules",
  [
    "chess rules for beginners",
    "how to play chess step by step",
    "how does checkmate work",
    "how does a chess clock work",
    "what is a draw in chess",
    "how does stalemate work in chess",
    "how to castle in chess",
    "en passant explained simply",
    "chess time controls explained",
    "what happens when chess clock runs out",
  ],
);

const rulesFaqs = RULES_FAQS;

export default function RulesPage() {
  return (
    <div>
      <Nav />
      <main id="main" className="shell-wide page-flow">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": [
                breadcrumbData([
                  { name: "Home", path: "" },
                  { name: "Chess Rules Guide", path: "/rules" },
                ]),
                faqData(rulesFaqs),
                howToData({
                  name: "How to Play Chess Step by Step",
                  description:
                    "Official rules of chess for beginners: piece movement, special rules, checkmate, and clocks.",
                  steps: [
                    {
                      name: "Learn the Board & Piece Movements",
                      text: "Set up the 64-square board with light square in the bottom right corner. Understand how pawns, knights, bishops, rooks, queens, and kings move.",
                    },
                    {
                      name: "Master Special Rules",
                      text: "Learn castling for king safety, en passant pawn captures, and pawn promotion upon reaching the 8th rank.",
                    },
                    {
                      name: "Understand Checkmate vs Stalemate",
                      text: "Deliver checkmate by trapping the enemy king. Avoid stalemate when you have a winning material advantage.",
                    },
                    {
                      name: "Play with Clocks and Time Controls",
                      text: "Choose a flat clock of 1 to 60 minutes per side, such as 1 min Bullet, 3 min Blitz, or 10 min Rapid. There is no increment, and the server keeps the time.",
                    },
                  ],
                }),
              ],
            }),
          }}
        />

        <PageHero
          variant="editorial"
          eyebrow="Official FIDE Rules"
          icon="book-open-text"
          title="Chess rules for beginners"
          lead="Learn chess step by step: piece movements, castling, en passant, checkmate, stalemate, and how clocks work"
          visual={<HeroBoardArt variant="rules" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" label="Practise free in Telegram" trackingLocation="rules_hero" />
            <ButtonLink href="/academy" variant="ghost">
              Solve beginner puzzles
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <ul className="hero-proof" aria-label="Rules guide highlights">
            <li className="hero-proof-chip">
              <Icon name="book-open-text" size={14} className="hero-proof-icon" />
              <span>Free Guide</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="check-circle" size={14} className="hero-proof-icon" />
              <span>No Paywalls</span>
            </li>
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="shield-check" size={14} className="hero-proof-icon" />
              <span>FIDE Rules</span>
            </li>
          </ul>
        </PageHero>

        {/* ── Section 1: Piece Movements Step-by-Step ── */}
        <section id="step-by-step" aria-labelledby="movement-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="strategy">Piece movement</Eyebrow>
            <h2 id="movement-heading" className="editorial-title">
              How each chess piece moves
            </h2>
          </div>

          <PieceMovementExplorer />
        </section>

        {/* ── Section 2: Special Moves (Castling & En Passant) ── */}
        <section id="special-moves" aria-labelledby="special-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="lightning">Special moves</Eyebrow>
            <h2 id="special-heading" className="editorial-title">
              How to castle in chess &amp; en passant explained simply
            </h2>
          </div>

          <DetailGrid columns={2} sliderLabel="Special chess rules">
            <DetailCard tone="accent" icon="shield-check" badge="King Safety Move" status="Kingside & Queenside" title="How to Castle in Chess">
              <p>Castling is the only move where you move two pieces in a single turn. The king moves two squares toward a rook, and that rook hops over the king to the adjacent square.</p>
              <ul className="detail-checks">
                <li>
                  <Icon name="check" size={14} />
                  <span>Neither the king nor the castling rook has moved yet.</span>
                </li>
                <li>
                  <Icon name="check" size={14} />
                  <span>All squares between the king and rook are empty.</span>
                </li>
                <li>
                  <Icon name="check" size={14} />
                  <span>The king is not currently in check, and does not cross or land on attacked squares.</span>
                </li>
              </ul>
            </DetailCard>
            <DetailCard icon="lightning" badge="Pawn Rule" status="In Passing" title="En Passant Explained Simply">
              <p>When an enemy pawn moves two squares forward from its starting rank and lands directly beside your pawn on the 5th rank (4th for Black), you can capture it diagonally behind it as if it had only moved one square.</p>
              <ul className="detail-checks">
                <li>
                  <Icon name="check" size={14} />
                  <span>Applies strictly to pawns on the adjacent file.</span>
                </li>
                <li>
                  <Icon name="check" size={14} />
                  <span>Must be played on the immediate next turn, or the right is forfeited.</span>
                </li>
                <li>
                  <Icon name="check" size={14} />
                  <span>Prevents pawns from bypassing enemy control squares untouched.</span>
                </li>
              </ul>
            </DetailCard>
          </DetailGrid>
        </section>

        {/* ── Section 3: Checkmate, Stalemate & Draws ── */}
        <section id="checkmate-stalemate" aria-labelledby="endgame-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="trophy">Match outcomes</Eyebrow>
            <h2 id="endgame-heading" className="editorial-title">
              How checkmate, stalemate &amp; draws work in chess
            </h2>
          </div>

          <OutcomeRulesExplorer />
        </section>

        {/* ── Section 4: Chess Clocks & Time Controls ── */}
        <section id="clocks-time" aria-labelledby="clocks-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="clock">Time controls</Eyebrow>
            <h2 id="clocks-heading" className="editorial-title">
              How chess clocks &amp; time controls work
            </h2>
          </div>

          <TimeControlsCard />
        </section>

        {/* ── Section 5: Frequently Asked Questions ── */}
        <section id="faq" aria-labelledby="rules-faq-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="faq-intro space-y-4">
              <Eyebrow icon="book-open-text">Core chess laws</Eyebrow>
              <h2 id="rules-faq-heading" className="editorial-title">
                Frequently asked chess rules questions
              </h2>
              <p className="text-body text-fg-muted">
                Checkmate, stalemate, castling, en passant, and FIDE clock-flagging rules explained cleanly
              </p>
            </div>
            <Card>
              <Faq items={rulesFaqs} groupName="rules-faq" />
            </Card>
          </div>
        </section>

        <RelatedGuides
          heading="Rules in practice"
          slugs={["what-is-blitz-chess-time-controls-and-rules", "the-5-second-pawn-endgame-rules-every-player-needs", "digital-clock-psychology-flagging-vs-increment-in-online-blitz"]}
        />
        <PageFinalCta location="rules_final" title="Know the rules? Play your first game" body="Practise free against Free Coach and unlock a Mystery Box after three qualifying games" secondaryHref="/academy" secondaryLabel="Solve beginner puzzles" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
