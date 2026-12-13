"use client";

import { useState } from "react";
import Image from "next/image";
import { BentoGrid } from "./magicui/bento-grid";
import { DotPattern } from "./magicui/dot-pattern";
import { ShineBorder } from "./magicui/shine-border";
import { Card } from "@/components/ui/Card";
import { FeatureCardIntro } from "@/components/ui/FeatureCardIntro";
import { Icon } from "@/icons";
import { IconCloud } from "./magicui/icon-cloud";
import { BorderEmblem, BoostEmblem, CoachEmblem, XpEmblem } from "./RewardBadges";
import { SettlementExample } from "./SettlementExample";
import { LARGEST_LOBBY_PRESET, MATCH_RULES, SETTLEMENT, winnerReceives } from "@/lib/config";

const formatUsd = (amount: number) =>
  `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;

const stakes = [
  { stake: "$5", pace: "3 min Blitz", payout: formatUsd(winnerReceives(5)), featured: false },
  { stake: "$25", pace: "10 min Rapid", payout: formatUsd(winnerReceives(25)), featured: true },
  { stake: "$100", pace: "30 min Classical", payout: formatUsd(winnerReceives(100)), featured: false },
];
const referrals = [
  { tier: "1", label: "Tier 1 Direct", share: "1.0%", fill: "50%" },
  { tier: "2", label: "Tier 2 Friends", share: "0.4%", fill: "20%" },
  { tier: "3–6", label: "Tiers 3–6", share: "0.6%", fill: "30%" },
];

const VAULT_ITEMS = [
  { id: "xp", label: "XP", detail: "Instant profile XP drop", emblem: <XpEmblem className="size-6" /> },
  { id: "boost", label: "24h XP boost", detail: "Double XP on rated games", emblem: <BoostEmblem className="size-6" /> },
  { id: "border", label: "Profile border", detail: "Gold cosmetic avatar frame", emblem: <BorderEmblem className="size-6" /> },
  { id: "coach", label: "Free Coach", detail: "Qualify in 3 practice games", emblem: <CoachEmblem className="size-6" /> },
] as const;

const MOBILE_REWARD_TABS = [
  { id: "settlement", label: "95% Payout" },
  { id: "vault", label: "Mystery Box" },
  { id: "stakes", label: "Stakes" },
  { id: "referrals", label: "2% Rake" },
  { id: "economics", label: "Pot Split" },
] as const;

type RewardTabId = (typeof MOBILE_REWARD_TABS)[number]["id"];

// The ladder spans the app lobby's presets; a custom stake can go higher, so TOP_PRESET is never a cap.
const MIN_STAKE = `$${MATCH_RULES.minStakeUsdt}`;
const TOP_PRESET = `$${LARGEST_LOBBY_PRESET.toLocaleString("en-US")}`;

export function RewardsBento() {
  const [activeVaultId, setActiveVaultId] = useState<string>("xp");
  const [mobileTab, setMobileTab] = useState<RewardTabId>("settlement");
  const activeVault = VAULT_ITEMS.find((item) => item.id === activeVaultId) ?? VAULT_ITEMS[0];

  return (
    <div>
      <div className="rewards-mobile-tabs" role="tablist" aria-label="Choose reward highlight">
        {MOBILE_REWARD_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mobileTab === tab.id}
            onClick={() => setMobileTab(tab.id)}
            className="rewards-mobile-tab"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <BentoGrid>
      <Card
        className="reward-panel reward-settlements bento-canopy relative overflow-hidden"
        data-mobile-active={mobileTab === "settlement" ? "true" : undefined}
        data-interactive-workspace
        role="article"
        aria-labelledby="settlement-card-title"
      >
        <ShineBorder duration={11} borderWidth={1.25} />
        <FeatureCardIntro id="settlement-card-title" label="Settlement example" status="Illustrative math" icon="lightning" title={`${SETTLEMENT.winnerPercent}% Winner Share`} body={`Both players commit equal USDT before the match. After a decided result, the winner receives ${SETTLEMENT.winnerPercent}% of the combined pot in their app balance.`} href="/how-it-works" action="Explore payout rules" />
        <div className="reward-demo settlement-demo"><SettlementExample /></div>
      </Card>
      <Card
        className="reward-panel reward-vault bento-canopy"
        data-mobile-active={mobileTab === "vault" ? "true" : undefined}
        data-interactive-workspace
        role="article"
        aria-labelledby="vault-card-title"
      >
        <FeatureCardIntro id="vault-card-title" label="Free Mystery Box" status="One per account" icon="gift" title="Play 3 games, earn a box" body="Finish three qualifying games to claim one free box. The current box awards XP, a 24-hour XP boost, or a profile border." href="/how-it-works" action="Explore box rules" />
        <div className="reward-demo vault-demo">
          <DotPattern width={16} height={16} cr={1} />
          <IconCloud
            ariaLabel="Mystery Box rewards orbiting the Web3Chess ceramic Mystery Box"
            center={
              <div className="vault-core">
                <Image
                  src="/illustrations/mystery-box-3d.webp"
                  alt=""
                  width={92}
                  height={92}
                  sizes="92px"
                  className="vault-core-art"
                />
              </div>
            }
          >
            {VAULT_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="vault-reward-icon"
                aria-label={`${item.label}: ${item.detail}`}
                aria-pressed={activeVaultId === item.id}
                onClick={() => setActiveVaultId(item.id)}
                onMouseEnter={() => setActiveVaultId(item.id)}
                onFocus={() => setActiveVaultId(item.id)}
              >
                {item.emblem}
              </button>
            ))}
          </IconCloud>
          <div className="vault-inspector" aria-live="polite">
            <strong>{activeVault.label}</strong>
            <span>{activeVault.detail}</span>
          </div>
          <ul className="vault-asset-legend" aria-label="Current Mystery Box rewards">
            {VAULT_ITEMS.slice(0, 3).map((item) => (
              <li key={item.id} data-active={activeVaultId === item.id || undefined}>
                <button type="button" onClick={() => setActiveVaultId(item.id)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      <Card
        className="reward-panel bento-canopy"
        data-mobile-active={mobileTab === "stakes" ? "true" : undefined}
        role="article"
        aria-labelledby="stakes-card-title"
      >
        <FeatureCardIntro id="stakes-card-title" label="Stake Ladder" status={`From ${MIN_STAKE}`} icon="lightning" title="Play Any Stake Level" body={`Lobby presets from ${MIN_STAKE} micro-duels to ${TOP_PRESET} classics, or set your own stake. Winner receives ${SETTLEMENT.winnerPercent}% in their app balance.`} href="/wagers" action="View stakes" />
        <div className="reward-demo">
          <div className="demo-heading"><span>Stake Ladder</span><span>{MIN_STAKE}–{TOP_PRESET} presets</span></div>
          <ul className="stake-preview-list">{stakes.map((row) => <li key={row.stake} data-featured={row.featured || undefined}>
            <div><strong>{row.stake}</strong><span>{row.pace}</span></div>
            <div className="stake-preview-value">{row.featured && <span className="preview-highlight">Example</span>}<strong>→ {row.payout}</strong></div>
          </li>)}</ul>
          <div className="stake-preview-rail"><span>{MIN_STAKE} Micro</span><span className="stake-preview-track" aria-hidden="true"><i /></span><span>{TOP_PRESET} Whale</span></div>
        </div>
      </Card>
      <Card
        className="reward-panel bento-canopy"
        data-mobile-active={mobileTab === "referrals" ? "true" : undefined}
        role="article"
        aria-labelledby="referrals-card-title"
      >
        <FeatureCardIntro id="referrals-card-title" label="Affiliate Engine" status="2.0% Total" icon="users-three" title="2% Lifetime Match Rake" body="Invite friends once. Earn passive USDT commissions across 6 referral tiers." href="/how-it-works" action="Referral rules" />
        <div className="reward-demo">
          <div className="demo-heading"><span>Referral Rake</span><span>2.0% Pool</span></div>
          <ul className="referral-preview-list">{referrals.map((row, i) => <li key={row.tier} data-featured={i === 0 || undefined}>
            <span className="referral-marker">{row.tier}</span>
            <div className="referral-tier-meta">
              <span>{row.label}</span>
              <span className="referral-tier-bar" aria-hidden="true"><i style={{ width: row.fill }} /></span>
            </div>
            <strong>{row.share}</strong>
          </li>)}</ul>
          <p className="demo-note">Instant credit when referrals compete</p>
        </div>
      </Card>
      <Card
        className="reward-panel bento-canopy"
        data-mobile-active={mobileTab === "economics" ? "true" : undefined}
        role="article"
        aria-labelledby="economics-card-title"
      >
        <FeatureCardIntro id="economics-card-title" label="Pot Split" status="Decided Matches" icon="lightning" title="Know the Pot Before You Play" body={`For an eligible, decided USDT match, the winner receives ${SETTLEMENT.winnerPercent}% of the combined pot in their app balance. The remaining ${SETTLEMENT.platformFeePercent + SETTLEMENT.referralFeePercent}% covers platform and referral fees.`} href="/wagers" action="See payout math" />
        <div className="reward-demo">
          <div className="demo-heading"><span>Combined pot</span><span>{SETTLEMENT.winnerPercent}% / {SETTLEMENT.platformFeePercent}% / {SETTLEMENT.referralFeePercent}%</span></div>
          <div className="pot-mini-bar" aria-hidden="true"><span /><span /><span /></div>
          <ul className="economics-preview-list">
            <li data-featured="true"><Icon name="check" size={18} /><div><strong>Winner credit</strong><span>Includes the original stake</span></div><strong className="economics-share">{SETTLEMENT.winnerPercent}%</strong></li>
            <li><Icon name="scales" size={18} /><div><strong>Platform and referrals</strong><span>{SETTLEMENT.platformFeePercent}% platform · {SETTLEMENT.referralFeePercent}% referral</span></div><strong className="economics-share">{SETTLEMENT.platformFeePercent + SETTLEMENT.referralFeePercent}%</strong></li>
          </ul>
          <p className="demo-note demo-note-split"><span>Winner share:</span><strong>{SETTLEMENT.winnerPercent}% of the pot</strong></p>
        </div>
      </Card>
    </BentoGrid>
    </div>
  );
}
