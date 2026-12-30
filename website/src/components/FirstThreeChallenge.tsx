"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { PlayButton } from "@/components/PlayButton";
import { BorderEmblem, BoostEmblem, XpEmblem } from "./RewardBadges";
import { Icon } from "@/icons";

const steps = [
  { number: "01", short: "Join", title: "Join the free challenge", body: "Open Web3Chess in Telegram and join before starting a game." },
  { number: "02", short: "3 Games", title: "Finish three Free Coach games", body: "Each free game needs at least 10 moves per side. Wins, losses and draws count." },
  { number: "03", short: "Reward", title: "Open your box", body: "Claim one in-app reward. See the exact odds in the app before you play." },
] as const;

const REWARD_DROPS = [
  {
    id: "xp",
    short: "250 XP",
    tag: "Instant Profile XP",
    detail: "Credits 250 XP straight to your Web3Chess profile rank after completing your third qualifying Free Coach game.",
    Emblem: XpEmblem,
  },
  {
    id: "boost",
    short: "24h Boost",
    tag: "2× XP Multiplier",
    detail: "Activates a 24-hour XP multiplier across qualifying games and tactical Academy levels.",
    Emblem: BoostEmblem,
  },
  {
    id: "border",
    short: "Gold Ring",
    tag: "Cosmetic Avatar Frame",
    detail: "Unlocks a cosmetic gold profile border displayed on your avatar in the Mini App lobby and match headers.",
    Emblem: BorderEmblem,
  },
] as const;

/** Interactive 3-step Mystery Box challenge with clickable reward drop inspector, 3-game unlock track, and rules modal. */
export function FirstThreeChallenge() {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedReward, setSelectedReward] = useState<(typeof REWARD_DROPS)[number]["id"]>("xp");
  const [rulesOpen, setRulesOpen] = useState(false);

  const currentReward = REWARD_DROPS.find((r) => r.id === selectedReward) ?? REWARD_DROPS[0];

  return (
    <Card
      className="first-three-challenge hue-surface hue-surface--quiet relative overflow-hidden"
      data-hue="violet"
      data-interactive-workspace
    >
      <div className="first-three-top relative z-10 min-w-0">
        <div className="flex min-w-0 flex-nowrap items-center gap-2">
          <Badge tone="accent" icon="gift" className="hue-badge">Free Challenge</Badge>
          <span className="affect-status-chip hue-badge hidden sm:inline-flex items-center gap-1.5">
            <span className="hue-dot" aria-hidden="true" />
            <span>3 Games · 0 USDT</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          className="link-inline inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-caption font-semibold text-fg-win cursor-pointer bg-transparent border-0 p-0"
        >
          <Icon name="info" size={15} />
          <span>Rules &amp; odds</span>
        </button>
      </div>

      <div className="first-three-head relative z-10">
        <div className="first-three-main">
          <div className="first-three-title-row">
            <span className="first-three-art" aria-hidden="true">
              <Image
                src="/illustrations/mystery-box-3d.webp"
                alt=""
                width={80}
                height={80}
                sizes="80px"
              />
            </span>
            <div className="min-w-0">
              <h2 className="text-heading-sm font-semibold tracking-tight text-fg">
                Three games. One mystery box
              </h2>
              <p className="mt-1 text-caption text-fg-muted">
                Zero deposit · Win, lose, or draw counts
              </p>
            </div>
          </div>

          <p className="text-body-sm text-fg-muted max-w-[46ch]">
            Start free against Free Coach. Finish three qualifying games (10+ moves per side) to unlock one guaranteed in-app drop before you ever play a staked match.
          </p>

          {/* Compact Mobile 3-Step Micro-Rail (replaces tall nested mobile tab box) */}
          <ol className="first-three-micro-rail md:hidden" aria-label="Three steps to unlock your box">
            {steps.map((step) => (
              <li key={step.number}>
                <span className="first-three-micro-num">{step.number}</span>
                <span>{step.short}</span>
              </li>
            ))}
          </ol>

          <div className="hidden flex-wrap items-center gap-3 pt-1 md:flex">
            <PlayButton
              size="md"
              label="Start 3 free games"
              trackingLocation="mystery_box_card"
              className="w-full sm:w-auto whitespace-nowrap"
            />
            <span className="text-caption text-fg-muted">
              1 free box / account
            </span>
          </div>
        </div>

        {/* Right Column: Interactive Reward Drop Vault */}
        <div className="mystery-vault-panel min-w-0">
          <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-b border-line pb-2.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-overline font-semibold uppercase hue-ink">
              <span className="hue-dot" aria-hidden="true" />
              <span className="truncate">Possible drops</span>
            </span>
            <span className="shrink-0 font-mono text-overline text-fg-muted">
              Guaranteed 1 of 3
            </span>
          </div>

          <div
            className="mystery-drop-selector"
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
                  className="mystery-drop-pill"
                >
                  <DropIcon className="size-4 shrink-0" />
                  <span>{drop.short}</span>
                </button>
              );
            })}
          </div>

          <div className="mystery-drop-readout" aria-live="polite">
            <BlurCrossfade contentKey={currentReward.id} className="flex items-start gap-3">
              <span className="hue-chip mt-0.5" aria-hidden="true">
                <currentReward.Emblem className="size-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-nowrap items-center justify-between gap-2">
                  <strong className="truncate text-caption font-semibold hue-ink">
                    {currentReward.short} · {currentReward.tag}
                  </strong>
                  <span className="shrink-0 font-mono text-overline text-fg-muted">
                    Free drop
                  </span>
                </div>
                <p className="text-caption leading-relaxed text-fg-muted">
                  {currentReward.detail}
                </p>
              </div>
            </BlurCrossfade>
          </div>
        </div>
      </div>

      {/* Mobile Single Bottom Action Row (avoids CTA above vault + double vertical stack) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-3.5 md:hidden">
        <PlayButton
          size="md"
          label="Start 3 free games"
          trackingLocation="mystery_box_card"
          className="w-full whitespace-nowrap"
        />
        <span className="text-caption text-fg-muted">
          1 free box / account · 10+ moves per side
        </span>
      </div>

      {/* Desktop 3-Column Stepper */}
      <div className="first-three-stepper relative z-10 hidden md:grid">
        <div className="first-three-rail" role="group" aria-label="Mystery Box steps">
          {steps.map((step, idx) => (
            <button
              key={step.number}
              id={`ftc-tab-${step.number}`}
              type="button"
              className="first-three-pill"
              aria-pressed={activeStep === idx}
              aria-controls={`ftc-panel-${step.number}`}
              onClick={() => setActiveStep(idx)}
            >
              <span className="first-three-tab-idx">{step.number}</span>
              <span>{step.short}</span>
            </button>
          ))}
        </div>

        <ol className="first-three-steps" aria-live="polite">
          {steps.map((step, idx) => (
            <li
              key={step.number}
              id={`ftc-panel-${step.number}`}
              data-active={activeStep === idx ? "true" : undefined}
            >
              <span className="first-three-num">{step.number}</span>
              <div className="min-w-0">
                <p className="text-body-sm font-semibold leading-snug text-fg">{step.title}</p>
                <p className="text-caption text-fg-muted mt-0.5 leading-relaxed">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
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
