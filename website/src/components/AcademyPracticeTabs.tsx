"use client";

import { useEffect, useState, type ReactNode } from "react";

export function AcademyPracticeTabs({
  challengeSection,
  openingSection,
}: {
  challengeSection: ReactNode;
  openingSection: ReactNode;
}) {
  const [tab, setTab] = useState<"puzzle" | "opening">("puzzle");

  useEffect(() => {
    let frame = 0;
    const showBoard = (hash: string) => {
      cancelAnimationFrame(frame);
      if (hash !== "#challenge" && hash !== "#openings") return;
      setTab(hash === "#openings" ? "opening" : "puzzle");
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

  return (
    <div className="space-y-6" data-interactive-workspace>
      <div
        className="grid grid-cols-2 gap-1.5 rounded-control border border-line bg-inset p-1 lg:hidden"
        role="group"
        aria-label="Choose interactive board"
      >
        <button
          type="button"
          aria-pressed={tab === "puzzle"}
          onClick={() => setTab("puzzle")}
          className={`min-h-11 rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
            tab === "puzzle" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted"
          }`}
        >
          Daily Puzzle
        </button>
        <button
          type="button"
          aria-pressed={tab === "opening"}
          onClick={() => setTab("opening")}
          className={`min-h-11 rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
            tab === "opening" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted"
          }`}
        >
          Italian Opening
        </button>
      </div>

      <div className={tab === "puzzle" ? "block" : "hidden lg:block"}>{challengeSection}</div>
      <div className={tab === "opening" ? "block" : "hidden lg:block"}>{openingSection}</div>
    </div>
  );
}
