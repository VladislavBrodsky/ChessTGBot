import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PlayButton } from "@/components/PlayButton";
import { Icon } from "@/icons";

/** Shared closing conversion block for subpages: split ink panel, Play CTA, one secondary path. */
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
      <div data-surface="ink" className="statement-panel closing-panel">
        <div className="grid justify-items-start gap-4">
          <Badge tone="accent" icon="trophy">{badgeText}</Badge>
          <h2 className="editorial-title max-w-[24ch]">{title}</h2>
        </div>
        <div className="grid gap-5">
          <p className="max-w-[46ch] text-body text-fg-muted">{body}</p>
          <div className="flex flex-wrap items-center gap-3">
            <PlayButton size="lg" pulsating trackingLocation={location} />
            <ButtonLink href={secondaryHref} variant="ghost">
              {secondaryLabel}
              <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
