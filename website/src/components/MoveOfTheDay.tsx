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

    const activate = () => setReady(true);

    // Mount immediately on any user scroll/interaction when approaching the board
    // so initial above-the-fold load stays free of chess.js / react-chessboard TBT.
    let observer: IntersectionObserver | null = null;
    const startObserving = () => {
      if (observer) return;
      if (!("IntersectionObserver" in window)) {
        activate();
        return;
      }
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            activate();
            observer?.disconnect();
          }
        },
        { rootMargin: "200px" },
      );
      observer.observe(node);
    };

    const onFirstIntent = () => {
      startObserving();
    };

    if (window.scrollY > 40) {
      startObserving();
    } else {
      window.addEventListener("scroll", onFirstIntent, { passive: true, once: true });
      window.addEventListener("pointerdown", onFirstIntent, { passive: true, once: true });
      window.addEventListener("keydown", onFirstIntent, { passive: true, once: true });
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onFirstIntent);
      window.removeEventListener("pointerdown", onFirstIntent);
      window.removeEventListener("keydown", onFirstIntent);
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
