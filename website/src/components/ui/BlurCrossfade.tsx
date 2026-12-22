"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Affect UI-inspired BlurCrossfade primitive.
 * Smoothly morphs container height via useLayoutEffect while keyed incoming
 * content sharpens in over 210ms with cubic-bezier(0.22, 1, 0.36, 1).
 * Interruptible on rapid clicks and completely instant under prefers-reduced-motion.
 */
export function BlurCrossfade({
  contentKey,
  className = "",
  children,
}: {
  contentKey: string | number;
  className?: string;
  children: ReactNode;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const prevHeightRef = useRef<number | null>(null);
  const lastKeyRef = useRef<string | number>(contentKey);
  const timerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const inner = innerRef.current;
    if (!shell || !inner) return;

    const nextHeight = inner.getBoundingClientRect().height;
    const keyChanged = lastKeyRef.current !== contentKey;
    lastKeyRef.current = contentKey;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (
      !keyChanged ||
      reduced ||
      prevHeightRef.current === null ||
      Math.abs(prevHeightRef.current - nextHeight) < 1
    ) {
      prevHeightRef.current = nextHeight;
      shell.style.height = "";
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const fromHeight = prevHeightRef.current;
    prevHeightRef.current = nextHeight;

    shell.style.transition = "none";
    shell.style.height = `${fromHeight}px`;
    // Force reflow so the browser commits the starting height before morphing.
    void shell.offsetHeight;
    shell.style.transition = "";
    shell.style.height = `${nextHeight}px`;

    timerRef.current = window.setTimeout(() => {
      if (shellRef.current) {
        shellRef.current.style.height = "";
      }
      timerRef.current = null;
    }, 240);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [contentKey]);

  return (
    <div ref={shellRef} className={`blur-crossfade-shell ${className}`}>
      <div ref={innerRef} className="blur-crossfade-inner">
        <div key={contentKey} className="blur-crossfade-enter">
          {children}
        </div>
      </div>
    </div>
  );
}
