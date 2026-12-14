"use client";

import { useState } from "react";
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
    body: "Both players commit matching stakes from their in-app balance before the board unlocks. Drawn games and aborted first moves refund 100% cleanly.",
  },
  {
    id: "withdraw",
    step: "03",
    name: "1-tap HMAC bot confirmation",
    tag: "Tonviewer hash",
    body: "Request a payout anytime in Wallet and confirm it directly inside Telegram bot chat before release, then verify the transfer hash on Tonviewer.",
  },
] as const;

export function SettlementBreakdown() {
  const [activeStep, setActiveStep] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <>
      <Card className="bento-canopy flex h-full flex-col justify-between border border-line bg-surface">
        <div className="space-y-4">
          <div className="feature-card-meta border-b border-line pb-2.5">
            <Badge tone="neutral" icon="wallet">
              Wallet &amp; Custody Rails
            </Badge>
            <span className="feature-card-status">Separate from personal wallet</span>
          </div>

          <div>
            <h3 className="text-heading-sm font-medium tracking-tight">
              How your balance moves end-to-end
            </h3>
            <p className="mt-1 text-caption text-fg-muted">
              Platform balances sit securely between verified deposits and Telegram-confirmed payouts—tap each stage to inspect safeguards.
            </p>
          </div>

          <ul className="divide-y divide-line border-y border-line">
            {RAIL_STEPS.map((item, idx) => {
              const selected = activeStep === idx;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-expanded={selected}
                    onClick={() => setActiveStep(idx)}
                    className="flex w-full items-start gap-3 py-3 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-control border font-mono text-overline font-bold ${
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
                        <span className="font-mono text-overline font-semibold text-fg-win">
                          {item.tag}
                        </span>
                      </div>
                      {selected && (
                        <p className="mt-1.5 text-caption text-fg-muted leading-relaxed">
                          {item.body}
                        </p>
                      )}
                    </div>
                  </button>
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
          Web3Chess separates your personal wallet from your in-app platform balance. Review each step before transferring USDT on GRAM rails:
        </p>
        <ul className="space-y-2.5 text-fg">
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Deposit with ref_ comment:</strong> Copy the exact GRAM address and unique <code className="font-mono">ref_</code> memo from the Wallet tab so your transfer credits automatically.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Stakes locked until result:</strong> Both players’ equal stakes stay held by Web3Chess during play. Draws return 100% with 0% fee.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>1-Tap Bot Confirmation:</strong> Withdrawals require one-tap HMAC confirmation in the Telegram bot chat and can be verified via Tonviewer hash.</span>
          </li>
        </ul>
      </Modal>
    </>
  );
}
