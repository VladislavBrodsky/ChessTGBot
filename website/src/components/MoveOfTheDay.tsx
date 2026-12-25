"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Card } from "./ui/Card";
import { ChallengePlaceholder } from "./ChallengePlaceholder";
import { ChallengeBoundary } from "./ChallengeBoundary";
const Challenge = dynamic(
  () => import("./ChessChallenge").then((m) => m.ChessChallenge),
  { ssr: false, loading: () => <ChallengePlaceholder /> },
);

/** Defer the rules engine and board until this section approaches the viewport. */
export function MoveOfTheDay({
  headingId,
  headingAs,
}: {
  headingId?: string;
  headingAs?: "h2" | "h3";
} = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return;
    const node = ref.current;
    if (!node) return;

    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const activate = () => {
      if (idleTimer !== null) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
      setReady(true);
    };

    const scheduleActivate = () => {
      if (idleTimer !== null) return;
      // Defer heavy chess.js + react-chessboard hydration past initial LCP/TBT window
      // unless the user interacts first (handled by pointer/focus listeners below).
      idleTimer = setTimeout(() => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(() => activate(), { timeout: 1500 });
        } else {
          activate();
        }
      }, 1500);
    };

    if (!("IntersectionObserver" in window)) {
      scheduleActivate();
      return () => {
        if (idleTimer !== null) clearTimeout(idleTimer);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          scheduleActivate();
          observer.disconnect();
        }
      },
      { rootMargin: "0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (idleTimer !== null) clearTimeout(idleTimer);
    };
  }, [ready]);
  return (
    <Card
      className="challenge-card border border-line min-w-0 p-4! sm:p-6! lg:p-7!"
      data-interactive-workspace
      onPointerDown={!ready ? () => setReady(true) : undefined}
      onFocus={!ready ? () => setReady(true) : undefined}
    >
      <div ref={ref}>
        <ChallengeBoundary>
          {ready ? (
            <Challenge headingId={headingId} headingAs={headingAs} />
          ) : (
            <ChallengePlaceholder headingId={headingId} headingAs={headingAs} />
          )}
        </ChallengeBoundary>
      </div>
    </Card>
  );
}
