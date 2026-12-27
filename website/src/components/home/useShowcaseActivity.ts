"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Shared lifecycle for optional showcase motion: viewport, tab visibility, and preference.
 * Avoids triggering React state updates on mount while offscreen or inside closed `<details>`
 * so initial page hydration stays free of cascading re-renders.
 */
export function useShowcaseActivity() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const node = ref.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncEnv = () => {
      const nextFg = !document.hidden;
      const nextRed = preference.matches;
      setForeground((prev) => (prev === nextFg ? prev : nextFg));
      setReduced((prev) => (prev === nextRed ? prev : nextRed));
    };

    let envAttached = false;
    const attachEnv = () => {
      if (envAttached) return;
      envAttached = true;
      syncEnv();
      document.addEventListener("visibilitychange", syncEnv);
      preference.addEventListener("change", syncEnv);
    };

    const observer =
      node && "IntersectionObserver" in window
        ? new IntersectionObserver(([entry]) => {
            const isVis = entry.isIntersecting;
            if (isVis) attachEnv();
            setVisible((prev) => (prev === isVis ? prev : isVis));
          })
        : null;

    if (observer && node) {
      observer.observe(node);
    } else {
      attachEnv();
      setVisible(true);
    }

    return () => {
      observer?.disconnect();
      if (envAttached) {
        document.removeEventListener("visibilitychange", syncEnv);
        preference.removeEventListener("change", syncEnv);
      }
    };
  }, []);

  return { ref, visible, foreground, reduced, active: visible && foreground && !reduced };
}
