import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/icons";
import { ACADEMY_TRACKS } from "@/content/home-sections";

/** Minimalist Swiss 2x2 Academy Curriculum card (zero icon-box or pill-badge spam). */
export function HomeAcademySection() {
  return (
    <section id="academy" className="shell-wide home-section" aria-labelledby="academy-heading">
      <div className="section-split items-center">
        <div className="section-head flex flex-col items-center text-center space-y-3 md:items-start md:text-start">
          <Eyebrow icon="graduation-cap">Free tactics academy</Eyebrow>
          <h2 id="academy-heading" className="editorial-title">
            Free chess puzzles online &amp; Free Coach practice
          </h2>
          <p className="max-w-[38ch] section-lead text-fg-muted">
            100 free levels &amp; unlimited Free Coach AI — zero deposit required
          </p>
          <div className="hidden pt-1 md:block">
            <Link
              href="/academy"
              className="link-inline inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-win"
            >
              <span>Enter the Academy</span>
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>

        <Card className="overflow-hidden border border-line bg-surface p-0" data-hue="violet">
          <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-4">
            <strong className="text-body font-semibold text-fg">100 Tactical Levels</strong>
            <span className="font-mono text-overline uppercase text-fg-win">100% Free</span>
          </div>

          <ul className="grid grid-cols-2">
            {ACADEMY_TRACKS.map((track, idx) => (
              <li
                key={track.name}
                className={`min-w-0 ${idx % 2 === 1 ? "border-l border-line" : ""} ${idx >= 2 ? "border-t border-line" : ""}`}
              >
                <Link
                  href="/academy#roadmap"
                  className="flex h-full flex-col gap-3 p-4 transition-colors hover:bg-inset sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon name={track.icon} size={18} className="shrink-0 hue-ink" />
                    <span className="font-mono text-overline tabular-nums text-fg-muted">
                      {track.levels}
                    </span>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <strong className="block text-body-sm font-semibold text-fg">
                      {track.name}
                    </strong>
                    <span className="block text-caption text-fg-muted">
                      {track.desc}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <Link
            href="/academy#challenge"
            className="flex min-h-14 items-center justify-between gap-3 border-t border-line px-5 py-3 transition-colors hover:bg-inset"
          >
            <div className="min-w-0">
              <strong className="block truncate text-body-sm font-semibold text-fg">
                Mate-in-1 Daily Puzzle
              </strong>
              <span className="block truncate text-caption text-fg-muted">
                Play in browser · Free Coach
              </span>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-caption font-semibold text-fg-win">
              <span>Try free</span>
              <Icon name="arrow-right" size={14} />
            </span>
          </Link>
        </Card>
      </div>
    </section>
  );
}
