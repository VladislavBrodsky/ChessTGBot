"use client";

import { useState } from "react";
import { MagicCard } from "@/components/magicui/magic-card";
import { BorderBeam } from "@/components/magicui/border-beam";
import { Dock, DockItem } from "@/components/magicui/dock";
import { Badge } from "@/components/ui/Badge";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { Icon } from "@/icons";
import {
  BOT_USERNAME,
  SETTLEMENT,
  WEBSITE_CAMPAIGNS,
  telegramLink,
  winnerReceives,
} from "@/lib/config";
import { useShowcaseActivity } from "./useShowcaseActivity";

interface DuelStakeOption {
  id: "free" | "5" | "25";
  label: string;
  stake: number;
  chip: string;
}

const DUEL_STAKES: readonly DuelStakeOption[] = [
  { id: "free", label: "Free Practice", stake: 0, chip: "0 USDT · Free" },
  { id: "5", label: "$5 Duel", stake: 5, chip: `$${winnerReceives(5).toFixed(2)} Pot` },
  { id: "25", label: "$25 Duel", stake: 25, chip: `$${winnerReceives(25).toFixed(2)} Pot` },
];

interface DuelPaceOption {
  id: "1+0" | "3+0" | "10+0";
  clock: string;
  name: string;
}

const DUEL_PACES: readonly DuelPaceOption[] = [
  { id: "1+0", clock: "1+0", name: "Bullet" },
  { id: "3+0", clock: "3+0", name: "Blitz" },
  { id: "10+0", clock: "10+0", name: "Rapid" },
];

/**
 * Interactive 1-Tap Telegram Duel & Referral Share Studio.
 * Uses native `https://t.me/share/url` + clipboard invite copy to drive peer-to-peer chat virality.
 */
export function InstantDuelInvite() {
  const [stakeId, setStakeId] = useState<DuelStakeOption["id"]>("5");
  const [paceId, setPaceId] = useState<DuelPaceOption["id"]>("3+0");
  const [copied, setCopied] = useState(false);
  const { ref, active } = useShowcaseActivity();

  const stakeOpt = DUEL_STAKES.find((s) => s.id === stakeId) ?? DUEL_STAKES[1];
  const paceOpt = DUEL_PACES.find((p) => p.id === paceId) ?? DUEL_PACES[1];
  const winPayout = stakeOpt.stake > 0 ? winnerReceives(stakeOpt.stake).toFixed(2) : null;

  const arenaUrl = telegramLink(
    stakeOpt.stake > 0 ? WEBSITE_CAMPAIGNS.play : WEBSITE_CAMPAIGNS.academy,
  );
  const inviteText = winPayout
    ? `Play me on Web3Chess in Telegram — ${paceOpt.clock} ${paceOpt.name} (${stakeOpt.stake} USDT equal stake, $${winPayout} winner pot · ${SETTLEMENT.winnerPercent}% payout):`
    : `Train & play chess with me on Web3Chess inside Telegram — ${paceOpt.clock} ${paceOpt.name}, 100 free tactics levels & Free Coach AI:`;

  const telegramShareHref = `https://t.me/share/url?url=${encodeURIComponent(arenaUrl)}&text=${encodeURIComponent(inviteText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${inviteText} ${arenaUrl}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <MagicCard
      className="duel-invite-shell hue-surface hue-surface--quiet relative mt-4 overflow-hidden border border-line bg-surface"
      data-hue="sapphire"
      data-interactive-workspace
    >
      <BorderBeam
        size={240}
        duration={16}
        colorFrom="#0098EA"
        colorTo="var(--color-win-fill)"
        paused={!active}
      />

      <div ref={ref} className="duel-invite-grid relative z-10">
        {/* Left: Configurator + Viral Referral Hook */}
        <div className="min-w-0 space-y-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <Badge tone="accent" icon="paper-plane-tilt" className="hue-badge">
              Challenge a Friend
            </Badge>
            <span className="affect-status-chip hue-badge shrink-0 inline-flex items-center gap-1.5">
              <span className="hue-dot" aria-hidden="true" />
              <span>
                {SETTLEMENT.referralFeePercent}%<span className="hidden sm:inline"> · 6-Tier</span> Pool
              </span>
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-heading-sm font-semibold tracking-tight text-fg">
              Send a 1-tap chess duel
            </h3>
            <p className="max-w-[44ch] text-caption sm:text-body-sm text-fg-muted">
              Pick stake &amp; clock to drop into any Telegram chat —{" "}
              <strong className="font-semibold text-fg">
                {SETTLEMENT.referralFeePercent}% of decided pots
              </strong>{" "}
              funds 6 referral tiers.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <span className="block font-mono text-overline font-semibold uppercase text-fg-muted">
                Match mode
              </span>
              <Dock
                role="group"
                aria-label="Choose duel stake mode"
                disableMagnification
                className="duel-dock-3"
              >
                {DUEL_STAKES.map((item) => (
                  <DockItem
                    key={item.id}
                    active={stakeId === item.id}
                    onClick={() => setStakeId(item.id)}
                  >
                    <span className="truncate">{item.id === "free" ? "Free" : `$${item.stake}`}</span>
                    <span className="magic-dock-pip" aria-hidden="true" />
                  </DockItem>
                ))}
              </Dock>
            </div>

            <div className="min-w-0 space-y-1">
              <span className="block font-mono text-overline font-semibold uppercase text-fg-muted">
                Clock pace
              </span>
              <Dock
                role="group"
                aria-label="Choose duel time control"
                disableMagnification
                className="duel-dock-3"
              >
                {DUEL_PACES.map((item) => (
                  <DockItem
                    key={item.id}
                    active={paceId === item.id}
                    onClick={() => setPaceId(item.id)}
                  >
                    <span>{item.clock}</span>
                    <span className="magic-dock-pip" aria-hidden="true" />
                  </DockItem>
                ))}
              </Dock>
            </div>
          </div>
        </div>

        {/* Right: Live Telegram Message Preview Bubble + Share Actions */}
        <div className="duel-preview-card min-w-0">
          <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2 border-b border-line pb-2.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-overline font-semibold uppercase hue-ink">
              <Icon name="telegram-logo" size={14} className="shrink-0" />
              <span className="truncate">@{BOT_USERNAME}</span>
            </span>
            <span className="showcase-timer-pill shrink-0">{stakeOpt.chip}</span>
          </div>

          <div aria-live="polite" className="py-2.5">
            <BlurCrossfade contentKey={`${stakeId}-${paceId}`} className="space-y-2">
              <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
                <strong className="truncate text-body-sm sm:text-body font-semibold text-fg">
                  {paceOpt.clock} {paceOpt.name} · {stakeOpt.label}
                </strong>
                <span className="shrink-0 font-mono text-overline font-semibold text-fg-muted">
                  0s inc
                </span>
              </div>
              <p className="text-caption leading-snug text-fg-muted">
                {winPayout
                  ? `${stakeOpt.stake} USDT vs ${stakeOpt.stake} USDT → $${winPayout} winner pot (${SETTLEMENT.winnerPercent}%) · 0% draw fee`
                  : "0 USDT practice match · 100 free tactics levels & Free Coach AI"}
              </p>
              <div className="showcase-chip-row hidden sm:flex">
                <span className="showcase-mini-chip">
                  <Icon name="trophy" size={12} className="text-fg-win" />
                  <span>{winPayout ? `$${winPayout} pot` : "Free Coach"}</span>
                </span>
                <span className="showcase-mini-chip">
                  <Icon name="scales" size={12} className="text-fg-win" />
                  <span>0% draw fee</span>
                </span>
                <span className="showcase-mini-chip">
                  <Icon name="users-three" size={12} className="text-fg-win" />
                  <span>6-tier ref</span>
                </span>
              </div>
            </BlurCrossfade>
          </div>

          <div className="flex flex-row gap-2 border-t border-line pt-3">
            <a
              href={telegramShareHref}
              target="_blank"
              rel="noopener noreferrer"
              data-analytics-category="viral_share"
              data-analytics-label="telegram_duel_share"
              className="site-button site-button-primary inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-pill px-4 text-caption font-semibold"
            >
              <Icon name="telegram-logo" size={16} />
              <span>Send in Telegram</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              data-analytics-category="viral_share"
              data-analytics-label="telegram_duel_copy"
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-pill border px-3.5 sm:px-4 text-caption font-semibold transition-colors cursor-pointer ${
                copied
                  ? "border-mint-border bg-mint-tint text-fg-win"
                  : "border-line bg-surface text-fg hover:border-mint-border hover:text-fg-win"
              }`}
            >
              <Icon name={copied ? "check" : "copy"} size={15} />
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <p className="mt-2 text-caption text-fg-muted">
            18+ staked duels · Free opens Free Coach.
          </p>
        </div>
      </div>
    </MagicCard>
  );
}
