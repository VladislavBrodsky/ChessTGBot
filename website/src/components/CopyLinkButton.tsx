"use client";

import { useRef, useState } from "react";
import { Icon } from "@/icons";
import { buttonClass } from "@/components/ui/button-styles";

/** One-tap "copy the bot link" next to the QR handoff, with a polite confirmation for screen readers. */
export function CopyLinkButton({ href, label = "Copy bot link" }: { href: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button type="button" onClick={copy} className={buttonClass("secondary", "shrink-0", "md")}>
        <Icon name={copied ? "check" : "copy"} size={16} />
        {copied ? "Link copied" : label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Bot link copied to clipboard" : ""}
      </span>
    </>
  );
}
