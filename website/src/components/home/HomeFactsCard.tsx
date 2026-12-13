"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { MetaLine } from "@/components/ui/MetaLine";
import { Modal } from "@/components/ui/Modal";
import { PlayButton } from "@/components/PlayButton";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { Icon } from "@/icons";
import { MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";

const EXAMPLE_STAKES = [5, 25, 100] as const;

const usd = (value: number) => `$${value.toFixed(2)}`;

export function HomeFactsCard() {
  const [mathOpen, setMathOpen] = useState(false);

  return (
    <section className="shell-wide facts-section" aria-label="Web3Chess at a glance">
      <Card className="bento-canopy relative overflow-hidden border border-line">
        <DotPattern width={18} height={18} cr={1} className="opacity-30" />
        <dl className="facts-grid relative z-10">
          <div className="fact-item">
            <dt className="flex items-center gap-2 text-caption text-fg-muted">
              <DuotoneIcon name="trophy" tone="accent" size="sm" />
              <span>Winner pot payout</span>
            </dt>
            <dd className="fact-value flex items-baseline gap-2">
              <span className="poster fact-figure tabular-nums text-fg-win">
                <NumberTicker value={SETTLEMENT.winnerPercent} suffix="%" />
              </span>
              <span className="fact-net-pill">+{SETTLEMENT.winnerNetGainPercent}% NET</span>
            </dd>
          </div>
          <div className="fact-item">
            <dt className="flex items-center gap-2 text-caption text-fg-muted">
              <DuotoneIcon name="coins" tone="neutral" size="sm" />
              <span>Starting stake</span>
            </dt>
            <dd className="fact-value flex items-baseline gap-1.5">
              <span className="poster fact-figure tabular-nums">
                <NumberTicker value={MATCH_RULES.minStakeUsdt} />
              </span>
              <span className="text-label font-semibold">USDT</span>
            </dd>
          </div>
          <div className="fact-item">
            <dt className="flex items-center gap-2 text-caption text-fg-muted">
              <DuotoneIcon name="gift" tone="accent" size="sm" />
              <span>Free box goal</span>
            </dt>
            <dd className="fact-value flex items-baseline gap-1.5">
              <span className="poster fact-figure tabular-nums">
                <NumberTicker value={3} />
              </span>
              <span className="text-label font-semibold">Games</span>
            </dd>
          </div>
          <div className="fact-item">
            <dt className="flex items-center gap-2 text-caption text-fg-muted">
              <DuotoneIcon name="graduation-cap" tone="neutral" size="sm" />
              <span>Tactics Academy &amp; Free Coach</span>
            </dt>
            <dd className="fact-value flex items-baseline gap-1.5">
              <span className="poster fact-figure tabular-nums">
                <NumberTicker value={100} />
              </span>
              <span className="text-label font-semibold">Levels</span>
            </dd>
          </div>
        </dl>

        <div className="facts-summary relative z-10">
          <MetaLine
            className="text-fg-muted"
            items={[
              `Combined pot: ${SETTLEMENT.winnerPercent}% winner`,
              `${SETTLEMENT.platformFeePercent}% platform fee`,
              `${SETTLEMENT.referralFeePercent}% referral pool`,
            ]}
          />
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setMathOpen(true)}
              className="facts-link link-inline text-caption font-semibold text-fg"
            >
              <Icon name="info" size={16} />
              Pot math
            </button>
            <Link href="/wagers" className="facts-link link-inline text-caption">
              Stakes &amp; fees
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>
      </Card>

      <Modal
        open={mathOpen}
        onClose={() => setMathOpen(false)}
        eyebrow="Transparent Settlement · 18+"
        title={`How the ${SETTLEMENT.winnerPercent}% winner pot works`}
        icon="scales"
        footer={
          <PlayButton
            size="md"
            trackingLocation="facts_pot_modal"
            className="w-full"
          />
        }
      >
        <p>
          Both players lock equal USDT at match start, held by Web3Chess until the result. After a decided game, the winner receives <strong className="text-fg">{SETTLEMENT.winnerPercent}% of the combined pot</strong> (+{SETTLEMENT.winnerNetGainPercent}% net gain on stake), {SETTLEMENT.platformFeePercent}% covers platform operations, and {SETTLEMENT.referralFeePercent}% funds the 6-tier referral pool. Draws charge 0% fee and return both stakes.
        </p>
        <ul className="space-y-2">
          {EXAMPLE_STAKES.map((stake) => {
            const credit = winnerReceives(stake);
            const net = credit - stake;
            return (
              <li
                key={stake}
                className="flex items-center justify-between gap-3 rounded-control border border-line bg-inset px-3.5 py-2.5 text-caption"
              >
                <span className="font-semibold text-fg">${stake} USDT stake each</span>
                <span className="font-mono font-semibold text-fg-win">
                  {usd(credit)} credit (+{usd(net)} net)
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-caption text-fg-muted">
          Illustrative examples shown for equal stakes. Real-money matches are for adults (18+) where permitted.
        </p>
      </Modal>
    </section>
  );
}
