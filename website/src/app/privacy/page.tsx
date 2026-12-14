import { QrDock } from "@/components/QrDock";
import { Eyebrow } from "@/components/ui/Badge";
import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MobileCta } from "@/components/MobileCta";
import { SITE } from "@/lib/config";
import { Icon } from "@/icons";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { DotPattern } from "@/components/magicui/dot-pattern";

export const metadata: Metadata = {
  alternates: { canonical: `${SITE.url}/privacy` },
  title: "Privacy Policy",
  description:
    "How Web3Chess handles data privacy, Telegram WebApp authentication, and GRAM wallet routing.",
  openGraph: {
    title: "Privacy Policy · Web3Chess",
    description:
      "Data handling, telemetry protection, and privacy standards on Web3Chess.",
    url: `${SITE.url}/privacy`,
  },
};

export default function PrivacyPage() {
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
            Last updated: November 2026
          </span>
        </div>

        {/* Header */}
        <section className="legal-page-heading bento-canopy relative overflow-hidden rounded-card border border-line bg-surface p-6 sm:p-8">
          <DotPattern width={18} height={18} cr={1} className="opacity-35" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-center gap-3 sm:justify-start">
              <DuotoneIcon name="shield-check" tone="accent" size="md" />
              <Eyebrow>Data Protection</Eyebrow>
            </div>
            <h1 className="poster text-heading-xl text-fg">Privacy Policy</h1>
            <p className="text-body sm:text-lead text-fg-muted">
              This page explains the account, game, wallet, and device information
              used to run Web3Chess. The website does not use third-party ad trackers.
            </p>
            <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
              <div className="rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption">
                <strong className="block text-fg">Zero Ad Trackers</strong>
                <span className="text-fg-muted">No data brokers or ad pixels</span>
              </div>
              <div className="rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption">
                <strong className="block text-fg">No Seed Phrases</strong>
                <span className="text-fg-muted">Never requested by Web3Chess</span>
              </div>
              <div className="rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption">
                <strong className="block text-fg">Telegram Auth</strong>
                <span className="text-fg-muted">Signed login only, no passwords</span>
              </div>
            </div>
            <nav aria-label="Privacy sections" className="flex flex-wrap gap-1.5 pt-1">
              {[
                { href: "#telegram-data", label: "Telegram Auth" },
                { href: "#wallet-records", label: "Wallets" },
                { href: "#game-data", label: "Game Data" },
                { href: "#storage-tracking", label: "Cookies & Analytics" },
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
          <section id="telegram-data" className="space-y-3">
            <h2 className="text-fg">
              1. TELEGRAM DATA &amp; AUTHENTICATION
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
            <h2 className="text-fg">
              2. WALLET ADDRESSES &amp; TRANSACTION RECORDS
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
            <h2 className="text-fg">
              3. GAME DATA &amp; ABUSE PREVENTION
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
            <h2 className="text-fg">
              4. STORAGE &amp; THIRD-PARTY TRACKING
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
        </Card>
      </main>

      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
