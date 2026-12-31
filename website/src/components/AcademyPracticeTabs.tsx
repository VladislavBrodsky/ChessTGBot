"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/icons";
import { Eyebrow } from "@/components/ui/Badge";

const ArenaMatchPreview = dynamic(
  () => import("@/components/home/ArenaMatchPreview").then((m) => m.ArenaMatchPreview),
  {
    loading: () => (
      <div className="rounded-card border border-line bg-surface p-8 text-center text-body-sm text-fg-muted">
        Loading Grandmaster Tactical Replay Theater...
      </div>
    ),
  },
);

export function AcademyPracticeTabs({
  challengeSection,
  openingSection,
}: {
  challengeSection: ReactNode;
  openingSection: ReactNode;
}) {
  const [tab, setTab] = useState<"puzzle" | "opening" | "replay">("puzzle");
  const [replayMounted, setReplayMounted] = useState(false);

  const selectTab = (next: "puzzle" | "opening" | "replay") => {
    if (next === "replay") setReplayMounted(true);
    setTab(next);
  };

  useEffect(() => {
    let frame = 0;
    const showBoard = (hash: string) => {
      cancelAnimationFrame(frame);
      if (hash !== "#challenge" && hash !== "#openings" && hash !== "#replay") return;
      const next = hash === "#openings" ? "opening" : hash === "#replay" ? "replay" : "puzzle";
      if (next === "replay") setReplayMounted(true);
      setTab(next);
      // Native hash scrolling runs before React can reveal a hidden board.
      frame = requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
      });
    };
    const syncFromHash = () => showBoard(window.location.hash);
    const onAnchor = (event: MouseEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link?.getAttribute("href") === window.location.hash) syncFromHash();
    };
    syncFromHash();
    document.addEventListener("click", onAnchor);
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onAnchor);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, []);

  const showReplay = tab === "replay";

  return (
    <div className="space-y-6" data-interactive-workspace>
      <div
        className="grid grid-cols-3 gap-1.5 rounded-control border border-line bg-inset p-1 lg:max-w-[34rem]"
        role="group"
        aria-label="Choose interactive board"
      >
        <button
          type="button"
          aria-pressed={tab === "puzzle"}
          onClick={() => selectTab("puzzle")}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border px-2 sm:px-3 text-caption font-semibold transition-colors cursor-pointer ${
            tab === "puzzle" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
          }`}
        >
          <Icon name="target" size={14} className="hidden shrink-0 sm:inline" />
          <span>Daily Puzzle</span>
        </button>
        <button
          type="button"
          aria-pressed={tab === "opening"}
          onClick={() => selectTab("opening")}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border px-2 sm:px-3 text-caption font-semibold transition-colors cursor-pointer ${
            tab === "opening" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
          }`}
        >
          <Icon name="strategy" size={14} className="hidden shrink-0 sm:inline" />
          <span>Opening Lab</span>
        </button>
        <button
          type="button"
          aria-pressed={showReplay}
          onClick={() => selectTab("replay")}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border px-2 sm:px-3 text-caption font-semibold transition-colors cursor-pointer ${
            showReplay ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted hover:text-fg"
          }`}
        >
          <Icon name="trophy" size={14} className="hidden shrink-0 sm:inline" />
          <span>GM Replay</span>
        </button>
      </div>

      {/* Keep #challenge and #openings in DOM for SEO fragment checks and instant hash scrolling. */}
      <div className={tab === "puzzle" ? "block" : "hidden"}>{challengeSection}</div>
      <div className={tab === "opening" ? "block" : "hidden"}>{openingSection}</div>
      <section
        id="replay"
        aria-labelledby="gm-replay-heading"
        className={showReplay ? "block" : "hidden"}
      >
        <div className="section-split items-start">
          <div className="section-head space-y-2">
            <Eyebrow icon="trophy">Grandmaster finishes</Eyebrow>
            <h2 id="gm-replay-heading" className="editorial-title">
              Grandmaster tactical replays
            </h2>
            <p className="max-w-[44ch] section-lead text-fg-muted">
              Step through three classic four-ply finishes — Fried Liver Attack, Morphy&apos;s Opera House Mate, and Philidor&apos;s Smothered Mate — with a live evaluation bar, tactical arrows, and optional wooden piece audio
            </p>
            <p className="pt-1 text-caption text-fg-muted">
              Use the move buttons or your Left and Right arrow keys to scrub each position.
            </p>
          </div>
          <div className="min-w-0">
            {replayMounted && <ArenaMatchPreview />}
          </div>
        </div>
      </section>
    </div>
  );
}
