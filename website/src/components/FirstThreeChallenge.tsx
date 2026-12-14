"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { PlayButton } from "@/components/PlayButton";
import { ShineBorder } from "@/components/magicui/shine-border";
import { BorderEmblem, BoostEmblem, XpEmblem } from "./RewardBadges";
import { Icon } from "@/icons";

const steps = [
  { number: "01", short: "Join", title: "Join the free challenge", body: "Open Web3Chess in Telegram and join before starting a game." },
  { number: "02", short: "3 Games", title: "Finish three Free Coach games", body: "Each free game needs at least 10 moves per side. Wins, losses and draws count." },
  { number: "03", short: "Open Box", title: "Open your box", body: "Claim one in-app reward. See the exact odds in the app before you play." },
] as const;

/** Compact 3-step Mystery Box challenge with interactive mobile stepper and rules modal. */
export function FirstThreeChallenge() {
  const [activeStep, setActiveStep] = useState(0);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <Card className="first-three-challenge bento-canopy relative overflow-hidden">
      <ShineBorder duration={11} />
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
            <div className="flex flex-col items-start gap-1.5 min-w-0">
              <Badge tone="accent" icon="gift">Free first-three challenge</Badge>
              <h3 className="text-heading-sm font-semibold tracking-tight">Three games. One mystery box</h3>
            </div>
          </div>
          <div className="first-three-intro">
            <p className="text-body-sm text-fg-muted">
              Start for free with Free Coach, a computer opponent. Complete three qualifying games to reveal XP, a 24-hour XP boost, or a gold profile border. No deposit is needed.
            </p>
            <div className="first-three-rewards" aria-hidden="true">
              <span><XpEmblem className="size-4" />250 XP</span>
              <span><BoostEmblem className="size-4" />24h XP boost</span>
              <span><BorderEmblem className="size-4" />Gold border</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 w-full sm:flex sm:w-auto sm:items-center">
          <ButtonLink href="/play" variant="primary" size="md" className="whitespace-nowrap px-3!">
            Start playing <Icon name="arrow-right" size={16} />
          </ButtonLink>
          <Button
            type="button"
            variant="secondary"
            size="md"
            className="whitespace-nowrap px-3!"
            onClick={() => setRulesOpen(true)}
          >
            <Icon name="info" size={16} />
            Box rules
          </Button>
        </div>
      </div>

      {/* Compact 3-segment step strip on mobile (<768px) to save vertical height */}
      <div className="first-three-rail relative z-10" role="tablist" aria-label="Mystery Box steps">
        {steps.map((step, idx) => (
          <button
            key={step.number}
            type="button"
            role="tab"
            className="first-three-pill"
            aria-selected={activeStep === idx}
            onClick={() => setActiveStep(idx)}
          >
            <span className="first-three-tab-idx">{step.number}</span>
            <span>{step.short}</span>
          </button>
        ))}
      </div>

      <ol className="first-three-steps relative z-10">
        {steps.map((step, idx) => (
          <li key={step.number} data-active={activeStep === idx ? "true" : undefined}>
            <span className="first-three-num">{step.number}</span>
            <div className="min-w-0">
              <p className="text-body-sm font-semibold leading-snug">{step.title}</p>
              <p className="text-caption text-fg-muted mt-0.5 leading-relaxed">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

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
