import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { QrDock } from "@/components/QrDock";
import { MobileCta } from "@/components/MobileCta";
import { PageHero } from "@/components/PageHero";
import { ChessSculpture } from "@/components/ChessSculpture";
import { PlayButton } from "@/components/PlayButton";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { AffiliateNetworkCard } from "@/components/home/AffiliateNetworkCard";
import { InstantDuelInvite } from "@/components/home/InstantDuelInvite";
import { Faq } from "@/components/Faq";
import { RelatedGuides } from "@/components/RelatedGuides";
import { PageFinalCta } from "@/components/PageFinalCta";
import { Icon, type IconName } from "@/icons";
import { SETTLEMENT } from "@/lib/config";
import { REFERRALS_FAQS } from "@/content/subpages";
import { breadcrumbData, faqData, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Chess Referral Program: 6-Tier 2% Match Pool",
  "Invite friends to Web3Chess in Telegram and share in the 6-tier 2% referral pool from decided USDT wager pots, with transparent anti-collusion rules.",
  "/referrals",
  [
    "web3chess referral program",
    "chess affiliate program",
    "telegram chess referral",
    "earn crypto referring chess",
    "6 tier referral pool",
  ],
);

const HOW_IT_WORKS_STEPS: readonly {
  step: string;
  hue: "sapphire" | "violet" | "emerald";
  icon: IconName;
  title: string;
  body: string;
}[] = [
  {
    step: "01",
    hue: "sapphire",
    icon: "share-network",
    title: "Share your invite link",
    body: "Open the Mini App in Telegram, copy your unique link, and share it with friends or chess communities",
  },
  {
    step: "02",
    hue: "violet",
    icon: "users-three",
    title: "Network grows 6 tiers deep",
    body: "Direct invites land in Tier 1 (0.80%), their friends in Tier 2 (0.45%), and deeper clubs span Tiers 3–6 (0.75%)",
  },
  {
    step: "03",
    hue: "emerald",
    icon: "coins",
    title: "Decided pots credit balance",
    body: "Qualifying decided USDT wager matches allocate 2% of the combined pot to the referral pool — drawn games pay 0% fee",
  },
];

export default function ReferralsPage() {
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
                  { name: "Referral Program", path: "/referrals" },
                ]),
                faqData(REFERRALS_FAQS),
              ],
            }),
          }}
        />

        <PageHero
          variant="editorial"
          eyebrow="6-Tier Referral Program"
          icon="share-network"
          title="Invite friends and earn from every match"
          lead={`Share your Telegram invite link and participate in the ${SETTLEMENT.referralFeePercent}% referral pool funded by decided USDT wager pots across 6 levels deep`}
          visual={<ChessSculpture variant="wagers" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" label="Get invite link in Telegram" trackingLocation="referrals_hero" />
            <ButtonLink href="#network-estimator" variant="ghost">
              Estimate pot shares
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <ul className="hero-proof" aria-label="Referral program highlights">
            <li className="hero-proof-chip">
              <Icon name="share-network" size={14} className="hero-proof-icon" />
              <span>6 Tiers Deep</span>
            </li>
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="coins" size={14} className="hero-proof-icon" />
              <span>{SETTLEMENT.referralFeePercent}% Referral Pool</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="shield-check" size={14} className="hero-proof-icon" />
              <span>Anti-Collusion Rules</span>
            </li>
          </ul>
          <p className="text-caption text-fg-muted">
            Illustrative program guide only. Rewards depend on actual qualifying match volume and are never guaranteed.
          </p>
        </PageHero>

        <section id="network-estimator" aria-labelledby="estimator-heading" className="space-y-6">
          <div className="section-head space-y-2">
            <Eyebrow icon="trend-up">Interactive pool breakdown</Eyebrow>
            <h2 id="estimator-heading" className="editorial-title">
              Model the 6-tier referral split
            </h2>
            <p className="max-w-[56ch] section-lead text-fg-muted">
              Select a tier and sample match pot to inspect how the {SETTLEMENT.referralFeePercent}% referral allocation splits across levels
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            <AffiliateNetworkCard />

            <Card className="flex flex-col justify-between gap-5 border border-line">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                  <h3 className="text-heading-sm font-semibold text-fg">How referrals work</h3>
                  <span className="font-mono text-overline font-semibold text-fg-win">3 steps</span>
                </div>

                <ol className="divide-y divide-line">
                  {HOW_IT_WORKS_STEPS.map((item) => (
                    <li key={item.step} className="flex items-start gap-3 py-3.5" data-hue={item.hue}>
                      <span className="hue-chip mt-0.5" aria-hidden="true">
                        <Icon name={item.icon} size={16} />
                      </span>
                      <div className="min-w-0 space-y-1">
                        <strong className="block text-body-sm font-semibold text-fg">
                          <span className="me-1.5 font-mono text-overline text-fg-muted">{item.step}</span>
                          {item.title}
                        </strong>
                        <p className="text-caption leading-relaxed text-fg-muted">{item.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-line pt-4">
                <ButtonLink href="/wagers" variant="secondary" className="w-full justify-between">
                  <span>Inspect 95/3/2 match settlement</span>
                  <Icon name="arrow-right" size={16} />
                </ButtonLink>
              </div>
            </Card>
          </div>
        </section>

        <section id="duel-share" aria-labelledby="duel-share-heading" className="space-y-4">
          <div className="section-head space-y-2">
            <Eyebrow icon="paper-plane-tilt">1-tap chat invite</Eyebrow>
            <h2 id="duel-share-heading" className="editorial-title">
              Send a chess duel in Telegram
            </h2>
            <p className="max-w-[54ch] section-lead text-fg-muted">
              Pick a stake and clock preset to generate a shareable challenge message for any group or direct chat
            </p>
          </div>
          <InstantDuelInvite />
        </section>

        <section id="rules" aria-labelledby="referral-rules-heading" className="space-y-4">
          <Card data-hue="emerald" className="hue-surface hue-surface--quiet border border-line">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="hue-chip" aria-hidden="true">
                    <Icon name="shield-check" size={17} />
                  </span>
                  <h2 id="referral-rules-heading" className="text-heading-sm font-semibold text-fg">
                    Anti-collusion &amp; fair play protections
                  </h2>
                </div>
                <p className="max-w-[68ch] text-body-sm text-fg-muted">
                  Self-referrals, duplicate accounts, and same-IP sign-ups are blocked automatically. Direct referrals are also excluded from auto-wager matchmaking so the 2% pool stays tied to honest, independent competition. Platform balances remain separate from personal wallets until withdrawn.
                </p>
              </div>
              <ButtonLink href="/fair-play" variant="secondary" className="shrink-0">
                Read fair play rules
                <Icon name="arrow-right" size={16} />
              </ButtonLink>
            </div>
          </Card>
        </section>

        <section id="faq" aria-labelledby="referrals-faq-heading" className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-[.65fr_1fr]">
            <div className="faq-intro space-y-4">
              <Eyebrow icon="chats-circle">Clear program answers</Eyebrow>
              <h2 id="referrals-faq-heading" className="editorial-title">
                Frequently asked referral questions
              </h2>
              <p className="text-body text-fg-muted">
                How the 6-tier split, qualifying matches, and anti-collusion queue protections operate
              </p>
            </div>
            <Card>
              <Faq items={REFERRALS_FAQS} groupName="referrals-faq" />
            </Card>
          </div>
        </section>

        <RelatedGuides
          heading="Grow your chess circle"
          slugs={["why-telegram-mini-apps-for-chess", "bankroll-management-for-competitive-chess-wagers", "how-to-monetize-your-chess-rating-legally"]}
        />

        <PageFinalCta
          location="referrals_final"
          badgeText="Share · Play · Grow"
          title="Invite your club to the board"
          body="Open Web3Chess in Telegram to grab your personal invite link, challenge friends, or practise free with Free Coach"
          secondaryHref="/wagers"
          secondaryLabel="See match payout rules"
        />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
