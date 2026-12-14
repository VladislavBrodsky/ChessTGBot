import { QrDock } from "@/components/QrDock";
import { Eyebrow } from "@/components/ui/Badge";
import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MobileCta } from "@/components/MobileCta";
import { SITE, SETTLEMENT } from "@/lib/config";
import { Icon } from "@/icons";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { DotPattern } from "@/components/magicui/dot-pattern";

export const metadata: Metadata = {
  alternates: { canonical: `${SITE.url}/terms` },
  title: "Terms of Service",
  description:
    "Terms and conditions for playing rated chess matches and participating in wager pools on Web3Chess.",
  openGraph: {
    title: "Terms of Service · Web3Chess",
    description: "Rules, wager conditions, and eligibility for Web3Chess.",
    url: `${SITE.url}/terms`,
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-canvas text-fg">
      <Nav />

      <main id="main" className="shell-prose page-flow space-y-12 py-8 md:py-14">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 py-2 text-caption text-fg transition-colors hover:border-line-strong"
          >
            <Icon name="arrow-left" size={14} className="flip-rtl" />
            <span>Back to Home</span>
          </Link>
          <span className="text-caption text-fg-muted">
            Last updated: October 2026
          </span>
        </div>

        {/* Header */}
        <section className="legal-page-heading bento-canopy relative overflow-hidden rounded-card border border-line bg-surface p-6 sm:p-8">
          <DotPattern width={18} height={18} cr={1} className="opacity-35" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-center gap-3 sm:justify-start">
              <DuotoneIcon name="scales" tone="accent" size="md" />
              <Eyebrow>Legal Protocol</Eyebrow>
            </div>
            <h1 className="poster text-heading-xl text-fg">Terms of Service</h1>
            <p className="text-body sm:text-lead text-fg-muted">
              By accessing Web3Chess via the Telegram Mini App or web interface,
              you agree to comply with these terms.
            </p>
            <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
              <div className="rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption">
                <strong className="block text-fg">18+ Optional Stakes</strong>
                <span className="text-fg-muted">Free Coach is open to all</span>
              </div>
              <div className="rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption">
                <strong className="block text-fg">{SETTLEMENT.winnerPercent}% Winner Pot</strong>
                <span className="text-fg-muted">0% fee on drawn games</span>
              </div>
              <div className="rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption">
                <strong className="block text-fg">Own Moves Only</strong>
                <span className="text-fg-muted">Zero engines or outside aid</span>
              </div>
            </div>
            <nav aria-label="Terms sections" className="flex flex-wrap gap-1.5 pt-1">
              {[
                { href: "#eligibility", label: "Eligibility" },
                { href: "#fair-play", label: "Fair Play" },
                { href: "#wagers", label: "Wagers" },
                { href: "#withdrawals", label: "Withdrawals" },
                { href: "#responsible", label: "Responsible Play" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-inset px-3.5 text-caption font-medium text-fg-muted hover:text-fg"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* Content Card */}
        <Card className="legal-copy space-y-6 border border-line text-body text-fg-muted">
          <section id="eligibility" className="space-y-3">
            <h2 className="text-fg">
              1. ELIGIBILITY &amp; AGE REQUIREMENTS
            </h2>
            <p>
              Free Coach practice and tactical puzzles do not require a stake.
              You must be at least 18 years of age (or the higher legal age in
              your jurisdiction) to enter a USDT wager match. Availability
              depends on local rules and in-app eligibility requirements.
            </p>
          </section>

          <section id="fair-play" className="space-y-3">
            <h2 className="text-fg">
              2. FAIR PLAY
            </h2>
            <p>
              Make your own moves during player matches. Chess engines, outside
              analysis, another person choosing moves, and account manipulation
              are not permitted. The server validates legal moves and maintains
              the match state; legal-move validation alone cannot detect every
              kind of outside assistance. Suspected violations may be reviewed
              under the current in-app match rules.
            </p>
          </section>

          <section id="wagers" className="space-y-3">
            <h2 className="text-fg">
              3. WAGERS &amp; SETTLEMENT RULES
            </h2>
            <p>
              In a USDT wager match, both players commit equal stakes from
              their platform balances. For a decided match, the winner is
              credited {SETTLEMENT.winnerPercent}% of the combined pot to their
              platform balance. The remaining split is{" "}
              {SETTLEMENT.platformFeePercent}% platform fee and{" "}
              {SETTLEMENT.referralFeePercent}% referral allocation. Draws,
              disconnections, reviews, and other outcomes follow the current
              in-app match rules. A balance credit is not an on-chain transfer.
            </p>
          </section>

          <section id="withdrawals" className="space-y-3">
            <h2 className="text-fg">
              4. PLATFORM BALANCE &amp; WITHDRAWALS
            </h2>
            <p>
              Eligible USDT deposits are credited to your in-app platform
              balance when the required token, network, and account reference
              are verified. Web3Chess is not a bank or self-custody wallet. To
              send funds to your personal GRAM wallet, request a withdrawal and
              complete the bot-chat confirmation. Some requests require review;
              processing and network timing can vary.
            </p>
          </section>

          <section id="responsible" className="space-y-3">
            <h2 className="text-fg">
              5. RESPONSIBLE GAMING SAFEGUARDS
            </h2>
            <p>
              Wager matches involve real cryptocurrency and you can lose your
              stake. Set a limit before joining, never chase losses, and stop
              when play is no longer enjoyable. Free Coach practice is available
              when you want to play without committing a stake.
            </p>
          </section>
        </Card>
      </main>

      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
