import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";

/** Shared closing conversion block for subpages: split ink panel, Play CTA, one secondary path. */
export function PageFinalCta({
  location,
  badgeText = "Free to start · Telegram",
  title = "Your next rival is waiting in Telegram",
  body = "Start with a free practice game, then review the rules before entering an eligible USDT match",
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
      <div data-surface="ink" className="statement-panel closing-panel">
        <div className="grid justify-items-center text-center gap-4 lg:justify-items-start lg:text-start">
          <Badge tone="accent" icon="trophy" className="self-center lg:self-start">{badgeText}</Badge>
          <h2 className="editorial-title max-w-[24ch]">{title}</h2>
        </div>
        <div className="grid justify-items-center text-center gap-5 lg:justify-items-start lg:text-start">
          <p className="max-w-[46ch] text-body text-fg-muted">{body}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <PlayButton size="lg" trackingLocation={location} />
            <ButtonLink href={secondaryHref} variant="ghost">
              {secondaryLabel}
              <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>
          <div className="closing-trust-row">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="check" size={14} className="shrink-0 text-fg-win" />
              <span>Free Coach AI</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="check" size={14} className="shrink-0 text-fg-win" />
              <span>0% Draw Fee</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="check" size={14} className="shrink-0 text-fg-win" />
              <span>Instant Telegram Launch</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
