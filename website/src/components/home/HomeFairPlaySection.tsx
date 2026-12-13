import { ButtonLink } from "@/components/ui/Button";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { MetaLine } from "@/components/ui/MetaLine";
import { SnapRail } from "@/components/ui/SnapRail";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { Icon } from "@/icons";
import { FAIR_PILLARS } from "@/content/home-sections";

export function HomeFairPlaySection() {
  return (
    <section className="shell-wide home-section" aria-labelledby="fair-heading">
      <div data-surface="ink" className="statement-panel relative overflow-hidden border border-line">
        <DotPattern width={20} height={20} cr={1} className="opacity-15" />

        <div className="relative z-10 section-index">
          <span>05 / Pure skill. Zero pay-to-win</span>
          <Icon name="shield-check" size={20} />
        </div>
        <div className="relative z-10 grid gap-8 md:grid-cols-[1.15fr_1fr] md:items-end">
          <h2 id="fair-heading" className="poster text-heading-xl">
            You can’t buy
            <br />a better bishop
          </h2>
          <p className="max-w-[42ch] section-lead text-fg-muted">
            Every piece follows identical rules. No pay-to-win cards, no unfair boosts. Only your preparation, your clock management, and your board vision determine who takes the pot.
          </p>
        </div>
        <SnapRail as="ul" className="fair-pillars relative z-10" label="Fair play pillars" breakpoint="lg">
          {FAIR_PILLARS.map((item, idx) => (
            <li key={item.title} className="fair-pillar">
              <div className="fair-pillar-head">
                <DuotoneIcon name={item.icon} tone="accent" size="md" />
                <span className="fair-pillar-tag">{item.tag}</span>
                <span className="ml-auto font-mono text-caption font-bold text-fg-muted" aria-hidden="true">
                  0{idx + 1}
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <MetaLine items={item.metric} />
            </li>
          ))}
        </SnapRail>
        <div className="relative z-10 pt-2">
          <ButtonLink href="/fair-play" variant="secondary" className="mt-8">
            Read our fair play approach
            <Icon name="arrow-up-right" size={18} />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
