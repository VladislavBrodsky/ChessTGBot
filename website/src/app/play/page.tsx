import Link from "next/link";
import type { Metadata } from "next";
import { PlayButton } from "@/components/PlayButton";
import { Footer } from "@/components/Footer";
import { ChessSculpture } from "@/components/ChessSculpture";
import { PageHero } from "@/components/PageHero";
import { Logo } from "@/components/Logo";
import { buttonClass } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { MetaLine } from "@/components/ui/MetaLine";
import { BorderBeam } from "@/components/magicui/border-beam";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { Icon } from "@/icons";
import { qrSvg } from "@/lib/qr";
import { telegramLink, SITE, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { BRAND } from "@/lib/brand";
import { pageMetadata, jsonLd, softwareApplicationData, breadcrumbData, faqData } from "@/lib/seo";
import { RelatedGuides } from "@/components/RelatedGuides";
import { Faq } from "@/components/Faq";
import { CopyLinkButton } from "@/components/CopyLinkButton";

const PLAY_FAQS = [
  {
    question: "How do I start playing chess inside Telegram?",
    answer:
      "Tap 'Play in Telegram' to open the Web3Chess Mini App inside Telegram. You are instantly authenticated with your Telegram handle—no passwords, no app store downloads, and no registration forms required.",
  },
  {
    question: "Can I play on desktop web browsers without Telegram?",
    answer:
      "Yes. Tap 'Play in browser' to launch the full Web3Chess web arena in Chrome, Safari, Firefox, or Brave. You can log in via Telegram Web or practice against Free Coach anonymously.",
  },
  {
    question: "Is Web3Chess free to play?",
    answer:
      "Free Coach games and 100 tactical puzzle levels in the Academy are free. In a wagered match against another player, each person stakes at least 1 USDT.",
  },
  {
    question: "How do I challenge a friend to a chess game on Telegram?",
    answer:
      "Inside the app, tap 'Play Friend', choose a time control and USDT stake, and create an invitation link. Share it in a Telegram chat. Your friend reviews and accepts the same stake before joining.",
  },
] as const;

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
    <>
    <div className="shell-wide">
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
      <div className="reading-progress" aria-hidden="true" />
      <header className="site-header flex min-h-20 items-center justify-between gap-4">
        <Link href="/" aria-label={`${BRAND.wordmark} home`} className="inline-flex min-h-11 items-center"><Logo /></Link>
        <Link href="/" aria-label="Back to the website" className="site-nav-link gap-2"><Icon name="arrow-left" size={16} /><span>Back to website</span></Link>
      </header>
      <main id="main" className="play-page mx-auto max-w-5xl">
        <div className="mb-8 sm:mb-10">
          <PageHero
            eyebrow="Instant Launch · Free Coach · Optional Stakes"
            icon="lightning"
            title={
              <>
                Play chess online
                <br />
                Telegram &amp; web
              </>
            }
            lead="Launch directly in Telegram or play in your desktop browser. Enjoy Free Coach practice, solve 100 tactics puzzles, or explore optional USDT matches."
            visual={<ChessSculpture />}
          >
            <MetaLine className="font-semibold win-ink" items="No separate download · 100% free practice · 95% winner pot" />
          </PageHero>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Card 1: Telegram Mini App (Recommended) */}
          <Card className="relative flex flex-col justify-between overflow-hidden border border-mint-border bg-surface">
            <DotPattern width={18} height={18} cr={1} className="opacity-45" />
            <BorderBeam
              size={220}
              duration={12}
              colorFrom="var(--color-win-fill)"
              colorTo="var(--color-mint-border)"
              radius={24}
            />
            <div className="relative z-10 flex w-full flex-1 flex-col items-start">
              <div className="flex w-full items-center justify-between gap-3">
                <DuotoneIcon name="telegram-logo" tone="accent" size="lg" />
                <Badge tone="accent">Recommended</Badge>
              </div>
              <h2 className="mt-5 text-heading-sm font-medium tracking-tight">Telegram Chess Bot &amp; Mini App</h2>
              <p className="mt-2 text-body-sm text-fg-muted">
                Open the Mini App with your Telegram profile. Zero friction, zero passwords, and no separate app download.
              </p>

              <ul className="play-checks">
                <li><Icon name="check" size={14} /><span>One-tap launch with Telegram profile</span></li>
                <li><Icon name="check" size={14} /><span>GRAM wallet deposit and withdrawal rails</span></li>
                <li><Icon name="check" size={14} /><span>Push notification when rival is paired</span></li>
              </ul>
              <div className="mt-auto w-full">
                <PlayButton size="lg" startapp="arena" label="Open in Telegram" className="w-full" pulsating trackingLocation="play_arena_card" />
              </div>
            </div>
          </Card>

          {/* Card 2: Desktop Browser */}
          <Card className="relative flex flex-col justify-between overflow-hidden border border-line bg-surface">
            <div className="relative z-10 flex w-full flex-1 flex-col items-start">
              <div className="flex w-full items-center justify-between gap-3">
                <DuotoneIcon name="globe" tone="neutral" size="lg" />
                <Badge tone="outline">Desktop Web</Badge>
              </div>
              <h2 className="mt-5 text-heading-sm font-medium tracking-tight">In your browser</h2>
              <p className="mt-2 text-body-sm text-fg-muted">
                More room for the board on desktop screens. Sign in via Telegram to sync your rating, pieces, and match history.
              </p>

              <ul className="play-checks">
                <li><Icon name="check" size={14} /><span>Expanded widescreen board layout</span></li>
                <li><Icon name="check" size={14} /><span>Stockfish post-game review</span></li>
                <li><Icon name="check" size={14} /><span>Synchronized cloud profile state</span></li>
              </ul>
              <div className="mt-auto w-full">
                <a
                  href={`${SITE.appUrl}/en/login`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("secondary", "w-full", "lg")}
                >
                  Play in browser
                  <Icon name="arrow-up-right" size={18} />
                </a>
              </div>
            </div>
          </Card>
        </div>

        {/* Desktop Mobile Bridge / QR Dock */}
        <div className="relative mt-6 hidden items-center justify-between gap-6 overflow-hidden rounded-2xl border border-line bg-surface p-5 md:flex">
          <DotPattern width={18} height={18} cr={1} className="opacity-35" />
          <div className="relative z-10 flex items-center gap-5">
            <div className="shrink-0 rounded-xl bg-white p-2.5 border border-line shadow-none">
              <div className="size-24 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="QR code that opens Web3Chess in Telegram" />
            </div>
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h2 className="text-title">Take the board with you</h2>
                <Badge tone="accent">Instant mobile handoff</Badge>
              </div>
              <p className="max-w-[44ch] text-body-sm text-fg-muted">
                Scan with your phone camera to launch Web3Chess in Telegram. No login required.
              </p>
            </div>
          </div>
          <div className="relative z-10 flex items-center gap-4 pe-2 text-caption text-fg-muted">
            <div className="hidden text-right lg:block">
              <span className="block font-semibold text-fg">iOS &amp; Android</span>
              <span className="text-caption">Bot API 8.0+ Ready</span>
            </div>
            <CopyLinkButton href={telegramLink(WEBSITE_CAMPAIGNS.play)} />
          </div>
        </div>

        {/* Trust & Safe Space Guarantees */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 rounded-xl border border-line bg-inset p-3.5 text-center text-caption">
          <div className="flex items-center justify-center gap-1.5 text-fg font-medium py-1 sm:py-0">
            <Icon name="shield-check" size={16} className="text-fg-win shrink-0" />
            <span>Stakes Locked at Match Start</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-fg font-medium border-y sm:border-y-0 sm:border-x border-line py-2 sm:py-0">
            <Icon name="lightning" size={16} className="text-fg-win shrink-0" />
            <span>Bot-Confirmed Withdrawals</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-fg font-medium py-1 sm:py-0">
            <Icon name="cpu" size={16} className="text-fg-muted shrink-0" />
            <span>Server Move Validation</span>
          </div>
        </div>

        {/* Frequently Asked Questions */}
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Instant Help</span>
            <span className="text-caption text-fg-muted">Play &amp; Matchmaking FAQs</span>
          </div>
          <Card>
            <Faq items={PLAY_FAQS} groupName="play-faq" compact />
          </Card>
        </div>

        <p className="mt-6 max-w-[65ch] text-caption text-fg-muted">
          Free Coach practice and tactics puzzles are 100% free with unlimited games. Real-money matches use optional USDT stakes on GRAM rails. Wager matches are 18+ where available; play responsibly.
        </p>
        <RelatedGuides
          className="mt-12 sm:mt-16"
          heading="New to chess in Telegram?"
          slugs={["why-telegram-mini-apps-for-chess", "the-future-of-chess-in-the-telegram-ecosystem", "free-ai-chess-practice-three-game-threat-drill"]}
        />
      </main>
    </div>
    {/* Site-wide links: without them /play was a dead end for crawlers (3 internal links). */}
    <Footer />
    </>
  );
}
