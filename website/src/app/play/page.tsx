import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { PlayButton } from "@/components/PlayButton";
import { BrowserPlayLink } from "@/components/BrowserPlayLink";
import { Footer } from "@/components/Footer";
import { PlayCardsGrid } from "@/components/PlayCardsGrid";
import { Card } from "@/components/ui/Card";
import { Badge, Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/icons";
import { qrSvg } from "@/lib/qr";
import { telegramLink, SITE, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { pageMetadata, jsonLd, softwareApplicationData, breadcrumbData, faqData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { Faq } from "@/components/Faq";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { InstantDuelInvite } from "@/components/home/InstantDuelInvite";
import { PLAY_FAQS } from "@/content/subpages";

export const metadata: Metadata = pageMetadata(
  "Play Chess Online: Telegram Bot & Web Arena",
  "Open the Web3Chess chess bot in Telegram or play in your browser. Practice free with Free Coach, solve 100 tactics levels, and learn the USDT match rules.",
  "/play",
  [
    "telegram chess bot",
    "play chess in telegram",
    "telegram chess mini app",
    "play chess online telegram",
    "chess bot telegram",
    "web3 chess app",
    "crypto chess bot",
    "play chess online",
  ],
);

export default async function PlayPage() {
  const svg = await qrSvg(telegramLink(WEBSITE_CAMPAIGNS.play));
  return (
    <div>
      <Nav />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@graph": [
              breadcrumbData([
                { name: "Home", path: "" },
                { name: "Play Chess Online", path: "/play" },
              ]),
              softwareApplicationData(),
              faqData(PLAY_FAQS),
            ],
          }),
        }}
      />
      <main id="main" className="shell-wide page-flow">
          <div className="play-launch-intro">
            <Badge tone="accent" icon="telegram-logo">Instant Launch · Zero Downloads</Badge>
            <h1 className="poster page-title text-fg">Play chess online</h1>
            <p className="hero-lead max-w-[54ch] text-fg-muted">
              Launch inside Telegram or on desktop with Free Coach, 100 tactics puzzles, and optional USDT matches
            </p>
            <ul className="hero-proof play-hero-proof" aria-label="Key platform benefits">
              <li className="hero-proof-chip">
                <Icon name="telegram-logo" size={14} className="hero-proof-icon" />
                <span>No Download</span>
              </li>
              <li className="hero-proof-chip">
                <Icon name="cpu" size={14} className="hero-proof-icon" />
                <span>Free Coach AI</span>
              </li>
              <li className="hero-proof-chip" data-accent="true">
                <Icon name="trophy" size={14} className="hero-proof-icon" />
                <span>95% Winner Pot</span>
              </li>
            </ul>
          </div>

          <PlayCardsGrid
            telegramCard={
              <Card
                variant="elevated"
                data-hue="sapphire"
                className="hue-surface hue-surface--quiet relative flex flex-col justify-between overflow-hidden border-mint-border"
              >
                <div className="relative z-10 flex w-full flex-1 flex-col items-start">
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="hue-chip" aria-hidden="true">
                      <Icon name="telegram-logo" size={18} />
                    </span>
                    <Badge tone="accent" className="hue-badge">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="hue-dot" aria-hidden="true" />
                        <span>Recommended</span>
                      </span>
                    </Badge>
                  </div>
                  <h2 className="mt-5 text-heading-sm font-semibold tracking-tight text-fg">Telegram Chess Bot &amp; Mini App</h2>
                  <p className="mt-2 text-body-sm text-fg-muted">
                    Open the Mini App with your Telegram profile. Zero passwords, instant matchmaking alerts, and no app store download.
                  </p>

                  <ul className="play-checks">
                    <li><Icon name="check" size={14} /><span>One-tap launch with Telegram profile</span></li>
                    <li><Icon name="check" size={14} /><span>USDT deposit and bot-confirmed withdrawal rails</span></li>
                    <li><Icon name="check" size={14} /><span>Push notification when a rival is paired</span></li>
                  </ul>
                  <div className="mt-auto w-full space-y-2.5 pt-2">
                    <PlayButton size="lg" startapp="arena" label="Open in Telegram" className="w-full" trackingLocation="play_arena_card" />
                    <div className="flex justify-center md:hidden">
                      <CopyLinkButton href={telegramLink(WEBSITE_CAMPAIGNS.qr)} label="Copy bot link" />
                    </div>
                  </div>
                </div>
              </Card>
            }
            browserCard={
              <Card
                data-hue="violet"
                className="hue-surface hue-surface--quiet relative flex flex-col justify-between overflow-hidden"
              >
                <div className="relative z-10 flex w-full flex-1 flex-col items-start">
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="hue-chip" aria-hidden="true">
                      <Icon name="globe" size={18} />
                    </span>
                    <Badge tone="outline" className="hue-badge">Desktop Web</Badge>
                  </div>
                  <h2 className="mt-5 text-heading-sm font-semibold tracking-tight text-fg">In your browser</h2>
                  <p className="mt-2 text-body-sm text-fg-muted">
                    More room for the board on desktop monitors. Sign in via Telegram to sync your rating, pieces, and game history.
                  </p>

                  <ul className="play-checks">
                    <li><Icon name="check" size={14} /><span>Expanded widescreen board layout</span></li>
                    <li><Icon name="check" size={14} /><span>Post-game move review</span></li>
                    <li><Icon name="check" size={14} /><span>Synchronized cloud profile state</span></li>
                  </ul>
                  <div className="mt-auto w-full pt-2">
                    <BrowserPlayLink href={`${SITE.appUrl}/en/login`} trackingLocation="play_browser_card" size="lg" />
                  </div>
                </div>
              </Card>
            }
          />

          {/* Unified Cross-Platform Account Strip */}
          <Card className="border border-line">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <Eyebrow icon="globe">One account everywhere</Eyebrow>
              <span className="font-mono text-overline font-semibold text-fg-muted">Telegram · Desktop Web</span>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { hue: "sapphire" as const, icon: "users-three" as const, title: "Shared ELO & Profile", note: "One Telegram identity across mobile and desktop" },
                { hue: "violet" as const, icon: "graduation-cap" as const, title: "100 Free Levels & Coach", note: "Unlimited puzzles and AI practice with zero risk" },
                { hue: "emerald" as const, icon: "wallet" as const, title: "Unified TON Balance", note: "Single in-app USDT balance and match history" },
                { hue: "emerald" as const, icon: "shield-check" as const, title: "Server-Validated Clocks", note: "Same FIDE rules engine on every screen" },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" data-hue={item.hue}>
                  <span className="hue-chip shrink-0" aria-hidden="true">
                    <Icon name={item.icon} size={16} />
                  </span>
                  <div className="min-w-0">
                    <strong className="block text-body-sm font-semibold text-fg">{item.title}</strong>
                    <span className="text-caption text-fg-muted">{item.note}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* Desktop Mobile Bridge / QR Dock */}
          <Card
            data-hue="sapphire"
            className="hue-surface hue-surface--quiet hidden items-center justify-between gap-6 md:flex"
          >
            <div className="flex items-center gap-5">
              <div className="shrink-0 rounded-media bg-white p-2.5 border border-line">
                <div className="size-24 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="QR code that opens Web3Chess in Telegram" />
              </div>
              <div>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h2 className="text-title text-fg">Take the board with you</h2>
                  <Badge tone="accent" className="hue-badge">Instant mobile handoff</Badge>
                </div>
                <p className="max-w-[44ch] text-body-sm text-fg-muted">
                  Scan with your phone camera to launch Web3Chess in Telegram. No login required.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-caption text-fg-muted">
              <div className="hidden text-right lg:block">
                <span className="block font-semibold text-fg">iOS &amp; Android</span>
                <span className="text-caption">Telegram Bot API 8.0+</span>
              </div>
              <CopyLinkButton href={telegramLink(WEBSITE_CAMPAIGNS.play)} />
            </div>
          </Card>

          {/* 1-Tap Viral Telegram Duel Share Studio */}
          <InstantDuelInvite />

          {/* Trust & Safe Space Guarantees */}
          <div className="grid grid-cols-1 divide-y divide-line border-y border-line text-caption sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center justify-center gap-2.5 py-4 font-medium text-fg" data-hue="emerald">
              <span className="hue-chip" aria-hidden="true">
                <Icon name="shield-check" size={16} />
              </span>
              <span>Stakes Locked at Match Start</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 py-4 font-medium text-fg" data-hue="sapphire">
              <span className="hue-chip" aria-hidden="true">
                <Icon name="lightning" size={16} />
              </span>
              <span>Bot-Confirmed Withdrawals</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 py-4 font-medium text-fg" data-hue="violet">
              <span className="hue-chip" aria-hidden="true">
                <Icon name="cpu" size={16} />
              </span>
              <span>Server Move Validation</span>
            </div>
          </div>

          {/* Frequently Asked Questions */}
          <section id="faq" aria-labelledby="play-faq-heading" className="pt-4">
            <div className="section-head mb-6 space-y-2">
              <Eyebrow icon="chats-circle">Launch &amp; setup</Eyebrow>
              <h2 id="play-faq-heading" className="editorial-title">Play &amp; matchmaking FAQs</h2>
            </div>
            <Card>
              <Faq items={PLAY_FAQS} groupName="play-faq" compact />
            </Card>
          </section>

          <p className="max-w-[65ch] text-caption text-fg-muted">
            Free Coach practice and tactics puzzles are 100% free with unlimited games. Real-money matches use optional USDT stakes. Wager matches are 18+ where available; play responsibly.
          </p>
          <RelatedGuides
            heading="New to chess in Telegram?"
            slugs={["why-telegram-mini-apps-for-chess", "the-future-of-chess-in-the-telegram-ecosystem", "free-ai-chess-practice-three-game-threat-drill"]}
          />
      </main>
      <Footer />
    </div>
  );
}
