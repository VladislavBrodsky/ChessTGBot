import { HeroContext } from "@/components/ui/Badge";
import type { IconName } from "@/icons";
import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  icon = "sparkle",
  title,
  lead,
  children,
  visual,
  variant = "split",
}: {
  eyebrow: string;
  icon?: IconName;
  title: ReactNode;
  lead: string;
  children?: ReactNode;
  visual: ReactNode;
  variant?: "split" | "editorial";
}) {
  return (
    <section
      className="page-hero content-first-hero"
      data-hero-variant={variant}
      aria-labelledby="page-title"
    >
      <div className="page-hero-copy min-w-0 flex flex-col items-center text-center gap-4 md:items-start md:text-start md:gap-5">
        <HeroContext tone="accent" icon={icon}>{eyebrow}</HeroContext>
        <div className="hero-intro">
          <h1 id="page-title" className="poster page-title text-fg">{title}</h1>
          <p className="hero-lead max-w-[46ch] text-fg-muted">{lead}</p>
        </div>
        <div className="hero-details page-hero-details">
          {children}
        </div>
      </div>
      <div className="hero-visual min-w-0">{visual}</div>
    </section>
  );
}
