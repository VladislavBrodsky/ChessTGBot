"use client";

import { useState, type ReactNode } from "react";

export function PlayCardsGrid({
  telegramCard,
  browserCard,
}: {
  telegramCard: ReactNode;
  browserCard: ReactNode;
}) {
  const [platform, setPlatform] = useState<"telegram" | "browser">("telegram");

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-control border border-line bg-inset p-1 md:hidden" role="tablist" aria-label="Choose launch platform">
        <button
          type="button"
          role="tab"
          aria-selected={platform === "telegram"}
          onClick={() => setPlatform("telegram")}
          className={`min-h-10 rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
            platform === "telegram" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted"
          }`}
        >
          Telegram App
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={platform === "browser"}
          onClick={() => setPlatform("browser")}
          className={`min-h-10 rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
            platform === "browser" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted"
          }`}
        >
          Desktop Browser
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className={platform === "telegram" ? "grid" : "hidden md:grid"}>{telegramCard}</div>
        <div className={platform === "browser" ? "grid" : "hidden md:grid"}>{browserCard}</div>
      </div>
    </div>
  );
}
