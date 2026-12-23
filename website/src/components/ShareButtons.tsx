"use client";

import { useRef, useState, useEffect } from "react";
import { Icon } from "@/icons";
import { trackShareClick } from "@/lib/analytics";
import { Button, buttonClass } from "./ui/Button";
import { Input } from "./ui/Input";

export interface ShareLabels {
  heading: string;
  copy: string;
  copied: string;
  copyFallback: string;
  shareOnX: string;
  link: string;
}

export function ShareButtons({
  title,
  url,
  compact = false,
  labels,
}: {
  title: string;
  url: string;
  compact?: boolean;
  /** Article-language labels for a non-English article; English copy is used when omitted. */
  labels?: ShareLabels;
}) {
  const [status, setStatus] = useState("");
  const [showLink, setShowLink] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    // A copied URL belongs to one position; clear it when the puzzle changes.
    if (timer.current) clearTimeout(timer.current);
    const frame = requestAnimationFrame(() => {
      setStatus("");
      setShowLink(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [url]);
  const shareText = title + " — Web3Chess";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      trackShareClick("copy_link", compact ? "challenge" : "article", url);
      setStatus(labels?.copied ?? "Link copied. Your friend is up next.");
      setShowLink(false);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus(""), 4000);
    } catch {
      setShowLink(true);
      setStatus(labels?.copyFallback ?? "Select and copy the link below.");
    }
  }
  return (
    <div className="border-t border-line pt-4">
      <p className="mb-3 text-caption font-medium text-fg-muted">
        {compact ? "Make it a friendly rivalry" : labels?.heading ?? "Share this story"}
      </p>
      <div className={compact ? "flex flex-wrap gap-2" : "flex flex-wrap gap-2"}>
        <a
          href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackShareClick("telegram", compact ? "challenge" : "article", url)
          }
          className={buttonClass("secondary", compact ? "flex-1 min-w-[10.5rem] whitespace-nowrap px-3! sm:flex-none" : "", "sm")}
        >
          <Icon name="paper-plane-tilt" size={16} />
          {compact ? "Challenge friend" : "Telegram"}
        </a>
        <Button
          variant="secondary"
          onClick={copy}
          size="sm"
          className={compact ? "flex-1 min-w-[8.5rem] whitespace-nowrap px-3! sm:flex-none" : ""}
        >
          <Icon name="copy" size={16} />
          {labels?.copy ?? "Copy link"}
        </Button>
        {!compact && (
          <a
            href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackShareClick("x", "article", url)}
            className={buttonClass("secondary", "", "sm")}
          >
            {labels?.shareOnX ?? "Share on X"}
          </a>
        )}
      </div>
      {status && (
        <p role="status" className="mt-2 text-caption">
          {status}
        </p>
      )}
      {showLink && (
        <label className="mt-3 block text-caption">
          {labels?.link ?? "Challenge link"}
          <Input
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="mt-1"
          />
        </label>
      )}
    </div>
  );
}
