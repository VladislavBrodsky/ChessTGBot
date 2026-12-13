import Image from "next/image";
import { Icon } from "@/icons";
import { ShineBorder } from "@/components/magicui/shine-border";
import { BorderEmblem, BoostEmblem, XpEmblem } from "./RewardBadges";

const REWARDS = [
  { emblem: <XpEmblem className="size-4" />, label: "XP" },
  { emblem: <BoostEmblem className="size-4" />, label: "XP boost" },
  { emblem: <BorderEmblem className="size-4" />, label: "Profile border" },
] as const;

/**
 * The free Mystery Box offer under the hero CTA. A static explainer, not a progress meter:
 * the three game marks illustrate the rule and never show simulated activity.
 */
export function PlayOfferStrip() {
  return (
    <section className="offer-card relative overflow-hidden" aria-labelledby="offer-card-title">
      <ShineBorder duration={11} borderWidth={1.25} />
      <div className="offer-card-head">
        <span className="offer-card-icon" aria-hidden="true">
          <Image
            src="/illustrations/mystery-box-3d.webp"
            alt=""
            width={52}
            height={52}
            sizes="56px"
            className="offer-card-box-art"
          />
        </span>
        <div className="offer-card-copy">
          <span className="offer-card-eyebrow">Free to start · No deposit</span>
          <p id="offer-card-title" className="offer-card-title">
            Play 3 qualifying games to earn one Mystery Box
          </p>
        </div>
      </div>

      <ol className="offer-steps hidden sm:flex" aria-hidden="true">
        {[1, 2, 3].map((game) => (
          <li key={game} className="offer-step">
            <span className="offer-step-mark">
              <span className="offer-step-word">Game </span>
              {game}
            </span>
          </li>
        ))}
        <li className="offer-step offer-step--box">
          <span className="offer-step-mark">
            <Icon name="gift" size={13} />
            <span>Mystery Box</span>
          </span>
        </li>
      </ol>

      <div className="offer-card-rewards">
        <span className="offer-card-label">Reveals one:</span>
        <ul className="offer-rewards" aria-label="Possible rewards">
          {REWARDS.map((reward) => (
            <li key={reward.label} className="offer-reward">
              {reward.emblem}
              <span>{reward.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
