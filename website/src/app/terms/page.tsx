import { QrDock } from "@/components/QrDock";
import { Eyebrow } from "@/components/ui/Badge";
import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { SITE, SETTLEMENT, telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { Icon, type IconName } from "@/icons";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";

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

const JUMP_LINKS: readonly { href: string; label: string; icon: IconName }[] = [
  { href: "#eligibility", label: "Eligibility", icon: "scales" },
  { href: "#fair-play", label: "Fair Play", icon: "shield-check" },
  { href: "#wagers", label: "Wagers", icon: "coins" },
  { href: "#withdrawals", label: "Withdrawals", icon: "wallet" },
  { href: "#responsible", label: "Responsible Play", icon: "info" },
  { href: "#support", label: "Support", icon: "chats-circle" },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen text-fg">
      <Nav />

      <main id="main" className="shell-wide page-flow">
        <div className="min-w-0 max-w-4xl space-y-8">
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
            Last updated: December 2026
          </span>
        </div>

        {/* Header */}
        <section className="legal-page-heading min-w-0">
          <div className="min-w-0 space-y-4">
            <div className="flex items-center gap-3">
              <DuotoneIcon name="scales" tone="accent" size="md" />
              <Eyebrow icon="scales">Legal Protocol</Eyebrow>
            </div>
            <h1 className="poster page-title text-fg">Terms of Service</h1>
            <p className="hero-lead text-body sm:text-lead text-fg-muted">
              Rules, wager conditions, and eligibility requirements for Web3Chess via Telegram or web
            </p>
            <div className="legal-summary">
              <div className="flex items-start gap-2.5 text-caption" data-hue="coral">
                <span className="hue-chip shrink-0" aria-hidden="true">
                  <Icon name="scales" size={16} />
                </span>
                <div>
                  <strong className="block text-fg">18+ Optional Stakes</strong>
                  <span className="text-fg-muted">Free Coach is open to all</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-caption" data-hue="emerald">
                <span className="hue-chip shrink-0" aria-hidden="true">
                  <Icon name="trophy" size={16} />
                </span>
                <div>
                  <strong className="block text-fg">{SETTLEMENT.winnerPercent}% Winner Pot</strong>
                  <span className="text-fg-muted">0% fee on drawn games</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-caption" data-hue="emerald">
                <span className="hue-chip shrink-0" aria-hidden="true">
                  <Icon name="shield-check" size={16} />
                </span>
                <div>
                  <strong className="block text-fg">Own Moves Only</strong>
                  <span className="text-fg-muted">Zero engines or outside aid</span>
                </div>
              </div>
            </div>
            <nav aria-label="Terms sections" className="legal-jump-rail pt-1">
              {JUMP_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill border border-line bg-surface px-3.5 text-caption font-medium text-fg transition-colors hover:border-mint-border hover:text-fg-win"
                >
                  <Icon name={item.icon} size={14} className="shrink-0 text-fg-win" />
                  <span>{item.label}</span>
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* Content Card */}
        <Card className="legal-copy space-y-6 border border-line text-body text-fg-muted">
          <section id="eligibility" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="scales" tone="neutral" size="sm" />
              <span>1. ELIGIBILITY &amp; AGE REQUIREMENTS</span>
            </h2>
            <p>
              Free Coach practice and tactical puzzles do not require a stake.
              You must be at least 18 years of age (or the higher legal age in
              your jurisdiction) to enter a USDT wager match. Availability
              depends on local rules and in-app eligibility requirements.
            </p>
          </section>

          <section id="fair-play" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="shield-check" tone="accent" size="sm" />
              <span>2. FAIR PLAY</span>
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
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="coins" tone="accent" size="sm" />
              <span>3. WAGERS &amp; SETTLEMENT RULES</span>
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
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="wallet" tone="neutral" size="sm" />
              <span>4. PLATFORM BALANCE &amp; WITHDRAWALS</span>
            </h2>
            <p>
              Eligible USDT deposits are credited to your in-app platform
              balance when the required token, network, and account reference
              are verified. Web3Chess is not a bank or self-custody wallet. To
              send funds to your personal TON wallet, request a withdrawal and
              complete the bot-chat confirmation. Some requests require review;
              processing and network timing can vary.
            </p>
          </section>

          <section id="responsible" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="info" tone="neutral" size="sm" />
              <span>5. RESPONSIBLE GAMING SAFEGUARDS</span>
            </h2>
            <p>
              Wager matches involve real cryptocurrency and you can lose your
              stake. Set a limit before joining, never chase losses, and stop
              when play is no longer enjoyable. Free Coach practice is available
              when you want to play without committing a stake.
            </p>
          </section>

          <section id="support" className="space-y-3 border-t border-line pt-6">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="chats-circle" tone="accent" size="sm" />
              <span>6. SUPPORT, DISPUTES &amp; CONTACT</span>
            </h2>
            <p>
              For account questions, withdrawal checks, or match-fairness reviews
              (include your Match ID), contact support directly through the official
              Telegram bot. Never share wallet seed phrases or private keys with anyone.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={telegramLink(WEBSITE_CAMPAIGNS.footer)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-mint-border bg-mint-tint px-4 text-caption font-semibold text-fg-win transition-colors hover:border-line-strong"
              >
                <Icon name="telegram-logo" size={16} />
                <span>Telegram Support Bot</span>
              </a>
              <a
                href={SITE.telegramChat}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 text-caption font-medium text-fg transition-colors hover:border-line-strong"
              >
                <Icon name="chats-circle" size={16} />
                <span>Community Chat</span>
              </a>
              <Link
                href="/fair-play"
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 text-caption font-medium text-fg transition-colors hover:border-line-strong"
              >
                <Icon name="shield-check" size={16} />
                <span>Fair Play Guide</span>
              </Link>
              <Link
                href="/privacy"
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 text-caption font-medium text-fg transition-colors hover:border-line-strong"
              >
                <Icon name="lock" size={16} />
                <span>Privacy Policy</span>
              </Link>
            </div>
          </section>
        </Card>
        </div>
      </main>

      <Footer />
      <QrDock />
    </div>
  );
}
