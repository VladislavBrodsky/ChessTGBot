import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PlayButton } from "@/components/PlayButton";
import { BorderBeam } from "@/components/magicui/border-beam";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { Icon } from "@/icons";

/** Shared closing conversion block for subpages: aurora ink panel, Play CTA, one secondary path. */
export function PageFinalCta({
  location,
  badgeText = "Free to start · Telegram",
  title = "Your next rival is waiting in Telegram",
  body = "Start with a free practice game. When you are ready, review the rules and choose whether to enter an eligible USDT match.",
  secondaryHref = "/how-it-works",
  secondaryLabel = "See how it works",
  className = "",
}: {
  location: string;
  badgeText?: string;
  title?: string;
  body?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  className?: string;
}) {
  return (
    <section aria-label="Start playing" className={className || undefined}>
      <div
        data-surface="ink"
        className="viral-bento-shell statement-panel relative overflow-hidden border border-ink-border text-center px-5 py-10 sm:px-10 sm:py-14 flex flex-col items-center"
      >
        <div className="viral-aurora-mesh" aria-hidden="true" />
        <DotPattern width={20} height={20} cr={1} className="opacity-20" />
        <BorderBeam size={360} duration={12} colorFrom="var(--color-volt)" colorTo="var(--color-win-fill)" radius={32} />
        <Badge tone="accent" icon="trophy" className="mb-4 relative z-10 items-center self-center mx-auto">
          {badgeText}
        </Badge>
        <h2 className="editorial-title max-w-[24ch] relative z-10">{title}</h2>
        <p className="mt-4 max-w-[46ch] text-body text-fg-muted relative z-10">{body}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 relative z-10">
          <PlayButton size="lg" pulsating trackingLocation={location} />
          <ButtonLink href={secondaryHref} variant="secondary">
            {secondaryLabel}
            <Icon name="arrow-right" size={18} />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
