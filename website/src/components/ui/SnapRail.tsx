"use client";

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/icons";

interface SnapRailProps {
  as?: "div" | "ul" | "ol";
  className?: string;
  label: string;
  /** Viewport breakpoint above which the rail becomes a grid and hides slider controls. */
  breakpoint?: "sm" | "md" | "lg";
  children: ReactNode;
}

/**
 * Shared mobile horizontal scroll-snap track with expanding pill markers and Previous/Next arrows.
 * Renders cleanly as a `div` or `ul` and hides its control bar once desktop grid layout takes over.
 */
export function SnapRail({
  as = "div",
  className = "",
  label,
  breakpoint = "sm",
  children,
}: SnapRailProps) {
  const count = Children.count(children);
  const trackRef = useRef<HTMLDivElement & HTMLUListElement & HTMLOListElement>(null);
  const pendingIndexRef = useRef<number | null>(null);
  const settledIndexRef = useRef<number>(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const getTargetScrollLeft = useCallback((track: HTMLElement, index: number) => {
    const child = track.children[index] as HTMLElement | undefined;
    if (!child) return 0;
    const firstChild = track.children[0] as HTMLElement | undefined;
    const padStart = firstChild ? firstChild.offsetLeft : 0;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    return Math.min(Math.max(0, child.offsetLeft - padStart), maxScroll);
  }, []);

  const computeNearestIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return 0;
    const current = track.scrollLeft;
    let bestIndex = 0;
    let bestDist = Infinity;
    for (let i = 0; i < track.children.length; i++) {
      const target = getTargetScrollLeft(track, i);
      const dist = Math.abs(target - current);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }
    return bestIndex;
  }, [getTargetScrollLeft]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || count < 2) return;

    let rafId = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const supportsScrollEnd = "onscrollend" in window;

    const onSettle = () => {
      const idx = computeNearestIndex();
      pendingIndexRef.current = null;
      setActiveIndex(idx);
      if (idx !== settledIndexRef.current) {
        settledIndexRef.current = idx;
        setAnnouncement(`Item ${idx + 1} of ${count}`);
      }
    };

    const onScroll = () => {
      if (pendingIndexRef.current === null && !rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          const idx = computeNearestIndex();
          setActiveIndex((prev) => (prev === idx ? prev : idx));
        });
      }
      if (!supportsScrollEnd) {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(onSettle, 140);
      }
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener("scrollend", onSettle as EventListener, { passive: true });
    }
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
      track.removeEventListener("scroll", onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", onSettle as EventListener);
      }
    };
  }, [computeNearestIndex, count]);

  const scrollToSlide = (targetIndex: number) => {
    const track = trackRef.current;
    if (!track || count < 2) return;
    const normalized = ((targetIndex % count) + count) % count;

    pendingIndexRef.current = normalized;
    setActiveIndex(normalized);

    const destination = getTargetScrollLeft(track, normalized);
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    track.scrollTo({
      left: destination,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  const hideClass =
    breakpoint === "lg" ? "lg:hidden" : breakpoint === "md" ? "md:hidden" : "sm:hidden";

  const TrackTag = as;

  return (
    <div
      className="detail-slider-region"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <TrackTag
        ref={trackRef}
        className={className}
        tabIndex={0}
      >
        {children}
      </TrackTag>

      {count > 1 && (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {announcement}
          </p>
          <div className={`detail-slider-bar ${hideClass}`} aria-label={`${label} controls`}>
            <div className="detail-slider-progress">
              <div className="detail-slider-markers" role="group" aria-label="Choose a card">
                {Array.from({ length: count }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className="detail-slider-dot"
                    aria-label={`Go to card ${index + 1} of ${count}`}
                    aria-current={activeIndex === index ? "true" : undefined}
                    onClick={() => scrollToSlide(index)}
                  >
                    <span aria-hidden="true" />
                  </button>
                ))}
              </div>
              <span className="detail-slider-count" aria-hidden="true">
                {pad(activeIndex + 1)} / {pad(count)}
              </span>
            </div>

            <div className="detail-slider-arrows">
              <button
                type="button"
                className="detail-slider-arrow"
                aria-label="Previous card"
                disabled={count < 3 && activeIndex === 0}
                onClick={() => scrollToSlide((pendingIndexRef.current ?? activeIndex) - 1)}
              >
                <Icon name="arrow-left" size={16} />
              </button>
              <button
                type="button"
                className="detail-slider-arrow"
                aria-label="Next card"
                disabled={count < 3 && activeIndex === count - 1}
                onClick={() => scrollToSlide((pendingIndexRef.current ?? activeIndex) + 1)}
              >
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
