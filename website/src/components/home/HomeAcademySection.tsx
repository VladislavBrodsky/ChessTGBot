import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { MetaLine } from "@/components/ui/MetaLine";
import { MoveOfTheDay } from "@/components/MoveOfTheDay";
import { Icon } from "@/icons";
import { ACADEMY_TRACKS } from "@/content/home-sections";

export function HomeAcademySection() {
  return (
    <section id="academy" className="shell-wide home-section" aria-labelledby="academy-heading">
      <div className="section-index">
        <span>05 / Master your game</span>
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
          <ButtonLink href="/academy" variant="secondary">
            Enter the Academy
            <Icon name="arrow-right" size={18} />
          </ButtonLink>
        </div>
        <Card className="academy-preview bento-canopy border border-line">
          <div className="academy-preview-head">
            <Badge tone="accent" icon="graduation-cap">
              100 Tactical Levels
            </Badge>
            <MetaLine items={[<span key="free" className="font-semibold text-fg-win">100% Free</span>, "3 Free Coach Levels"]} />
          </div>
          <ul className="academy-preview-list">
            {ACADEMY_TRACKS.map((track) => (
              <li key={track.name}>
                <DuotoneIcon name={track.icon} tone="accent" size="sm" />
                <div className="min-w-0">
                  <strong>{track.name}</strong>
                  <MetaLine items={track.desc} />
                </div>
                <span className="academy-preview-tag">{track.tag}</span>
              </li>
            ))}
          </ul>
          <div className="academy-preview-foot">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-caption font-medium text-fg-muted">Free Coach:</span>
              {["Easy", "Medium", "Hard"].map((lvl) => (
                <span key={lvl} className="match-micro-tag match-micro-tag--accent">
                  {lvl}
                </span>
              ))}
            </div>
            <strong>Zero stake needed</strong>
          </div>
        </Card>
      </div>
      <div id="challenge" className="mt-6">
        <MoveOfTheDay />
      </div>
    </section>
  );
}
