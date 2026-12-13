import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { SnapRail } from "@/components/ui/SnapRail";
import { Icon } from "@/icons";
import { BorderBeam } from "@/components/magicui/border-beam";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { MetaLine } from "@/components/ui/MetaLine";
import { OrbitingCircles } from "@/components/magicui/orbiting-circles";
import { BorderEmblem, BoostEmblem, CoachEmblem, XpEmblem } from "./RewardBadges";
import { UsdtIcon } from "./UsdtIcon";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";

const EXAMPLE_STAKE = 25;
const EXAMPLE_POT = EXAMPLE_STAKE * 2;
const EXAMPLE_PAYOUT = winnerReceives(EXAMPLE_STAKE);

const settlementSteps = [
  { step: "01", title: "Choose a stake", detail: "Both players commit the same USDT amount", icon: "coins" as const },
  { step: "02", title: "Play the match", detail: "A decided result settles the combined pot", icon: "sword" as const },
  { step: "03", title: "See the receipt", detail: `The winner’s app balance receives ${SETTLEMENT.winnerPercent}%`, icon: "shield-check" as const },
];

export function ArenaBento() {
  return (
    <SnapRail className="arena-bento" label="Web3Chess ecosystem features" breakpoint="sm">
      {/* ── 1. Real crypto PvP wagers ── */}
      <Card className="arena-card bento-canopy relative overflow-hidden sm:col-span-2">
        <DotPattern width={18} height={18} cr={1} className="opacity-40" />
        <BorderBeam
          size={240}
          duration={12}
          colorFrom="var(--color-win-fill)"
          colorTo="var(--color-mint-border)"
          radius={24}
        />
        <div className="arena-card-copy relative z-10">
          <div className="arena-card-meta">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name="lightning" tone="accent" size="md" />
              <Badge tone="accent">Real-time PvP Arena</Badge>
            </div>
            <MetaLine items={`From ${MATCH_RULES.minStakeUsdt} USDT · ${SETTLEMENT.winnerPercent}% Winner Payout`} />
          </div>
          <h3 className="arena-card-title arena-card-title-lg">
            Real crypto chess with instant Telegram matchmaking
          </h3>
          <p>
            Put your tactical mind to work. Choose Bullet, Blitz, or Rapid, set your stake, and play rivals worldwide. Both players commit equal USDT — the winner claims {SETTLEMENT.winnerPercent}% of the combined pot directly to their platform balance.
          </p>
        </div>

        {/* Illustrative settlement math, not a player transaction */}
        <div className="arena-panel relative z-10">
          <div className="arena-panel-heading">
            <span className="flex items-center gap-2 font-semibold text-fg">
              <i className="size-2 rounded-full bg-win-fill" aria-hidden="true" />
              Example 3 min Blitz match
            </span>
            <span className="inline-flex items-center gap-1 text-caption font-medium text-fg-muted">
              <UsdtIcon className="size-3.5 text-fg-win" />
              Illustrative {EXAMPLE_STAKE} USDT stakes
            </span>
          </div>
          <dl className="arena-pot">
            <div>
              <dt>Player Stake</dt>
              <dd>
                <NumberTicker value={EXAMPLE_STAKE} decimalPlaces={2} suffix=" USDT" />
              </dd>
              <dd>Equal stake</dd>
            </div>
            <div>
              <dt>Combined Pot</dt>
              <dd>
                <NumberTicker value={EXAMPLE_POT} decimalPlaces={2} suffix=" USDT" />
              </dd>
              <dd>Locked in pot</dd>
            </div>
            <div data-highlight>
              <dt>Winner Payout</dt>
              <dd className="text-fg-win">
                <NumberTicker value={EXAMPLE_PAYOUT} prefix="+" decimalPlaces={2} suffix=" USDT" />
              </dd>
              <dd>{SETTLEMENT.winnerPercent}% payout</dd>
            </div>
          </dl>
        </div>
      </Card>

      {/* ── 2. Mystery boxes: two rows tall on desktop so the wide card beside it has no empty band ── */}
      <Card className="arena-card arena-vault-card bento-canopy lg:row-span-2">
        <div className="arena-card-copy">
          <div className="arena-card-meta">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name="gift" tone="accent" size="md" />
              <Badge tone="accent">Free Mystery Box</Badge>
            </div>
            <span className="arena-card-status">One per account</span>
          </div>
          <h3 className="arena-card-title">
            Play 3 games to earn a Mystery Box
          </h3>
          <p>
            Complete three qualifying games to claim a free box. The current reward is XP, a 24-hour XP boost, or a gold profile border.
          </p>
        </div>

        <div className="arena-vault" aria-hidden="true">
          <DotPattern width={16} height={16} cr={1} />
          <span className="arena-vault-core">
            <Image src="/illustrations/mystery-box-3d.webp" alt="" width={68} height={68} sizes="68px" />
          </span>
          <OrbitingCircles radius={46} duration={16} iconSize={30} path>
            <span className="arena-vault-token"><XpEmblem className="size-5" /></span>
            <span className="arena-vault-token"><BoostEmblem className="size-5" /></span>
          </OrbitingCircles>
          <OrbitingCircles radius={74} reverse duration={22} iconSize={30} path>
            <span className="arena-vault-token"><BorderEmblem className="size-5" /></span>
            <span className="arena-vault-token"><CoachEmblem className="size-5" /></span>
          </OrbitingCircles>
        </div>

        <ul className="arena-list">
          <li>
            <span><i className="bg-win-fill" aria-hidden="true" />XP reward</span>
            <strong>250 XP</strong>
          </li>
          <li>
            <span><i className="bg-win-fill" aria-hidden="true" />XP boost</span>
            <strong>24 hours</strong>
          </li>
          <li>
            <span><i className="bg-fg-muted" aria-hidden="true" />Profile border</span>
            <strong>Gold style</strong>
          </li>
        </ul>
      </Card>

      {/* ── 3. Leaderboards ── */}
      <Card className="arena-card bento-canopy">
        <div className="arena-card-copy">
          <div className="arena-card-meta">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name="trophy" tone="neutral" size="md" />
              <Badge tone="neutral">Global ELO</Badge>
            </div>
            <span className="arena-card-status">Season 1</span>
          </div>
          <h3 className="arena-card-title">Climb the Leaderboard</h3>
          <p>
            Every rated result updates your ELO and your position on the seasonal standings.
          </p>
        </div>
        <ol className="arena-list arena-leaderboard">
          <li>
            <span className="font-semibold text-fg">
              <i className="bg-win-fill" aria-hidden="true" />
              Club contender
            </span>
            <strong className="tabular-nums">1200+ ELO</strong>
          </li>
          <li>
            <span>
              <i className="bg-win-fill" aria-hidden="true" />
              Tactical tactician
            </span>
            <strong className="tabular-nums">1600+ ELO</strong>
          </li>
          <li>
            <span>
              <i className="bg-fg-muted" aria-hidden="true" />
              Master division
            </span>
            <strong className="tabular-nums">2000+ ELO</strong>
          </li>
        </ol>
      </Card>

      {/* ── 4. Referral tiers ── */}
      <Card className="arena-card bento-canopy">
        <div className="arena-card-copy">
          <div className="arena-card-meta">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name="users-three" tone="accent" size="md" />
              <Badge tone="accent">Affiliate</Badge>
            </div>
            <span className="arena-card-status">Passive</span>
          </div>
          <h3 className="arena-card-title">Earn {SETTLEMENT.referralFeePercent}% Match Rake</h3>
          <p>
            Share your personal invite link once and collect lifetime commissions across 6 tiers.
          </p>
        </div>
        <div className="arena-panel space-y-2.5">
          <div className="arena-panel-row">
            <div>
              <strong className="block text-fg">6-Tier Network</strong>
              <span className="text-fg-muted">Paid on every decided pot</span>
            </div>
            <span className="poster text-stat text-fg-win">
              <NumberTicker value={SETTLEMENT.referralFeePercent} suffix="%" />
            </span>
          </div>
          <div className="arena-tier-bars" aria-hidden="true">
            {[100, 78, 60, 45, 32, 22].map((w, idx) => (
              <span key={idx} style={{ height: `${w}%` }}>
                <i>T{idx + 1}</i>
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* ── 5. Academy ── */}
      <Card className="arena-card bento-canopy">
        <div className="arena-card-copy">
          <div className="arena-card-meta">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name="graduation-cap" tone="neutral" size="md" />
              <Badge tone="neutral">Academy</Badge>
            </div>
            <span className="arena-card-status">100 Levels</span>
          </div>
          <h3 className="arena-card-title">100 Levels &amp; Free Coach</h3>
          <p>
            Sharpen openings, forks, pins, and endgames with unlimited Free Coach practice.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["Forks & Pins", "Mate Patterns", "Endgames"].map((topic) => (
              <span key={topic} className="match-micro-tag">
                {topic}
              </span>
            ))}
          </div>
        </div>
        <Link href="/academy" className="arena-panel arena-panel-row arena-panel-link">
          <span>Explore 100-level roadmap</span>
          <Icon name="arrow-right" size={16} />
        </Link>
      </Card>

      {/* ── 6. Settlement steps: closes the grid beside the Academy card ── */}
      <Card className="arena-card arena-activity bento-canopy sm:col-span-2">
        <div className="arena-card-copy">
          <div className="arena-card-meta">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name="shield-check" tone="accent" size="md" />
              <Badge tone="accent">Match Settlement</Badge>
            </div>
            <span className="flex items-center gap-1.5 text-caption font-semibold text-fg">
              <i className="size-2 rounded-full bg-win-fill" aria-hidden="true" />
              Explained
            </span>
          </div>
          <h3 className="arena-card-title">
            Equal stakes. A clear winner receipt
          </h3>
          <p>
            Follow the wager flow before playing. The example beside this card explains the steps; it is not a live transaction feed.
          </p>
          <div className="arena-activity-foot">
            <span>{SETTLEMENT.winnerPercent}% winner pot</span>
            <strong>Credited to app balance</strong>
          </div>
        </div>

        <div className="arena-event-stream">
          <div className="grid gap-2.5">
            {settlementSteps.map((item) => (
              <div key={item.title} className="arena-event">
                <span className="app-screens-step">{item.step}</span>
                <div className="arena-event-main">
                  <div>
                    <strong>{item.title}</strong>
                    <Icon name={item.icon} size={14} className="text-fg-win" />
                  </div>
                  <div><span>{item.detail}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </SnapRail>
  );
}
