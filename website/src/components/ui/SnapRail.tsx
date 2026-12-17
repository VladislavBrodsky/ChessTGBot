"use client";

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type HTMLAttributes,
} from "react";
import { Icon } from "@/icons";

interface SnapRailProps {
  as?: "div" | "ul" | "ol";
  className?: string;
  label: string;
  /** Viewport breakpoint above which the rail becomes a grid and hides slider controls. */
  breakpoint?: "sm" | "md" | "lg";
  trackProps?: HTMLAttributes<HTMLElement> & { "data-columns"?: 2 | 3 };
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
  trackProps,
}: SnapRailProps) {
  const itemCount = Children.toArray(children).length;
  const [count, setCount] = useState(itemCount);
  const positions = useRef<number[]>([]);
  const trackRef = useRef<HTMLDivElement & HTMLUListElement & HTMLOListElement>(null);
  const pendingIndexRef = useRef<number | null>(null);
  const settledIndexRef = useRef<number>(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollable, setScrollable] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const computeNearestIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return 0;
    const current = track.scrollLeft;
    let bestIndex = 0;
    let bestDist = Infinity;
    for (let i = 0; i < positions.current.length; i++) {
      const target = positions.current[i];
      const dist = Math.abs(target - current);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }
    return bestIndex;
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let rafId = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const supportsScrollEnd = "onscrollend" in window;

    const onSettle = () => {
      const idx = computeNearestIndex();
      pendingIndexRef.current = null;
      setActiveIndex(idx);
      if (idx !== settledIndexRef.current) {
        settledIndexRef.current = idx;
        setAnnouncement(`View ${idx + 1} of ${count}`);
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

    // Some rails fit before the grid breakpoint. Keep semantics in sync with actual overflow.
    const resize = new ResizeObserver(() => {
      const canScroll = itemCount > 1 && track.scrollWidth > track.clientWidth + 1 &&
        ["auto", "scroll"].includes(getComputedStyle(track).overflowX);
      // Several visible cards can share the last reachable snap position on tablets.
      const limit = track.scrollWidth - track.clientWidth;
      const first = (track.firstElementChild as HTMLElement | null)?.offsetLeft ?? 0;
      positions.current = canScroll
        ? [...new Set(Array.from(track.children, (child) =>
            Math.min(limit, Math.max(0, (child as HTMLElement).offsetLeft - first))
          ))]
        : [];
      setCount(canScroll ? positions.current.length : itemCount);
      setScrollable(canScroll);
      pendingIndexRef.current = null;
      settledIndexRef.current = canScroll ? computeNearestIndex() : 0;
      setActiveIndex(settledIndexRef.current);
      setAnnouncement("");
    });
    resize.observe(track);
    track.addEventListener("scroll", onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener("scrollend", onSettle as EventListener, { passive: true });
    }
    return () => {
      resize.disconnect();
      cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
      track.removeEventListener("scroll", onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", onSettle as EventListener);
      }
    };
  }, [computeNearestIndex, itemCount, count]);

  const scrollToSlide = (targetIndex: number) => {
    const track = trackRef.current;
    if (!track || count < 2) return;
    const normalized = ((targetIndex % count) + count) % count;

    pendingIndexRef.current = normalized;
    setActiveIndex(normalized);

    const destination = positions.current[normalized] ?? 0;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (Math.abs(track.scrollLeft - destination) < 1) {
      pendingIndexRef.current = null;
    }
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
      aria-roledescription={scrollable ? "carousel" : undefined}
      aria-label={label}
    >
      <TrackTag
        {...trackProps}
        ref={trackRef}
        className={className}
        tabIndex={scrollable ? 0 : undefined}
        onKeyDown={(event) => {
          trackProps?.onKeyDown?.(event);
          if (!scrollable || event.defaultPrevented || event.target !== event.currentTarget ||
              event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const index = pendingIndexRef.current ?? activeIndex;
          const targets: Record<string, number> = {
            ArrowLeft: Math.max(0, index - 1),
            ArrowRight: Math.min(count - 1, index + 1),
            Home: 0,
            End: count - 1,
          };
          if (!Object.hasOwn(targets, event.key)) return;
          event.preventDefault();
          scrollToSlide(targets[event.key]);
        }}
      >
        {children}
      </TrackTag>

      {count > 1 && (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {announcement}
          </p>
          <div role="group" inert={!scrollable} className={`detail-slider-bar ${hideClass}`} aria-label={`${label} controls`}>
            <div className="detail-slider-progress">
              <div className="detail-slider-markers" role="group" aria-label="Choose a view">
                {Array.from({ length: count }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className="detail-slider-dot"
                    aria-label={`Go to view ${index + 1} of ${count}`}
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
