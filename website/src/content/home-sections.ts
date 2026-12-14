import { home } from "@/content/home";
import { BOT_USERNAME, SETTLEMENT, SITE } from "@/lib/config";

export const FEATURE_STRIP = [
  { amount: "Free Coach", text: "Practice against the computer", dot: "bg-win-fill", tone: "text-fg-win" },
  { amount: "3 games", text: "Earn one free Mystery Box", dot: "bg-win-fill", tone: "text-fg" },
  { amount: "In-app rewards", text: "XP, XP boost, or profile border", dot: "bg-fg-muted", tone: "text-fg" },
  { amount: "100 levels", text: "Learn chess tactics in the Academy", dot: "bg-fg-muted", tone: "text-fg-muted" },
  { amount: "95% of pot", text: "Winner share in an optional wager match", dot: "bg-win-fill", tone: "text-fg-win" },
] as const;

export const FAIR_PILLARS = [
  {
    icon: "cpu" as const,
    tag: "Server game state",
    title: "Authoritative server moves",
    body: "The game server validates moves and records match results, keeping the authoritative state outside the browser.",
    metric: "Server-validated moves",
  },
  {
    icon: "users-three" as const,
    tag: "Rated opponents",
    title: "Fair ELO matchmaking",
    body: "Choose a time control and a stake before entering an online match. Check the match terms before committing a stake.",
    metric: "Time controls · Stakes · Results",
  },
  {
    icon: "scales" as const,
    tag: "Clear pot split",
    title: "Instant 95% pot settlement",
    body: "Both players commit equal USDT before play. After a decided result, the winner receives 95% of the combined pot in their app balance.",
    metric: `${SETTLEMENT.winnerPercent}% Victor · ${SETTLEMENT.platformFeePercent}% Platform · ${SETTLEMENT.referralFeePercent}% Affiliate`,
  },
];

export const ACADEMY_TRACKS = [
  { name: "Origins & Motivation", desc: "Board geometry · Core rules", tag: "Start here", levels: "Lv 01–25", icon: "graduation-cap" as const },
  { name: "Opening Principles", desc: "Center control · King safety", tag: "Develop", levels: "Lv 26–50", icon: "strategy" as const },
  { name: "Tactical Patterns", desc: "Forks · Pins · Skewers · Nets", tag: "Calculate", levels: "Lv 51–75", icon: "lightning" as const },
  { name: "Endgame Magic", desc: "King activity · Passed pawns", tag: "Convert", levels: "Lv 76–100", icon: "crown-simple" as const },
];

// Winner credit and net gain come from the shared settlement split, so the ladder can never drift from it.
export const STAKE_LADDER = [
  { tier: "Micro Duel", pace: "1 min Bullet", stake: 1, tag: "1-Min Duel" },
  { tier: "Blitz Favorite", pace: "3 min Blitz", stake: 5, tag: "Most Popular" },
  { tier: "Arena Contender", pace: "5 min Blitz", stake: 10, tag: "Active Pool" },
  { tier: "High Roller", pace: "10 min Rapid", stake: 25, tag: "Trending" },
  { tier: "Championship Pot", pace: "3 min Blitz", stake: 50, tag: "Win +45 · Lose −50 USDT" },
  { tier: "Grandmaster Table", pace: "15 min Rapid", stake: 100, tag: "VIP Table" },
  { tier: "Whales Arena", pace: "5 min Blitz", stake: 250, tag: "Whales Club" },
];

export const TRENDING_GUIDES = [
  { title: "Can You Make Money on Chess.com?", href: "/blog/can-you-make-money-on-chess-com", cat: "Chess Culture" },
  { title: "The Fried Liver Attack: Punish f7", href: "/blog/the-fried-liver-attack-punish-weak-f7-pawns", cat: "Openings" },
  { title: "Dirty Blitz Tricks & Mind Games", href: "/blog/dirty-blitz-tricks-and-psychological-warfare", cat: "Tactics" },
  { title: "Smith-Morra Gambit: Beat Sicilian", href: "/blog/smith-morra-gambit-crush-the-sicilian-defense", cat: "Openings" },
  { title: "Chess Rules for Beginners (Step-by-Step)", href: "/rules", cat: "FIDE Rules" },
  { title: "Chess Cheating Scandals & Telemetry", href: "/blog/chess-cheating-scandals-and-stockfish-telemetry", cat: "Chess News" },
];

export function buildHomeStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE.url}/#organization`,
        name: SITE.name,
        // People search for the brand as two words ("web3 chess").
        alternateName: "Web3 Chess",
        url: SITE.url,
        logo: `${SITE.url}/brand/w3chess-avatar.png`,
        description: SITE.description,
        sameAs: [`https://t.me/${BOT_USERNAME}`, SITE.telegramChannel, SITE.telegramChat],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        name: SITE.name,
        alternateName: "Web3 Chess",
        url: SITE.url,
        description: SITE.description,
        inLanguage: "en",
        publisher: { "@id": `${SITE.url}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        name: "Web3Chess Telegram Chess Bot",
        applicationCategory: "GameApplication",
        operatingSystem: "Telegram, iOS, Android, Web, macOS, Windows",
        url: `${SITE.url}/play`,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "VideoGame",
        name: SITE.name,
        url: SITE.url,
        genre: "Chess",
        gamePlatform: "Telegram",
        description: SITE.description,
        publisher: { "@id": `${SITE.url}/#organization` },
      },
      {
        "@type": "FAQPage",
        mainEntity: home.faq.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };
}
