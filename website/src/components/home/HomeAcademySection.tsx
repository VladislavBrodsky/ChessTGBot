import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { Icon } from "@/icons";
import { ACADEMY_TRACKS } from "@/content/home-sections";

export function HomeAcademySection() {
  return (
    <section id="academy" className="shell-wide home-section" aria-labelledby="academy-heading">
      <div className="section-index">
        <span>03 / Master your game</span>
        <span>Practice is 100% free</span>
      </div>
      <div className="section-split">
        <div className="space-y-5">
          <h2 id="academy-heading" className="editorial-title">
            Free chess puzzles online &amp; Free Coach practice
          </h2>
          <p className="max-w-[42ch] section-lead text-fg-muted">
            Master opening principles. Spot game-ending forks and pins. Calculate endgame conversions. Train against Free Coach, our computer opponent, anytime without risking crypto.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <ButtonLink href="/academy" variant="secondary" className="w-full sm:w-auto">
              Enter the Academy
              <Icon name="arrow-right" size={18} />
            </ButtonLink>
            <ButtonLink href="/academy#challenge" variant="ghost" className="w-full sm:w-auto">
              Try a Mate-in-1 puzzle
              <Icon name="target" size={16} />
            </ButtonLink>
          </div>
        </div>
        <Card className="academy-preview bento-canopy border border-line">
          <div className="academy-preview-head">
            <Badge tone="accent" icon="graduation-cap">
              100 Tactical Levels
            </Badge>
            <span className="academy-free-pill">100% Free</span>
          </div>
          <ul className="academy-preview-list">
            {ACADEMY_TRACKS.map((track) => (
              <li key={track.name}>
                <Link href="/academy#roadmap" className="academy-track-row">
                  <DuotoneIcon name={track.icon} tone="accent" size="sm" />
                  <div className="min-w-0">
                    <strong>{track.name}</strong>
                    <span className="academy-track-desc">{track.desc}</span>
                  </div>
                  <div className="academy-track-meta">
                    <span className="academy-level-pill">{track.levels}</span>
                    <Icon name="caret-right" size={14} className="academy-track-chevron" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="academy-preview-foot">
            <div className="academy-coach-row">
              <span className="text-caption font-medium text-fg-muted">Free Coach AI</span>
              <div className="flex items-center gap-1.5">
                {["Easy", "Medium", "Hard"].map((lvl) => (
                  <span key={lvl} className="match-micro-tag match-micro-tag--accent">
                    {lvl}
                  </span>
                ))}
              </div>
            </div>
            <Link href="/academy#challenge" className="academy-puzzle-cta">
              <span className="flex items-center gap-2 min-w-0">
                <Icon name="target" size={16} className="shrink-0 text-fg-win" />
                <span className="truncate font-semibold text-fg">Mate-in-1 Board Challenge</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-fg-win">
                Try free
                <Icon name="arrow-right" size={14} />
              </span>
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
