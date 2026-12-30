import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "@/icons";
import { MetaLine } from "./MetaLine";

type BadgeProps = Omit<ComponentProps<"span">, "onClick"> & {
  tone?: "neutral" | "accent" | "outline";
  icon?: IconName;
};

/** Static metadata. Actions and filters keep the shared Button hit area. */
export function Badge({ tone = "neutral", icon, className = "", children, ...props }: BadgeProps) {
  return (
    <span className={`site-badge ${className}`} data-badge data-tone={tone} {...props}>
      {icon && <Icon name={icon} size={16} className="site-badge-icon" />}
      <span className="site-badge-label">{children}</span>
    </span>
  );
}

/** A short product label with separate, readable qualifiers; copy stays verbatim. The qualifiers use
 *  MetaLine, so a narrow column never leaves a "·" hanging at the end of a line. */
export function HeroContext({ children, ...props }: BadgeProps & { children: string }) {
  const [primary, ...details] = children.split(" · ");
  if (details.length === 0) return <Badge {...props}>{children}</Badge>;
  return (
    <div className="hero-context">
      <Badge {...props}>{primary}</Badge>
      <MetaLine className="hero-context-details" items={details} />
    </div>
  );
}

export function BadgeRow({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`badge-row ${className}`} {...props} />;
}

export function Eyebrow({
  children,
  icon,
  className = "",
}: {
  children: ReactNode;
  icon?: IconName;
  className?: string;
}) {
  return (
    <span className={`eyebrow ${icon ? "inline-flex items-center gap-1.5" : ""} ${className}`}>
      {icon && <Icon name={icon} size={14} className="shrink-0 text-fg-win" />}
      <span>{children}</span>
    </span>
  );
}
