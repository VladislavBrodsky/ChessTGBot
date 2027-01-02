"use client";

import { useId, useState } from "react";
import { Card } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { Modal } from "./ui/Modal";
import { PlayButton } from "./PlayButton";
import { Icon } from "@/icons";

const RAIL_STEPS = [
  {
    id: "deposit",
    step: "01",
    name: "Deposit USDT with ref_ comment",
    tag: "Auto-credited",
    body: "Open Wallet inside Telegram, copy your unique ref_ memo, and verify token + network before transferring. Swaps in external wallets never auto-credit.",
  },
  {
    id: "lock",
    step: "02",
    name: "Equal stakes lock at move one",
    tag: "0% fee on draws",
    body: "Both players commit matching stakes from their in-app balance before the board unlocks. Drawn games and applicable first-move aborts refund both stakes.",
  },
  {
    id: "withdraw",
    step: "03",
    name: "Confirm withdrawal in Telegram",
    tag: "Tonviewer hash",
    body: "Request a payout in Wallet and confirm standard withdrawals in Telegram. Larger requests also require manual review. Verify the completed transfer hash on Tonviewer.",
  },
] as const;

export function SettlementBreakdown() {
  const [activeStep, setActiveStep] = useState<number | null>(0);
  const panelId = useId();
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <>
      <Card className="flex flex-col justify-between border border-line bg-surface">
        <div className="space-y-4">
          <div className="feature-card-meta border-b border-line pb-2.5">
            <Badge tone="neutral" icon="wallet">
              Wallet &amp; Custody Rails
            </Badge>
            <span className="feature-card-status truncate">In-app balance</span>
          </div>

          <div>
            <h3 className="text-heading-sm font-medium tracking-tight">
              How your balance moves end-to-end
            </h3>
            <p className="mt-1 text-body-sm text-fg-muted">
              Follow your app balance from deposit to match settlement and withdrawal. Select a stage to read its details.
            </p>
          </div>

          <ul className="affect-custody-list divide-y divide-line border-y border-line">
            {RAIL_STEPS.map((item, idx) => {
              const selected = activeStep === idx;
              return (
                <li key={item.id} className="affect-custody-item">
                  <button
                    type="button"
                    aria-expanded={selected}
                    aria-controls={`${panelId}-${item.id}`}
                    onClick={() => setActiveStep(selected ? null : idx)}
                    className="flex min-h-11 w-full items-start gap-3 py-3 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className={`relative z-10 mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-control border font-mono text-overline font-bold tabular-nums ${
                        selected
                          ? "border-mint-border bg-mint-tint text-fg-win"
                          : "border-line bg-inset text-fg-muted"
                      }`}
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-body-sm font-semibold text-fg">{item.name}</strong>
                        <span
                          className={`font-mono text-overline font-semibold uppercase ${
                            selected ? "text-fg-win" : "text-fg-muted"
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>
                    </div>
                    <Icon name="caret-right" size={16} className={`mt-1 shrink-0 text-fg-muted transition-transform ${selected ? "rotate-90" : ""}`} />
                  </button>
                  <p id={`${panelId}-${item.id}`} hidden={!selected} className="mb-3 ps-9 text-caption text-fg-muted leading-relaxed">
                    {item.body}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 text-caption text-fg-muted">
          <span className="flex items-center gap-1.5 font-semibold text-fg">
            <Icon name="shield-check" size={14} className="text-fg-win" />
            Stakes locked at match start
          </span>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="link-inline inline-flex min-h-11 items-center gap-1.5 font-semibold text-fg cursor-pointer bg-transparent border-0 p-0"
          >
            <Icon name="info" size={14} />
            Deposit &amp; payout guide
          </button>
        </div>
      </Card>

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        eyebrow="Wallet & Settlement · 18+"
        title="How USDT deposits & payouts work"
        icon="wallet"
        footer={
          <PlayButton
            size="md"
            trackingLocation="wagers_safety_modal"
            className="w-full"
          />
        }
      >
        <p>
          Web3Chess separates your personal wallet from your in-app platform balance. Review each step before transferring USDT on TON rails:
        </p>
        <ul className="space-y-2.5 text-fg">
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Deposit with ref_ comment:</strong> Copy the exact TON address and unique <code className="font-mono">ref_</code> memo from the Wallet tab so your transfer credits automatically.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Stakes locked until result:</strong> Both players’ equal stakes stay held by Web3Chess during play. Draws return 100% with 0% fee.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>1-Tap Bot Confirmation:</strong> Confirm standard withdrawals in the Telegram bot chat; larger requests also require manual review. Verify completed transfers using the Tonviewer hash.</span>
          </li>
        </ul>
      </Modal>
    </>
  );
}
