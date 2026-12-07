"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { PlayButton } from "./PlayButton";

/** Sticky bottom CTA on phones, after the hero scrolls away. Respects the iOS safe area. */
export function MobileCta() {
  const [show, setShow] = useState(false);
  const path = usePathname();

  useEffect(() => {
    let frame = 0;
    const mobile = window.matchMedia("(max-width: 1023px)");
    const update = () => {
      if (!mobile.matches) {
        setShow(false);
        return;
      }
      const heroActions = document.querySelector<HTMLElement>(
        ".hero-actions, .page-hero-details",
      );
      const footer = document.querySelector("footer");
      const heroPassed = heroActions
        ? heroActions.getBoundingClientRect().bottom <= 0
        : window.scrollY > 560;
      const nearFooter = footer
        ? footer.getBoundingClientRect().top <= window.innerHeight + 24
        : false;
      const editing = document.activeElement?.matches(
        'input, textarea, select, [contenteditable="true"]',
      );
      const workspaces = document.querySelectorAll<HTMLElement>("[data-interactive-workspace]");
      const workspaceVisible = Array.from(workspaces).some((workspace) => {
        const bounds = workspace.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 && bounds.top < window.innerHeight && bounds.bottom > 0;
      });
      // Hide while reading an expanded FAQ accordion overlapping the bottom bar
      const openDetails = document.querySelectorAll<HTMLElement>("details[open]");
      const openFaqOverlaps = Array.from(openDetails).some((detail) => {
        const bounds = detail.getBoundingClientRect();
        return bounds.height > 0 && bounds.top < window.innerHeight && bounds.bottom > window.innerHeight - 96;
      });
      // Do not duplicate CTA when an inline play button is already visible in viewport
      const inlineCtas = document.querySelectorAll<HTMLElement>(
        '[data-track-cta="play_in_telegram"]:not([data-mobile-cta] *)',
      );
      const inlineCtaVisible = Array.from(inlineCtas).some((btn) => {
        const bounds = btn.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 && bounds.top < window.innerHeight + 20 && bounds.bottom > -20;
      });
      setShow(heroPassed && !nearFooter && !editing && !workspaceVisible && !openFaqOverlaps && !inlineCtaVisible);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    const mutationObserver = new MutationObserver(schedule);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    return () => {
      cancelAnimationFrame(frame);
      mutationObserver.disconnect();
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
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/92 backdrop-blur-lg px-4 pt-2.5 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] transition-all duration-300 lg:hidden ${
        show ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
      }`}
      style={{
        paddingBottom: "max(0.75rem, var(--site-safe-bottom))",
        paddingInline: "var(--site-safe-gutter)",
      }}
    >
      <div className="mb-1.5 flex items-center justify-center gap-2 text-caption font-medium text-fg-muted">
        <span className="inline-block size-1.5 rounded-full bg-win-fill" aria-hidden="true" />
        <span>Free Coach · 95% Winner Pot · Telegram Mini App</span>
      </div>
      <PlayButton trackingLocation="sticky_mobile_dock" size="md" className="w-full" />
    </div>
  );
}
