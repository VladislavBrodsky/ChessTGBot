"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { SnapRail } from "./SnapRail";
import type { IconName } from "@/icons";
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
  return (
    <Card
      className={`detail-card ${className}`}
      data-span={span}
      data-tone={tone}
      {...props}
    >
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
 *   with expanding pill markers, and Previous/Next controls.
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
  return (
    <SnapRail
      className={`detail-grid ${className}`}
      label={sliderLabel}
      breakpoint="md"
      trackProps={{ ...props, "data-columns": columns }}
    >
      {items}
    </SnapRail>
  );
}
