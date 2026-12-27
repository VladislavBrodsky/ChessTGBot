"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { PlayButton } from "./PlayButton";

/**
 * Sticky bottom CTA on phones, after the hero scrolls away. Respects the iOS safe area.
 * Lazily attaches DOM/Resize observers on first scroll so initial page hydration incurs 0ms layout scan.
 */
export function MobileCta() {
  const [show, setShow] = useState(false);
  const path = usePathname();

  useEffect(() => {
    let frame = 0;
    let observersReady = false;
    let mutationObserver: MutationObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const mobile = window.matchMedia("(max-width: 1023px)");
    const main = document.querySelector("main");
    const heroActions = main?.querySelector(".hero-actions, .page-hero-details");
    const footer = document.querySelector("footer.shell-wide");
    const blockers = new Set<Element>();

    const observeBlockers = () => {
      blockers.clear();
      main
        ?.querySelectorAll(
          '[data-interactive-workspace], [data-track-cta="play_in_telegram"], details[open], .detail-slider-bar',
        )
        .forEach((element) => blockers.add(element));
    };

    const ensureObservers = () => {
      if (observersReady || !main) return;
      observersReady = true;
      observeBlockers();
      mutationObserver = new MutationObserver((records) => {
        if (!mobile.matches) return;
        if (
          records.some(
            (record) =>
              record.type === "attributes" ||
              [...record.addedNodes, ...record.removedNodes].some(
                (node) => node instanceof HTMLElement,
              ),
          )
        ) {
          observeBlockers();
          schedule();
        }
      });
      mutationObserver.observe(main, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["open"],
      });
      resizeObserver = new ResizeObserver(() => schedule());
      resizeObserver.observe(main);
    };

    const update = () => {
      frame = 0;
      if (!mobile.matches || window.scrollY < 48) {
        setShow((prev) => (prev ? false : prev));
        return;
      }
      ensureObservers();
      const heroPassed = heroActions
        ? heroActions.getBoundingClientRect().bottom <= 0
        : window.scrollY > 560;
      const nearFooter = footer
        ? footer.getBoundingClientRect().top <= window.innerHeight + 24
        : false;
      const editing = document.activeElement?.matches(
        'input, textarea, select, [contenteditable="true"]',
      );
      if (!heroPassed || nearFooter || editing || document.querySelector("dialog[open]")) {
        setShow((prev) => (prev ? false : prev));
        return;
      }
      const bottom = window.innerHeight;
      for (const element of blockers) {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.top >= bottom + 16 || rect.bottom <= 0) continue;
        if (element.matches("details, .detail-slider-bar") && rect.bottom <= bottom - 96) continue;
        setShow((prev) => (prev ? false : prev));
        return;
      }
      const focus = document.activeElement;
      const obscured =
        focus && main?.contains(focus) && focus.getBoundingClientRect().bottom > bottom - 96;
      const next = !obscured;
      setShow((prev) => (prev === next ? prev : next));
    };

    const schedule = () => {
      if (!frame && mobile.matches) frame = requestAnimationFrame(update);
    };

    const refresh = () => {
      if (mobile.matches && window.scrollY >= 48) {
        ensureObservers();
        observeBlockers();
      }
      update();
    };

    mobile.addEventListener("change", refresh);
    if (window.scrollY >= 48) refresh();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);

    return () => {
      cancelAnimationFrame(frame);
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      mobile.removeEventListener("change", refresh);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
    };
  }, [path]);

  return (
    <div
      data-mobile-cta
      inert={!show}
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-line px-4 pt-2.5 transition-transform duration-200 lg:hidden ${
        show ? "translate-y-0" : "translate-y-full pointer-events-none"
      }`}
      style={{
        paddingBottom: "max(0.75rem, var(--site-safe-bottom))",
        paddingInline: "var(--site-safe-gutter)",
      }}
    >
      <div className="mx-auto max-w-md">
        <PlayButton trackingLocation="sticky_mobile_dock" size="md" className="w-full" />
      </div>
    </div>
  );
}
