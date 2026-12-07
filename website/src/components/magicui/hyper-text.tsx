"use client";

import { useEffect, useRef, useState } from "react";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%";

/**
 * Magic UI `HyperText` (lightweight, zero continuous loop):
 * Scrambles short labels/badges once on hover (and respects `prefers-reduced-motion`).
 */
export function HyperText({
  children,
  className = "",
  duration = 420,
}: {
  children: string;
  className?: string;
  duration?: number;
}) {
  const [scrambled, setScrambled] = useState<string | null>(null);
  const timerRef = useRef<number>(0);

  const scramble = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    window.clearInterval(timerRef.current);
    let step = 0;
    const totalSteps = Math.max(6, Math.round(duration / 32));
    timerRef.current = window.setInterval(() => {
      step += 1;
      const revealCount = Math.floor((step / totalSteps) * children.length);
      const next = children
        .split("")
        .map((char, idx) => {
          if (char === " " || char === "·" || idx < revealCount) return char;
          return ALPHABET[(idx * 7 + step * 3) % ALPHABET.length];
        })
        .join("");
      setScrambled(next);
      if (step >= totalSteps) {
        window.clearInterval(timerRef.current);
        setScrambled(null);
      }
    }, 32);
  };

  useEffect(() => () => window.clearInterval(timerRef.current), []);

  return (
    <span onMouseEnter={scramble} className={className}>
      {scrambled ?? children}
    </span>
  );
}
