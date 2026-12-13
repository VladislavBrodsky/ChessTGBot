"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";

export function FairPlayAuditButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        onClick={() => setOpen(true)}
      >
        <Icon name="shield-check" size={18} />
        How game review works
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Integrity & Anti-Collusion"
        title="How Web3Chess audits suspicious play"
        icon="shield-check"
        footer={
          <PlayButton
            size="md"
            trackingLocation="fair_play_audit_modal"
            className="w-full"
          />
        }
      >
        <p>
          Server move validation proves every move is legal and keeps clocks tamper-proof, while matchmaking enforces structural anti-collusion guards on every wagered game:
        </p>
        <ul className="space-y-2.5 text-fg">
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Pairing protections:</strong> Wager matchmaking never pairs two accounts on the same IP address, a referrer with their own referral, or your last five wager opponents.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Full move-list archive:</strong> Every finished game stores its complete move history and timestamps on the backend.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-fg-win" />
            <span><strong>Report any match:</strong> Note the Match ID and message support in Telegram bot chat so the game can be reviewed move by move.</span>
          </li>
        </ul>
      </Modal>
    </>
  );
}
