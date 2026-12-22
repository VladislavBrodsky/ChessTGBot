import type { ComponentProps, ReactNode } from "react";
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
  title: ReactNode;
  /** Short facts in the footer, "A · B" or a list. */
  meta?: string | ReactNode[];
  /** "wide" spans two of the three desktop columns. */
  span?: "single" | "wide";
};

/** A labelled information card with optional contextual visual and supporting facts. */
export function DetailCard({
  badge,
  icon,
  tone = "neutral",
  status,
  aside,
  visual,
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

/** Readable vertical stack on phones; the existing grid breakpoints apply on wider screens. */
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
  return (
    <div className={`detail-grid detail-grid-readable ${className}`} role="group" aria-label={sliderLabel}
      data-columns={columns} {...props}>
      {children}
    </div>
  );
}
