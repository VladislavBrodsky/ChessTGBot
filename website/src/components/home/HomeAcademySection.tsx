import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { Icon } from "@/icons";
import { ACADEMY_TRACKS } from "@/content/home-sections";

export function HomeAcademySection() {
  return (
    <section id="academy" className="shell-wide home-section" aria-labelledby="academy-heading">
      <div className="section-split">
        <div className="space-y-4">
          <Eyebrow icon="graduation-cap">Free tactics academy</Eyebrow>
          <h2 id="academy-heading" className="editorial-title">
            Free chess puzzles online &amp; Free Coach practice
          </h2>
          <p className="max-w-[42ch] section-lead text-fg-muted">
            Master opening principles, spot winning forks and pins, and train against Free Coach anytime without risking crypto
          </p>
          <div className="pt-1">
            <Link
              href="/academy"
              className="link-inline inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-win"
            >
              <span>Enter the Academy</span>
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>
        <Card className="academy-preview hue-surface hue-surface--quiet border border-line" data-hue="violet">
          <div className="academy-preview-head">
            <span className="inline-flex items-center gap-2 font-semibold text-fg">
              <span className="hue-chip" aria-hidden="true">
                <Icon name="graduation-cap" size={16} />
              </span>
              <span>100 Tactical Levels</span>
            </span>
            <span className="academy-free-pill hue-badge inline-flex items-center gap-1.5">
              <span className="hue-dot" aria-hidden="true" />
              <span>100% Free</span>
            </span>
          </div>
          <ul className="academy-bento-grid">
            {ACADEMY_TRACKS.map((track) => (
              <li key={track.name} className="min-w-0">
                <Link href="/academy#roadmap" className="academy-bento-tile h-full">
                  <div className="academy-bento-top">
                    <span className="hue-chip" aria-hidden="true">
                      <Icon name={track.icon} size={16} />
                    </span>
                    <span className="academy-level-pill">{track.levels}</span>
                  </div>
                  <div className="min-w-0">
                    <strong className="academy-bento-title">{track.name}</strong>
                    <span className="academy-track-desc">{track.desc}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="academy-preview-foot">
            <Link href="/academy#challenge" className="academy-challenge-dock">
              <div className="flex min-w-0 items-center gap-2">
                <DuotoneIcon name="target" tone="accent" size="sm" />
                <div className="min-w-0">
                  <strong className="block truncate text-body-sm font-semibold text-fg">
                    Mate-in-1 Puzzle
                  </strong>
                  <span className="block truncate text-caption text-fg-muted">
                    Free Coach · 3 tiers
                  </span>
                </div>
              </div>
              <span className="academy-dock-cta">
                <span>Try free</span>
                <Icon name="arrow-right" size={14} />
              </span>
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
