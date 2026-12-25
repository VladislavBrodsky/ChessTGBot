"use client";

import { useState } from "react";
import Link from "next/link";
import { FogBoard } from "@/components/FogBoard";
import { Icon } from "@/icons";
import { trackShareClick } from "@/lib/analytics";

interface ChessPositionCardProps {
  fen: string;
  caption?: string;
}

export function ChessPositionCard({ fen, caption }: ChessPositionCardProps) {
  const [copied, setCopied] = useState(false);
  const activeColor = fen.trim().split(/\s+/)[1];
  const turnLabel = activeColor === "b" ? "Black to move" : "White to move";

  async function handleCopyFen() {
    try {
      await navigator.clipboard.writeText(fen);
      setCopied(true);
      trackShareClick("copy_link", "article_fen", fen);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts.
    }
  }

  return (
    <figure className="my-6 min-w-0 rounded-media border border-line bg-inset p-3 sm:p-5">
      <div className="mx-auto mb-3 flex max-w-[380px] flex-wrap items-center justify-between gap-2 text-caption">
        <span className="inline-flex items-center gap-2 font-mono font-medium text-fg">
          <span
            aria-hidden="true"
            className={`size-2.5 rounded-full border border-line-strong ${
              activeColor === "b" ? "bg-fg" : "bg-white"
            }`}
          />
          {turnLabel}
        </span>
        <button
          type="button"
          onClick={handleCopyFen}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border border-line bg-surface px-3 text-caption font-medium text-fg transition-colors hover:border-mint-border hover:text-fg-win"
          aria-label="Copy FEN position string"
        >
          <Icon name={copied ? "check" : "copy"} size={14} className={copied ? "text-fg-win" : undefined} />
          <span>{copied ? "FEN copied" : "Copy FEN"}</span>
        </button>
      </div>

      <div className="mx-auto max-w-[340px] sm:max-w-[380px]">
        <FogBoard position={fen} label={caption || "Chess tactical diagram"} showNotation />
      </div>

      {caption && (
        <figcaption className="mt-4 text-center font-mono text-caption text-fg-muted">
          {caption}
        </figcaption>
      )}

      <div className="mx-auto mt-4 flex max-w-[380px] flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption">
        <span className="text-fg-muted">Sharpen tactics free</span>
        <Link
          href="/academy#challenge"
          className="inline-flex min-h-11 items-center gap-1 font-semibold text-fg-win transition-colors hover:underline"
        >
          <span>Practise in Academy</span>
          <Icon name="arrow-right" size={14} />
        </Link>
      </div>
    </figure>
  );
}
