"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { Icon, type IconName } from "@/icons";
import { BorderBeam } from "@/components/magicui/border-beam";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { Badge } from "./Badge";
import { Card } from "./Card";
import { DuotoneIcon } from "./DuotoneIcon";
import { MetaLine } from "./MetaLine";

type DetailCardProps = Omit<ComponentProps<"div">, "title"> & {
  badge: string;
  icon?: IconName;
  tone?: "accent" | "neutral";
  /** Quiet qualifier opposite the badge; wraps below it when space runs out. */
  status?: string;
  /** A small visual opposite the badge, used instead of a default medallion (e.g. chess piece tile). */
  aside?: ReactNode;
  /** Optional compact micro-UI strip rendered above the footer to eliminate dead card space. */
  visual?: ReactNode;
  /** Injected automatically by DetailGrid for subtle editorial depth. */
  stepIndex?: number;
  title: ReactNode;
  /** Short facts in the footer, "A · B" or a list. */
  meta?: string | ReactNode[];
  /** "wide" spans two of the three desktop columns. */
  span?: "single" | "wide";
};

/**
 * Architectural Bento & Snap-Slider Card: combines a sculpted DuotoneIcon ceramic medallion,
 * crisp badge + status header, subtle DotPattern / BorderBeam accents on featured cards,
 * optional micro-UI visual strip, and divided MetaLine footer.
 */
export function DetailCard({
  badge,
  icon,
  tone = "neutral",
  status,
  aside,
  visual,
  stepIndex,
  title,
  meta,
  span = "single",
  className = "",
  children,
  ...props
}: DetailCardProps) {
  const isFeaturedWide = tone === "accent" && span === "wide";
  return (
    <Card
      className={`detail-card ${className}`}
      data-span={span}
      data-tone={tone}
      {...props}
    >
      {tone === "accent" && (
        <DotPattern width={18} height={18} cr={1} className="opacity-45" />
      )}
      {isFeaturedWide && (
        <BorderBeam
          size={220}
          duration={12}
          colorFrom="var(--color-win-fill)"
          colorTo="var(--color-mint-border)"
          radius={24}
        />
      )}
      {stepIndex !== undefined && (
        <span className="detail-card-watermark" aria-hidden="true">
          {String(stepIndex).padStart(2, "0")}
        </span>
      )}

      <div className="detail-card-top relative z-10">
        <div className="detail-card-identity">
          {aside ? (
            aside
          ) : icon ? (
            <DuotoneIcon name={icon} tone={tone} size="md" />
          ) : null}
          <div className="detail-card-badges">
            <Badge tone={tone}>{badge}</Badge>
            {status && <span className="detail-card-status">{status}</span>}
          </div>
        </div>
      </div>

      <h3 className="detail-card-title relative z-10">{title}</h3>
      <div className="detail-card-body relative z-10">{children}</div>
      {visual && <div className="detail-card-visual relative z-10">{visual}</div>}
      {meta && <MetaLine items={meta} className="detail-card-footer relative z-10" />}
    </Card>
  );
}

/**
 * Responsive Bento + Full-Bleed Mobile Snap-Slider:
 * - Below 768px: full-bleed horizontal peek scroll-snap carousel aligned flush to the page gutter
 *   with `view(inline)` slide focus, expanding pill markers, and Previous/Next controls.
 * - From 768px: 2-column grid (and 3-column asymmetric Bento from 1024px unless `columns={2}`).
 */
export function DetailGrid({
  className = "",
  columns = 3,
  sliderLabel = "Feature cards",
  children,
  ...props
}: ComponentProps<"div"> & {
  columns?: 2 | 3;
  sliderLabel?: string;
}) {
  const rawItems = Children.toArray(children);
  const items = rawItems.map((child, idx) =>
    isValidElement<DetailCardProps>(child) && child.props.stepIndex === undefined
      ? cloneElement(child as ReactElement<DetailCardProps>, { stepIndex: idx + 1 })
      : child,
  );
  const count = items.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const pendingIndexRef = useRef<number | null>(null);
  const settledIndexRef = useRef<number>(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const getTargetScrollLeft = useCallback((track: HTMLDivElement, index: number) => {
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
        setAnnouncement(`Card ${idx + 1} of ${count}`);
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

  return (
    <div className="detail-slider-region">
      <div
        ref={trackRef}
        className={`detail-grid ${className}`}
        data-columns={columns}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={sliderLabel}
        {...props}
      >
        {items}
      </div>

      {count > 1 && (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {announcement}
          </p>
          <div className="detail-slider-bar" aria-label={`${sliderLabel} controls`}>
            <div className="detail-slider-progress">
              <div className="detail-slider-markers" role="group" aria-label="Choose a card">
                {items.map((_, index) => (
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
