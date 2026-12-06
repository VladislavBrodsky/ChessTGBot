import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BorderBeam } from "@/components/magicui/border-beam";
import { BorderEmblem, BoostEmblem, XpEmblem } from "./RewardBadges";
import { Icon } from "@/icons";

const steps = [
  { number: "01", title: "Join the free challenge", body: "Open Web3Chess in Telegram and join before starting a game." },
  { number: "02", title: "Finish three Free Coach games", body: "Each free game needs at least 10 moves per side. Wins, losses and draws count." },
  { number: "03", title: "Open your box", body: "Claim one in-app reward. See the exact odds in the app before you play." },
];

/** The current production challenge is additive to the existing marketing modules. */
export function FirstThreeChallenge() {
  return (
    <Card className="first-three-challenge relative overflow-hidden">
      <BorderBeam size={160} duration={16} />
      <div className="first-three-head">
        <div className="first-three-main">
          <span className="first-three-art" aria-hidden="true">
            <Image
              src="/illustrations/mystery-box-3d.webp"
              alt=""
              width={80}
              height={80}
              sizes="80px"
            />
          </span>
          <div className="first-three-intro">
            <Badge tone="accent" icon="gift">Free first-three challenge</Badge>
            <h3 className="text-heading-sm font-semibold tracking-tight">Three games. One mystery box</h3>
            <p className="text-body-sm text-fg-muted">
              Start for free with Free Coach, a computer opponent. Complete three qualifying games to reveal XP, a 24-hour XP boost, or a gold profile border. No deposit is needed.
            </p>
            <div className="first-three-rewards" aria-hidden="true">
              <span><XpEmblem className="size-4" />250 XP</span>
              <span><BoostEmblem className="size-4" />24h XP boost</span>
              <span><BorderEmblem className="size-4" />Gold border</span>
            </div>
          </div>
        </div>
        <ButtonLink href="/play" variant="secondary" size="md">
          Start playing <Icon name="arrow-right" size={16} />
        </ButtonLink>
      </div>
      <ol className="first-three-steps">
        {steps.map((step) => (
          <li key={step.number}>
            <span className="first-three-num">{step.number}</span>
            <div className="min-w-0">
              <p className="text-body-sm font-semibold leading-snug">{step.title}</p>
              <p className="text-caption text-fg-muted mt-0.5 leading-relaxed">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
