"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Shared Affect UI-style gliding indicator hook.
 * Measures the active `[aria-pressed="true"]` (or custom selector) child inside `containerRef`,
 * updates CSS custom properties directly on the DOM node (zero React re-renders during resize),
 * and skips transition on first mount so initial paint never slides in from (0,0).
 */
export function useGlideIndicator(
  containerRef: RefObject<HTMLElement | null>,
  activeKey: string | number | null | undefined,
  options?: {
    selector?: string;
    xVar?: string;
    yVar?: string;
    wVar?: string;
    hVar?: string;
    activeAttr?: string;
    readyAttr?: string;
  },
) {
  const selector = options?.selector ?? '[aria-pressed="true"]';
  const xVar = options?.xVar ?? "--g-x";
  const yVar = options?.yVar ?? "--g-y";
  const wVar = options?.wVar ?? "--g-w";
  const hVar = options?.hVar ?? "--g-h";
  const activeAttr = options?.activeAttr ?? "data-glide-active";
  const readyAttr = options?.readyAttr ?? "data-glide-ready";
  const mountedRef = useRef(false);

  const measure = () => {
    const container = containerRef.current;
    if (!container) return;
    const active = container.querySelector<HTMLElement>(selector);
    if (!active) {
      container.removeAttribute(activeAttr);
      return;
    }
    const cRect = container.getBoundingClientRect();
    const aRect = active.getBoundingClientRect();
    if (!aRect.width || !aRect.height) return;
    const x = aRect.left - cRect.left + container.scrollLeft;
    const y = aRect.top - cRect.top + container.scrollTop;
    container.style.setProperty(xVar, `${x}px`);
    container.style.setProperty(yVar, `${y}px`);
    container.style.setProperty(wVar, `${aRect.width}px`);
    container.style.setProperty(hVar, `${aRect.height}px`);
    container.setAttribute(activeAttr, "true");
  };

  useLayoutEffect(() => {
    measure();
    if (!mountedRef.current) {
      mountedRef.current = true;
      const frame = window.requestAnimationFrame(() => {
        containerRef.current?.setAttribute(readyAttr, "true");
      });
      return () => window.cancelAnimationFrame(frame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(container);
    for (const child of Array.from(container.children)) {
      if (child instanceof HTMLElement && !child.hasAttribute("aria-hidden")) {
        observer.observe(child);
      }
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);
}
