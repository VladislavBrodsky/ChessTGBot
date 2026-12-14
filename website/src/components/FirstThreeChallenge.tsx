"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { PlayButton } from "@/components/PlayButton";
import { ShineBorder } from "@/components/magicui/shine-border";
import { BorderEmblem, BoostEmblem, XpEmblem } from "./RewardBadges";
import { Icon } from "@/icons";

const steps = [
  { number: "01", short: "Join", title: "Join the free challenge", body: "Open Web3Chess in Telegram and join before starting a game." },
  { number: "02", short: "3 Games", title: "Finish three Free Coach games", body: "Each free game needs at least 10 moves per side. Wins, losses and draws count." },
  { number: "03", short: "Reward", title: "Open your box", body: "Claim one in-app reward. See the exact odds in the app before you play." },
] as const;

/** Compact 3-step Mystery Box challenge with unified mobile stepper, Volt CTA, and rules modal. */
export function FirstThreeChallenge() {
  const [activeStep, setActiveStep] = useState(0);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <Card className="first-three-challenge bento-canopy relative overflow-hidden">
      <ShineBorder duration={11} />

      <div className="first-three-top relative z-10">
        <div className="flex items-center gap-2 min-w-0">
          <Badge tone="accent" icon="gift">Free Challenge</Badge>
          <span className="hidden font-mono text-caption text-fg-muted whitespace-nowrap sm:inline">3 Games · 0 USDT</span>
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
            <h3 className="text-heading-sm font-semibold tracking-tight text-fg">
              Three games. One mystery box
            </h3>
          </div>
          <div className="first-three-intro">
            <p className="text-body-sm text-fg-muted">
              Start free against Free Coach. Finish three qualifying games to unlock XP, a 24-hour XP boost, or a gold profile border—no deposit needed.
            </p>
            <div className="first-three-rewards" aria-hidden="true">
              <span><XpEmblem className="size-4" />250 XP</span>
              <span><BoostEmblem className="size-4" />24h XP boost</span>
              <span><BorderEmblem className="size-4" />Gold border</span>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Stepper Above Primary Dock (reading -> understanding -> CTA) */}
      <div className="first-three-stepper relative z-10">
        <div className="first-three-rail" role="tablist" aria-label="Mystery Box steps">
          {steps.map((step, idx) => (
            <button
              key={step.number}
              id={`ftc-tab-${step.number}`}
              type="button"
              role="tab"
              className="first-three-pill"
              aria-selected={activeStep === idx}
              aria-controls={`ftc-panel-${step.number}`}
              onClick={() => setActiveStep(idx)}
            >
              <span className="first-three-tab-idx">{step.number}</span>
              <span>{step.short}</span>
            </button>
          ))}
        </div>

        <ol className="first-three-steps">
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

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-1">
        <PlayButton
          size="md"
          pulsating
          label="Start 3 free games"
          trackingLocation="mystery_box_card"
          className="w-full sm:w-auto whitespace-nowrap"
        />
        <span className="text-caption text-fg-muted hidden sm:inline">
          1 free Mystery Box per account · Zero deposit required
        </span>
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
            pulsating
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
