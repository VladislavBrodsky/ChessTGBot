"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const REVEAL_SELECTOR =
  ".home-main > .home-section, .page-flow > section, .marketing-bento > .reward-panel, .detail-grid > .detail-card, .arena-bento > .arena-card";

/**
 * Progressive-enhancement coordinator mounted once in RootLayout:
 * 1. Fallback IntersectionObserver for browsers without CSS `animation-timeline: view()`.
 * 2. Delegated zero-re-render pointer spotlight (`--spot-x`, `--spot-y`) on `.site-card`
 *    for desktop fine-pointer devices (Magic UI `MagicCard` pattern without hydrating Server Cards).
 */
export function ScrollRevealObserver() {
  const path = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const motionAllowed = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let frame = 0;
    let activeCard: HTMLElement | null = null;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(".site-card") ?? null;
      if (activeCard && activeCard !== target) {
        activeCard.style.setProperty("--spot-opacity", "0");
      }
      activeCard = target;
      if (!target) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        target.style.setProperty("--spot-x", `${clientX - rect.left}px`);
        target.style.setProperty("--spot-y", `${clientY - rect.top}px`);
        target.style.setProperty("--spot-opacity", "1");
      });
    };

    const onPointerLeaveWindow = () => {
      if (activeCard) {
        activeCard.style.setProperty("--spot-opacity", "0");
        activeCard = null;
      }
    };

    if (finePointer && motionAllowed) {
      document.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("pointerleave", onPointerLeaveWindow);
    }

    let observer: IntersectionObserver | null = null;
    if (
      motionAllowed &&
      (typeof CSS === "undefined" ||
        !CSS.supports("(animation-timeline: view()) and (animation-range: entry)"))
    ) {
      const targets = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
      if (targets.length > 0) {
        document.documentElement.dataset.scrollFallback = "true";
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                (entry.target as HTMLElement).dataset.scrollEntered = "true";
                observer?.unobserve(entry.target);
              }
            }
          },
          { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
        );
        for (const el of targets) {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.95) {
            el.dataset.scrollEntered = "true";
          } else {
            observer.observe(el);
          }
        }
      }
    }

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeaveWindow);
      observer?.disconnect();
    };
  }, [path]);

  return null;
}
