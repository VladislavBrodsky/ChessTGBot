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
    const syncFromHash = () => {
      if (window.location.hash === "#openings") {
        setTab("opening");
        requestAnimationFrame(() => {
          document.getElementById("openings")?.scrollIntoView({ behavior: "smooth" });
        });
      } else if (window.location.hash === "#challenge") {
        setTab("puzzle");
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  return (
    <div className="space-y-6">
      <div
        className="grid grid-cols-2 gap-1.5 rounded-control border border-line bg-inset p-1 lg:hidden"
        role="tablist"
        aria-label="Choose interactive board"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "puzzle"}
          onClick={() => setTab("puzzle")}
          className={`min-h-11 rounded-control border px-3 text-caption font-semibold transition-colors cursor-pointer ${
            tab === "puzzle" ? "border-mint-border bg-mint-tint text-fg-win" : "border-transparent text-fg-muted"
          }`}
        >
          Daily Puzzle
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "opening"}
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
