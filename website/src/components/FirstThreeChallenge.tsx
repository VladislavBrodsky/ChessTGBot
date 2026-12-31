"use client";

import { useState } from "react";
import Image from "next/image";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { PlayButton } from "@/components/PlayButton";
import { BorderEmblem, BoostEmblem, XpEmblem } from "./RewardBadges";
import { Icon } from "@/icons";

const REWARD_DROPS = [
  {
    id: "xp",
    short: "250 XP",
    detail: "+250 profile XP credited immediately after game 3.",
    Emblem: XpEmblem,
  },
  {
    id: "boost",
    short: "24h Boost",
    detail: "2× XP multiplier for 24h across Arena matches and Academy levels.",
    Emblem: BoostEmblem,
  },
  {
    id: "border",
    short: "Gold Ring",
    detail: "Cosmetic gold profile ring displayed in lobby and live matches.",
    Emblem: BorderEmblem,
  },
] as const;

/** Minimalist Mystery Box starter perk card: clean art + 3-drop selector + single primary CTA. */
export function FirstThreeChallenge() {
  const [selectedReward, setSelectedReward] = useState<(typeof REWARD_DROPS)[number]["id"]>("xp");
  const [rulesOpen, setRulesOpen] = useState(false);

  const currentReward = REWARD_DROPS.find((r) => r.id === selectedReward) ?? REWARD_DROPS[0];

  return (
    <Card
      className="border border-line bg-surface p-5 sm:p-6"
      data-interactive-workspace
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-8">
        {/* Left: Floating 3D Box + Clear Offer */}
        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-4">
            <Image
              src="/illustrations/mystery-box-3d.webp"
              alt=""
              width={72}
              height={72}
              sizes="72px"
              className="size-16 shrink-0 object-contain sm:size-[4.5rem]"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="text-heading-sm font-semibold tracking-tight text-fg">
                Three games. One mystery box
              </h2>
              <p className="text-caption sm:text-body-sm text-fg-muted">
                Finish 3 Free Coach games (10+ moves) to unlock a free drop — 0 USDT deposit.
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-4 lg:flex">
            <PlayButton
              size="md"
              label="Start 3 free games"
              trackingLocation="mystery_box_card"
            />
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="inline-flex min-h-11 items-center gap-1.5 text-caption font-medium text-fg-muted transition-colors hover:text-fg cursor-pointer bg-transparent border-0 p-0"
            >
              <span>Rules &amp; odds</span>
              <Icon name="arrow-right" size={14} />
            </button>
          </div>
        </div>

        {/* Right: Quiet 3-Drop Picker + 1-Line Description */}
        <div className="min-w-0 space-y-3 border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div
            className="grid grid-cols-3 gap-1 rounded-control border border-line bg-inset p-1"
            role="group"
            aria-label="Inspect Mystery Box possible rewards"
          >
            {REWARD_DROPS.map((drop) => {
              const DropIcon = drop.Emblem;
              const active = drop.id === selectedReward;
              return (
                <button
                  key={drop.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedReward(drop.id)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control px-2 text-caption font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "border border-mint-border bg-mint-tint text-fg-win"
                      : "border border-transparent text-fg-muted hover:text-fg"
                  }`}
                >
                  <DropIcon className="size-4 shrink-0" />
                  <span>{drop.short}</span>
                </button>
              );
            })}
          </div>

          <div aria-live="polite" className="min-h-10">
            <BlurCrossfade contentKey={currentReward.id}>
              <p className="text-caption leading-relaxed text-fg-muted">
                <strong className="font-semibold text-fg">{currentReward.short}:</strong>{" "}
                {currentReward.detail}
              </p>
            </BlurCrossfade>
          </div>

          <div className="flex flex-col gap-2 pt-1 lg:hidden">
            <PlayButton
              size="md"
              label="Start 3 free games"
              trackingLocation="mystery_box_card"
              className="w-full"
            />
            <div className="flex items-center justify-between gap-2 text-caption text-fg-muted">
              <span>1 free box / account</span>
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="inline-flex min-h-11 items-center gap-1 font-semibold text-fg-win cursor-pointer bg-transparent border-0 p-0"
              >
                <span>Rules &amp; odds</span>
                <Icon name="arrow-right" size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        eyebrow="Free First-Three Challenge"
        title="Mystery Box rules & odds"
        icon="gift"
        footer={
          <PlayButton
            size="md"
            trackingLocation="mystery_box_modal"
            className="w-full"
          />
        }
      >
        <p>
          Complete three qualifying practice games against <strong className="text-fg">Free Coach</strong> in Telegram to unlock one free Mystery Box—zero deposit required.
        </p>
        <ul className="space-y-2 text-fg">
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span>Each qualifying game requires at least 10 moves per side. Wins, losses, and draws all count.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span>Limit one free Mystery Box per account. Possible rewards: 250 XP, a 24h XP boost, or a gold profile border.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span>Review the exact in-app reward odds before you join and start playing.</span>
          </li>
        </ul>
      </Modal>
    </Card>
  );
}
