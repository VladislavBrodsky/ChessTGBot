"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { SnapRail } from "@/components/ui/SnapRail";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";

/**
 * Real Mini App screens, captured at 390 × 844 @2x from the dev-mock build with sample data
 * (2026-10-16). Every name, balance and result in them is an example, so the card always says so;
 * never present these as live activity. The board shot is a Free Coach game.
 */
const APP_SCREENS = {
  lobby: {
    short: "Lobby",
    title: "Choose a stake",
    note: "A $5.00 stake shows a $9.50 payout if you win.",
    alt: "Example Mini App lobby: a 5 USDT stake and a 10-minute game are selected, and the payout if you win reads $9.50. The balance is sample data.",
  },
  matchmaking: {
    short: "Queue",
    title: "Find an opponent",
    note: "You are paired with the next player waiting at your stake and time.",
    alt: "Example Mini App matchmaking screen searching for an opponent at a 5 USDT stake, with a Cancel Search button.",
  },
  game: {
    short: "Board",
    title: "Play on the board",
    note: "Shown: free practice with Free Coach, a computer opponent.",
    alt: "Example Mini App game in progress with Free Coach, a computer opponent: the board, both clocks, the move history and Resign and Draw buttons.",
  },
  result: {
    short: "Result",
    title: "See your result",
    note: "Winner receives 95% of the pot, including their stake.",
    alt: "Example Mini App result after a won 5 USDT match: rating up 12, 9.50 USDT payout received and 50 XP. Sample data.",
  },
  fees: {
    short: "Fees",
    title: "Check the fees",
    note: "3% platform fee and 2% referral allocation per pot.",
    alt: "Example Mini App fee sheet: paid matches allocate 3% of the pot to the platform and 2% to referrals, and the winner receives the remaining 95%.",
  },
  academy: {
    short: "Academy",
    title: "Train in the Academy",
    note: "Puzzles, lessons and a daily challenge.",
    alt: "Example Mini App Academy: course progress, a daily mate-in-one challenge and the tactics level grid. Sample progress.",
  },
  wallet: {
    short: "Wallet",
    title: "Track your balance",
    note: "USDT balance, deposits, withdrawals and history.",
    alt: "Example Mini App wallet: a sample USDT balance, Deposit and Withdraw buttons, fees and transaction history.",
  },
} as const;

export type AppScreenKey = keyof typeof APP_SCREENS;

/** Intrinsic size of every capture in public/app-screens. */
const SCREEN_WIDTH = 780;
const SCREEN_HEIGHT = 1688;

export function AppScreens({ screens, className = "" }: { screens: readonly AppScreenKey[]; className?: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [railScrollable, setRailScrollable] = useState<boolean>(false);
  const [requestedSlide, setRequestedSlide] = useState<{ index: number; nonce: number } | null>(null);
  const activeKey = activeIndex !== null ? screens[activeIndex] : null;
  const activeScreen = activeKey ? APP_SCREENS[activeKey] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        setActiveIndex((i) => (i !== null ? Math.max(0, i - 1) : null));
      } else if (event.key === "ArrowRight") {
        setActiveIndex((i) => (i !== null ? Math.min(screens.length - 1, i + 1) : null));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, screens.length]);

  return (
    <>
      <Card data-interactive-workspace className={`app-screens ${className}`}>
        <div className="app-screens-head">
          <Badge tone="accent" icon="device-mobile">Inside the Mini App</Badge>
          <p className="app-screens-label truncate text-fg-muted">Tap to inspect</p>
        </div>
        <div
          className="app-screens-tabs"
          role="group"
          aria-label="Inspect a Mini App screen"
        >
          {screens.map((key, index) => {
            const screen = APP_SCREENS[key];
            const isHighlighted = highlightedIndex === index;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isHighlighted}
                onMouseEnter={() => {
                  if (!railScrollable) setHighlightedIndex(index);
                }}
                onFocus={() => {
                  if (!railScrollable) setHighlightedIndex(index);
                }}
                onClick={() => {
                  if (railScrollable && highlightedIndex !== index) {
                    setHighlightedIndex(index);
                    setRequestedSlide({ index, nonce: Date.now() });
                    return;
                  }
                  setHighlightedIndex(index);
                  setActiveIndex(index);
                }}
                className={`app-screens-tab inline-flex min-h-11 items-center justify-center gap-1 sm:gap-1.5 rounded-pill border px-1.5 sm:px-3 font-medium transition-colors cursor-pointer ${
                  isHighlighted
                    ? "border-mint-border bg-mint-tint text-fg-win font-semibold"
                    : "border-line bg-inset text-fg-muted hover:border-mint-border hover:bg-mint-tint hover:text-fg-win"
                }`}
              >
                <span className="font-mono text-overline font-semibold text-fg-win">
                  0{index + 1}
                </span>
                <span>{screen.short}</span>
              </button>
            );
          })}
        </div>
        {/* Below 1024px the row scrolls sideways, so it is focusable for keyboard scrolling. */}
        <SnapRail
          as="ol"
          className="app-screens-list"
          label="Example Mini App screens"
          breakpoint="lg"
          showControls={false}
          requestedIndex={requestedSlide}
          onActiveIndexChange={(index, isScrollable) => {
            setRailScrollable(isScrollable);
            if (isScrollable) setHighlightedIndex(index);
          }}
        >
          {screens.map((key, index) => {
            const screen = APP_SCREENS[key];
            const isHighlighted = highlightedIndex === index;
            return (
              <li
                key={key}
                className="app-screens-item"
                data-highlighted={isHighlighted ? "true" : undefined}
                onMouseEnter={() => setHighlightedIndex(index)}
              >
                <figure className="app-screens-figure">
                  <button
                    type="button"
                    onFocus={() => setHighlightedIndex(index)}
                    onClick={() => {
                      setHighlightedIndex(index);
                      setActiveIndex(index);
                    }}
                    aria-label={`Inspect ${screen.title} Mini App screen`}
                    className="app-screens-frame block w-full cursor-pointer border-0 text-start"
                  >
                    <Image
                      src={`/app-screens/${key}.webp`}
                      width={SCREEN_WIDTH}
                      height={SCREEN_HEIGHT}
                      sizes="(min-width: 1024px) 17rem, 15rem"
                      alt={screen.alt}
                    />
                  </button>
                  <figcaption className="app-screens-caption">
                    <div className="app-screens-caption-head">
                      <span className="app-screens-step" aria-hidden="true">0{index + 1}</span>
                      <strong>{screen.title}</strong>
                    </div>
                    <span>{screen.note}</span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </SnapRail>
        <p className="border-t border-line pt-3 text-caption text-fg-muted">
          Illustrative sample names and balances · Not live player data.
        </p>
      </Card>

      <Modal
        open={activeIndex !== null && activeScreen !== null}
        onClose={() => setActiveIndex(null)}
        eyebrow="Mini App Preview · Sample Data"
        title={activeScreen?.title ?? "Mini App Screen"}
        icon="device-mobile"
        footer={
          <PlayButton
            size="md"
            trackingLocation="app_screen_modal"
            className="w-full"
          />
        }
      >
        {activeKey && activeScreen && activeIndex !== null && (
          <div className="grid gap-4">
            <BlurCrossfade contentKey={activeKey}>
              <div className="grid gap-4">
                <div className="mx-auto w-full max-w-[16rem] rounded-frame bg-black p-1.5 border border-line">
                  <Image
                    src={`/app-screens/${activeKey}.webp`}
                    width={SCREEN_WIDTH}
                    height={SCREEN_HEIGHT}
                    sizes="16rem"
                    alt={activeScreen.alt}
                    className="block h-auto w-full rounded-media"
                  />
                </div>
                <p className="text-center text-body-sm text-fg">{activeScreen.note}</p>
              </div>
            </BlurCrossfade>
            <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => (i !== null ? Math.max(0, i - 1) : 0))}
              >
                <Icon name="arrow-left" size={14} />
                Prev
              </Button>
              <span className="font-mono text-caption font-semibold tabular-nums text-fg-muted">
                0{activeIndex + 1} / 0{screens.length}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={activeIndex === screens.length - 1}
                onClick={() => setActiveIndex((i) => (i !== null ? Math.min(screens.length - 1, i + 1) : 0))}
              >
                Next
                <Icon name="arrow-right" size={14} />
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
