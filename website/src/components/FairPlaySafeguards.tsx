import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/icons";

interface SafeguardItem {
  step: string;
  hue: "emerald" | "sapphire" | "violet";
  icon: IconName;
  title: string;
  chip: string;
  detail: string;
}

const SAFEGUARDS: readonly SafeguardItem[] = [
  {
    step: "01",
    hue: "emerald",
    icon: "cpu",
    title: "Authoritative Move Validation",
    chip: "Server rules engine",
    detail: "Every move is checked server-side against the current position before the board updates — illegal or pinned moves are always rejected",
  },
  {
    step: "02",
    hue: "sapphire",
    icon: "clock",
    title: "Tamper-Proof Server Clocks",
    chip: "Zero client drift",
    detail: "Both clocks run centrally on the match server with no lag compensation, preventing client-side timer manipulation or frozen clocks",
  },
  {
    step: "03",
    hue: "violet",
    icon: "users-three",
    title: "Anti-Collusion Queue Filters",
    chip: "Wager matchmaking",
    detail: "Automatic wager pairing excludes same-account, same-IP, direct-referral, and recent-opponent matchups to discourage collusion",
  },
  {
    step: "04",
    hue: "emerald",
    icon: "shield-check",
    title: "Move-by-Move Game Review",
    chip: "Stored move history",
    detail: "Flag suspicious play with your Match ID in the Telegram bot chat so the stored move list can be audited move by move",
  },
];

/**
 * Concise 4-card overview of Web3Chess match protections on /fair-play.
 */
export function FairPlaySafeguards() {
  return (
    <div id="safeguards" className="safeguard-grid" role="list" aria-label="How Web3Chess protects every match">
      {SAFEGUARDS.map((item) => (
        <Card
          key={item.step}
          role="listitem"
          data-hue={item.hue}
          className="rail-step-card hue-surface hue-surface--quiet relative overflow-hidden border border-line bg-surface"
        >
          <span aria-hidden="true" className="journey-ghost-num journey-ghost-num--sm">
            {item.step}
          </span>
          <div className="relative z-10 flex items-center justify-between gap-2 text-caption">
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-fg-muted">
              <Icon name={item.icon} size={16} className="shrink-0 hue-ink" />
              <span>{item.step}</span>
            </span>
            <span className="font-mono text-overline font-semibold hue-ink">{item.chip}</span>
          </div>

          <div className="relative z-10 space-y-1.5">
            <h3 className="text-body font-semibold text-fg">{item.title}</h3>
            <p className="text-caption leading-relaxed text-fg-muted">{item.detail}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
