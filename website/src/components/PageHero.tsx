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
}: {
  eyebrow: string;
  icon?: IconName;
  title: ReactNode;
  lead: string;
  children?: ReactNode;
  visual: ReactNode;
}) {
  return (
    <section className="page-hero" aria-labelledby="page-title">
      <div className="page-hero-context">
        <HeroContext tone="accent" icon={icon}>{eyebrow}</HeroContext>
      </div>
      <div className="hero-visual min-w-0">{visual}</div>
      <div className="page-hero-copy min-w-0 flex-col items-start gap-5">
        <div className="hero-intro">
          <h1 id="page-title" className="poster page-title">{title}</h1>
          <p className="hero-lead max-w-[42ch] text-fg-muted">{lead}</p>
        </div>
        <div className="hero-details page-hero-details">
          {children}
        </div>
      </div>
    </section>
  );
}
