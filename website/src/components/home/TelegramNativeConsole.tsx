"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BOT_USERNAME, MATCH_RULES, SETTLEMENT } from "@/lib/config";
import { Icon } from "@/icons";
import { MagicCard } from "@/components/magicui/magic-card";
import { BorderBeam } from "@/components/magicui/border-beam";
import { Marquee } from "@/components/magicui/marquee";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { useShowcaseActivity } from "./useShowcaseActivity";
import { ShowcaseMotionControl } from "@/components/ui/ShowcaseMotionControl";

const CONSOLE_MODES = [
  {
    id: "launch",
    label: "Zero Install",
    badge: `t.me/${BOT_USERNAME}`,
    headline: "Opens directly inside Telegram in 1 tap",
    detail: "No App Store download, account password, or browser wallet extension required.",
  },
  {
    id: "escrow",
    label: "Stake rules",
    badge: `${SETTLEMENT.winnerPercent}% Winner Pot`,
    headline: "Both equal stakes lock before move one",
    detail: `Platform credits ${SETTLEMENT.winnerPercent}% to winner balance; draws refund both stakes. Wallet withdrawal is separate.`,
  },
  {
    id: "fide",
    label: "Chess rules",
    badge: "Server Clocks",
    headline: "FIDE move checks & 100 free tactics levels",
    detail: `Free Coach training anytime, or PvP from ${MATCH_RULES.minStakeUsdt} USDT in Bullet, Blitz & Rapid.`,
  },
] as const;

const MARQUEE_TOP = [
  "Instant Telegram Launch",
  "Zero App Store Downloads",
  "No Seed Phrases",
  "Bot-Confirmed Withdrawals",
] as const;

const MARQUEE_BOTTOM = [
  `${SETTLEMENT.winnerPercent}% Winner Pot`,
  "0% Fee on Draws",
  "100 Free Academy Levels",
  "Server-managed match clocks",
] as const;

/** Kinetic 3D pointer-tilted Telegram Chess emblem, orbital radar & MagicUI marquee inspector. */
export function TelegramNativeConsole() {
  const [modeIndex, setModeIndex] = useState<number>(0);
  const [paused, setPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);
  const { ref: visibilityRef, active: inView } = useShowcaseActivity();

  const current = CONSOLE_MODES[modeIndex];
  const active = inView && !paused;

  const handleStageMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!active || event.pointerType === "touch") return;
    const node = stageRef.current;
    if (!node) return;
    const clientX = event.clientX;
    const clientY = event.clientY;
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
      node.style.setProperty("--tilt-y", `${(nx * 11).toFixed(2)}deg`);
      node.style.setProperty("--tilt-x", `${(-ny * 9).toFixed(2)}deg`);
    });
  }, [active]);

  const handleStageLeave = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    const node = stageRef.current;
    if (!node) return;
    node.style.setProperty("--tilt-y", "0deg");
    node.style.setProperty("--tilt-x", "0deg");
  }, []);

  useEffect(() => {
    if (!active) handleStageLeave();
    return () => cancelAnimationFrame(frameRef.current);
  }, [active, handleStageLeave]);

  return (
    <MagicCard className="viral-dark-card telegram-console-card relative overflow-hidden" data-interactive-workspace>
      <DotPattern width={18} height={18} cr={1} className="opacity-20" />
      <BorderBeam
        size={220}
        duration={14}
        colorFrom="var(--color-volt)"
        colorTo="var(--color-win-fill)"
        paused={!active}
      />

      <div ref={visibilityRef} className="relative z-10 flex h-full flex-col justify-between gap-3.5">
        <div className="flex items-center justify-between gap-2 text-caption">
          <span className="truncate font-semibold text-fg-win">Telegram Mini App</span>
          <span className="shrink-0 whitespace-nowrap font-mono text-fg-muted">{current.badge}</span>
        </div>

        {/* Kinetic 3D Pointer-Reactive Core + Orbital Rings + Dual Marquee Ribbons */}
        <div
          ref={stageRef}
          onPointerMove={handleStageMove}
          onPointerLeave={handleStageLeave}
          data-paused={!active ? "true" : undefined}
          className="telegram-console-stage"
        >
          <Marquee paused={!active} duration={26} className="telegram-marquee-row py-1">
            {MARQUEE_TOP.map((label) => (
              <span key={label} className="telegram-marquee-chip">
                {label}
              </span>
            ))}
          </Marquee>

          <div className="telegram-core-viewport" aria-hidden="true">
            <span className="telegram-orbit-outer" />
            <span className="telegram-orbit-inner" />
            <div className="telegram-portal-tilt">
              <Image
                src="/illustrations/telegram-portal-3d.webp"
                alt=""
                width={108}
                height={108}
                sizes="108px"
                className="telegram-portal-art"
              />
            </div>
          </div>

          <Marquee paused={!active} duration={24} reverse className="telegram-marquee-row py-1">
            {MARQUEE_BOTTOM.map((label) => (
              <span key={label} className="telegram-marquee-chip telegram-marquee-chip--mint">
                {label}
              </span>
            ))}
          </Marquee>
        </div>

        <div className="flex items-center justify-between gap-2 text-caption text-fg-muted">
          <span>Feature preview</span>
          <ShowcaseMotionControl name="Telegram preview" paused={paused} onToggle={() => setPaused((value) => !value)} />
        </div>

        {/* Interactive console selector and example details */}
        <div className="space-y-2">
          <div
            className="grid grid-cols-3 gap-1.5 rounded-control border border-line bg-inset p-1"
            role="group"
            aria-label="Inspect Telegram Mini App features"
          >
            {CONSOLE_MODES.map((mode, idx) => (
              <button
                key={mode.id}
                type="button"
                aria-pressed={modeIndex === idx}
                onClick={() => setModeIndex(idx)}
                className={`min-h-11 rounded-control border px-2 text-caption font-semibold transition-colors cursor-pointer ${
                  modeIndex === idx
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-transparent text-fg-muted hover:text-fg"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="affiliate-payout-dock" aria-live="polite">
            <div key={current.id} className="showcase-selection-feedback">
              <strong className="block text-caption font-semibold text-fg-win">{current.headline}</strong>
              <p className="mt-0.5 text-caption text-fg-muted">{current.detail}</p>
            </div>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div>
            <h3 className="text-title font-semibold text-fg">
              100% Telegram-native
            </h3>
            <p className="mt-1 text-caption text-fg-muted">
              Free practice without downloads or a wallet. USDT matches are 18+; you can lose your stake.
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-pill border border-line bg-inset px-3.5 text-caption font-semibold text-fg transition-colors hover:border-mint-border hover:text-fg-win"
          >
            <span>Explore</span>
            <Icon name="arrow-up-right" size={14} />
          </Link>
        </div>
      </div>
    </MagicCard>
  );
}
