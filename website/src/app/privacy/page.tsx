import { QrDock } from "@/components/QrDock";
import { Eyebrow } from "@/components/ui/Badge";
import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { SITE, telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { Icon, type IconName } from "@/icons";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";

export const metadata: Metadata = {
  alternates: { canonical: `${SITE.url}/privacy` },
  title: "Privacy Policy",
  description:
    "How Web3Chess handles data privacy, Telegram WebApp authentication, and TON wallet routing.",
  openGraph: {
    title: "Privacy Policy · Web3Chess",
    description:
      "Data handling, telemetry protection, and privacy standards on Web3Chess.",
    url: `${SITE.url}/privacy`,
  },
};

const JUMP_LINKS: readonly { href: string; label: string; icon: IconName }[] = [
  { href: "#telegram-data", label: "Telegram Auth", icon: "telegram-logo" },
  { href: "#wallet-records", label: "Wallets", icon: "wallet" },
  { href: "#game-data", label: "Game Data", icon: "strategy" },
  { href: "#storage-tracking", label: "Cookies & Analytics", icon: "lock" },
  { href: "#support", label: "Support", icon: "chats-circle" },
];

export default function PrivacyPage() {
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
              <DuotoneIcon name="shield-check" tone="accent" size="md" />
              <Eyebrow icon="shield-check">Data Protection</Eyebrow>
            </div>
            <h1 className="poster page-title text-fg">Privacy Policy</h1>
            <p className="hero-lead text-body sm:text-lead text-fg-muted">
              Account, game, wallet, and device information used to run Web3Chess — zero third-party ad trackers
            </p>
            <div className="legal-summary">
              <div className="flex items-start gap-2.5 text-caption" data-hue="emerald">
                <span className="hue-chip shrink-0" aria-hidden="true">
                  <Icon name="shield-check" size={16} />
                </span>
                <div>
                  <strong className="block text-fg">Zero Ad Trackers</strong>
                  <span className="text-fg-muted">No data brokers or ad pixels</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-caption" data-hue="violet">
                <span className="hue-chip shrink-0" aria-hidden="true">
                  <Icon name="lock" size={16} />
                </span>
                <div>
                  <strong className="block text-fg">No Seed Phrases</strong>
                  <span className="text-fg-muted">Never requested by Web3Chess</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-caption" data-hue="sapphire">
                <span className="hue-chip shrink-0" aria-hidden="true">
                  <Icon name="telegram-logo" size={16} />
                </span>
                <div>
                  <strong className="block text-fg">Telegram Auth</strong>
                  <span className="text-fg-muted">Signed login only, no passwords</span>
                </div>
              </div>
            </div>
            <nav aria-label="Privacy sections" className="legal-jump-rail pt-1">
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
          <section id="telegram-data" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="telegram-logo" tone="neutral" size="sm" />
              <span>1. TELEGRAM DATA &amp; AUTHENTICATION</span>
            </h2>
            <p>
              Telegram authentication provides a signed account identifier and
              profile details such as your display name, username, language, and
              available profile photo. The app uses these to sign you in and
              display your account. We do not ask for your Telegram password,
              contacts, or private messages.
            </p>
          </section>

          <section id="wallet-records" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="wallet" tone="neutral" size="sm" />
              <span>2. WALLET ADDRESSES &amp; TRANSACTION RECORDS</span>
            </h2>
            <p>
              We record public wallet addresses and deposit, balance, and
              withdrawal transaction details to route and reconcile funds.
              Web3Chess does not ask for your wallet private key, seed phrase,
              or external wallet password. A platform balance is separate from
              assets held in your personal wallet.
            </p>
          </section>

          <section id="game-data" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="strategy" tone="neutral" size="sm" />
              <span>3. GAME DATA &amp; ABUSE PREVENTION</span>
            </h2>
            <p>
              Match moves, results, clocks, and connection events are used to
              run games, calculate ratings, and show history and leaderboards.
              We may also retain limited security signals, including a hashed
              sign-up IP signal, to detect referral abuse and protect accounts.
              Server-side move validation does not prove that every opponent is
              playing without outside assistance.
            </p>
          </section>

          <section id="storage-tracking" className="space-y-3">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="lock" tone="neutral" size="sm" />
              <span>4. STORAGE &amp; THIRD-PARTY TRACKING</span>
            </h2>
            <p>
              Browser storage remembers interface preferences and, for web
              sign-in, Telegram authentication data needed to keep your session
              working. You can clear local browser data or sign out to remove
              stored web authentication from that device. We do not deploy
              third-party advertising trackers or sell player data to data
              brokers.
            </p>
            <p>
              This website uses Google Analytics to count visits and see which
              pages and buttons people use. The analytics script is served from
              our own domain, and advertising features are turned off. In the
              EEA, the UK and Switzerland, analytics cookies are off by default
              and Google receives only cookieless, aggregated signals. Elsewhere,
              Google Analytics sets the <code>_ga</code> cookies to tell visits
              apart. We also set a <code>w3c_cc</code> cookie holding only your
              two-letter country code, used to apply those defaults. To find
              your country we look up your IP address in{" "}
              <a href="https://db-ip.com" className="underline">
                IP Geolocation by DB-IP
              </a>{" "}
              on our own server; your IP address is not stored. You can block or
              delete these cookies in your browser settings at any time.
            </p>
          </section>

          <section id="support" className="space-y-3 border-t border-line pt-6">
            <h2 className="flex items-center gap-2.5 text-heading-sm font-semibold text-fg">
              <DuotoneIcon name="chats-circle" tone="accent" size="sm" />
              <span>5. SUPPORT &amp; DATA REQUESTS</span>
            </h2>
            <p>
              To request information about your account data or ask privacy
              questions, message us through the official Telegram bot. We will
              never ask for your wallet seed phrase, private key, or Telegram password.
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
                href="/terms"
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 text-caption font-medium text-fg transition-colors hover:border-line-strong"
              >
                <Icon name="scales" size={16} />
                <span>Terms of Service</span>
              </Link>
              <Link
                href="/fair-play"
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 text-caption font-medium text-fg transition-colors hover:border-line-strong"
              >
                <Icon name="shield-check" size={16} />
                <span>Fair Play Guide</span>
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
