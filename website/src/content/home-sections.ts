import { home } from "@/content/home";
import { BOT_USERNAME, SITE } from "@/lib/config";

export const ACADEMY_TRACKS = [
  { name: "Foundations", desc: "Board · Core rules", tag: "Start here", levels: "Lv 01–25", icon: "graduation-cap" as const },
  { name: "Openings", desc: "Center · King safety", tag: "Develop", levels: "Lv 26–50", icon: "strategy" as const },
  { name: "Tactics", desc: "Forks · Pins · Nets", tag: "Calculate", levels: "Lv 51–75", icon: "lightning" as const },
  { name: "Endgames", desc: "Kings · Passed pawns", tag: "Convert", levels: "Lv 76–100", icon: "crown-simple" as const },
];

// Winner credit and net gain come from the shared settlement split, so the ladder can never drift from it.
export const STAKE_LADDER = [
  { tier: "Micro Duel", pace: "1 min Bullet", stake: 1, tag: "1-Min Duel" },
  { tier: "Blitz Favorite", pace: "3 min Blitz", stake: 5, tag: "Most Popular" },
  { tier: "Arena Contender", pace: "5 min Blitz", stake: 10, tag: "Active Pool" },
  { tier: "High Roller", pace: "10 min Rapid", stake: 25, tag: "Trending" },
  { tier: "Championship Pot", pace: "3 min Blitz", stake: 50, tag: "Championship" },
  { tier: "Grandmaster Table", pace: "15 min Rapid", stake: 100, tag: "VIP Table" },
  { tier: "Whales Arena", pace: "5 min Blitz", stake: 250, tag: "Whales Club" },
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
