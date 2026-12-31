"use client";

import { useState } from "react";
import { MagicCard } from "@/components/magicui/magic-card";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { Icon } from "@/icons";
import {
  SETTLEMENT,
  WEBSITE_CAMPAIGNS,
  telegramLink,
  winnerReceives,
} from "@/lib/config";

interface DuelStakeOption {
  id: "free" | "5" | "25";
  label: string;
  stake: number;
}

const DUEL_STAKES: readonly DuelStakeOption[] = [
  { id: "free", label: "Free", stake: 0 },
  { id: "5", label: "$5", stake: 5 },
  { id: "25", label: "$25", stake: 25 },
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

/** Minimalist 1-tap Telegram Duel invite composer: two quiet segmented rails, one clear math line, one action row. */
export function InstantDuelInvite() {
  const [stakeId, setStakeId] = useState<DuelStakeOption["id"]>("5");
  const [paceId, setPaceId] = useState<DuelPaceOption["id"]>("3+0");
  const [copied, setCopied] = useState(false);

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
      className="mt-4 border border-line bg-surface p-5 sm:p-6"
      data-interactive-workspace
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-8">
        {/* Left: Calm Title + Two Clean Flat Segmented Pickers */}
        <div className="min-w-0 space-y-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-title font-semibold tracking-tight text-fg">
                Challenge a friend in Telegram
              </h3>
              <span className="font-mono text-overline uppercase text-fg-muted">
                {SETTLEMENT.referralFeePercent}% referral pool
              </span>
            </div>
            <p className="text-caption text-fg-muted">
              Pick a stake and clock to drop a match link into any chat.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div
              role="group"
              aria-label="Choose duel stake mode"
              className="grid grid-cols-3 gap-1 rounded-control border border-line bg-inset p-1"
            >
              {DUEL_STAKES.map((item) => {
                const active = stakeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStakeId(item.id)}
                    className={`min-h-11 rounded-control font-mono text-caption font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? "bg-mint-tint text-fg-win border border-mint-border"
                        : "border border-transparent text-fg-muted hover:text-fg"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Choose duel time control"
              className="grid grid-cols-3 gap-1 rounded-control border border-line bg-inset p-1"
            >
              {DUEL_PACES.map((item) => {
                const active = paceId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPaceId(item.id)}
                    className={`min-h-11 rounded-control font-mono text-caption font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? "bg-mint-tint text-fg-win border border-mint-border"
                        : "border border-transparent text-fg-muted hover:text-fg"
                    }`}
                  >
                    {item.clock}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Single Clear Live Equation + Split Action Row (zero nested preview boxes) */}
        <div className="min-w-0 space-y-4 border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div aria-live="polite">
            <BlurCrossfade contentKey={`${stakeId}-${paceId}`} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-heading-sm font-semibold tabular-nums text-fg">
                  {winPayout ? `$${winPayout} winner pot` : "Free Coach practice"}
                </strong>
                <span className="font-mono text-caption font-semibold text-fg-win">
                  {paceOpt.clock} {paceOpt.name}
                </span>
              </div>
              <p className="text-caption text-fg-muted">
                {winPayout
                  ? `${stakeOpt.stake} vs ${stakeOpt.stake} USDT · ${SETTLEMENT.winnerPercent}% to winner · 0% draw fee`
                  : "0 USDT stake · 100 free tactics levels & Free Coach AI"}
              </p>
            </BlurCrossfade>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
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
                className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-pill border px-4 text-caption font-semibold transition-colors cursor-pointer ${
                  copied
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-line bg-inset text-fg hover:border-line-strong"
                }`}
              >
                <Icon name={copied ? "check" : "copy"} size={15} />
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <p className="text-caption text-fg-muted">
              18+ staked duels · Free mode opens Free Coach.
            </p>
          </div>
        </div>
      </div>
    </MagicCard>
  );
}
