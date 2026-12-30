"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Icon, type IconName } from "@/icons";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { resolveAttributedLaunchParam, trackPlayClick } from "@/lib/analytics";
import { telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { buttonClass } from "@/components/ui/button-styles";

const noopSubscribe = () => () => {};

export interface RoadmapTrack {
  id: string;
  step: string;
  stageName: string;
  levels: string;
  status: string;
  statusType: "start" | "active" | "advanced" | "mastery";
  title: string;
  description: string;
  icon: IconName;
  progressPercent: number;
  lessonsCount: number;
  drillsCount: number;
  concepts: string[];
}

const ROADMAP_TRACKS: RoadmapTrack[] = [
  {
    id: "foundations",
    step: "01",
    stageName: "Foundations",
    levels: "Levels 01–25",
    status: "Start Here",
    statusType: "start",
    title: "Origins & Board Geometry",
    description:
      "Master piece geometry, board vision, and the mathematical value of initiative. The bedrock every winning chess duel is built upon.",
    icon: "graduation-cap",
    progressPercent: 25,
    lessonsCount: 25,
    drillsCount: 45,
    concepts: ["Board Geometry", "Piece Values", "Center Space", "King Safety"],
  },
  {
    id: "openings",
    step: "02",
    stageName: "Openings",
    levels: "Levels 26–50",
    status: "Repertoire",
    statusType: "active",
    title: "Opening Principles & Traps",
    description:
      "Fast-strike repertoires for White and Black. Control the center, activate minor pieces, and punish passive opponents before move 10.",
    icon: "strategy",
    progressPercent: 50,
    lessonsCount: 25,
    drillsCount: 60,
    concepts: ["Center Control", "Development", "Italian Lines", "Dragon Setup"],
  },
  {
    id: "tactics",
    step: "03",
    stageName: "Tactics",
    levels: "Levels 51–75",
    status: "Calculation",
    statusType: "advanced",
    title: "Tactical Pattern Decapitation",
    description:
      "Calculate forcing lines with absolute clarity: checks, captures, and threats. Exploit uncoordinated pieces and loose kings with laser precision.",
    icon: "lightning",
    progressPercent: 75,
    lessonsCount: 25,
    drillsCount: 120,
    concepts: ["Forks & Pins", "Skewers & Decoys", "Discovered Checks", "Mating Nets"],
  },
  {
    id: "endgames",
    step: "04",
    stageName: "Endgames",
    levels: "Levels 76–100",
    status: "Mastery",
    statusType: "mastery",
    title: "Endgame Conversion & Technique",
    description:
      "Convert an extra passed pawn into a win. Learn Lucena, Philidor, and king opposition so fewer winning positions slip away.",
    icon: "crown-simple",
    progressPercent: 100,
    lessonsCount: 25,
    drillsCount: 50,
    concepts: ["King Opposition", "Passed Pawns", "Lucena Bridge", "Philidor Draw"],
  },
];

export function AcademyRoadmap() {
  const [selectedTrack, setSelectedTrack] = useState<string>("foundations");
  const academyParam = useSyncExternalStore(
    noopSubscribe,
    () => resolveAttributedLaunchParam(WEBSITE_CAMPAIGNS.academy),
    () => WEBSITE_CAMPAIGNS.academy,
  );

  return (
    <div className="roadmap">
      {/* ── 1. Milestone stepper: selects which track card is highlighted ── */}
      <div className="roadmap-stepper" data-interactive-workspace>
        <div className="roadmap-stepper-head">
          <strong className="shrink-0">100-Level Roadmap</strong>
          <span className="truncate text-caption text-fg-muted">4 Milestones · Free Coach</span>
        </div>
        <div className="roadmap-steps" role="group" aria-label="Academy milestones">
          {ROADMAP_TRACKS.map((track) => (
            <button
              key={track.id}
              type="button"
              className="roadmap-step"
              aria-pressed={selectedTrack === track.id}
              aria-controls={`roadmap-${track.id}`}
              onClick={() => setSelectedTrack(track.id)}
            >
              <span className="roadmap-step-top">
                <span className="roadmap-step-number">{track.step}</span>
                <span className="roadmap-step-percent">{track.progressPercent}%</span>
              </span>
              <strong>{track.stageName}</strong>
              <span>{track.levels}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── 2. Track cards ── */}
      <div className="roadmap-cards" data-hue="violet">
        {ROADMAP_TRACKS.map((track) => {
          const isSelected = selectedTrack === track.id;
          return (
            <article
              key={track.id}
              id={`roadmap-${track.id}`}
              className={`roadmap-card relative overflow-hidden ${isSelected ? "hue-surface hue-surface--quiet" : "hidden cursor-pointer md:flex"}`}
              data-selected={isSelected || undefined}
              aria-labelledby={`roadmap-${track.id}-title`}
              onClick={() => setSelectedTrack(track.id)}
            >
              <div className="roadmap-card-meta relative z-10">
                <span className="roadmap-step-number">{track.step}</span>
                <span>{track.levels}</span>
                <span className={`affect-status-chip ms-auto inline-flex items-center gap-1.5 ${isSelected ? "hue-badge" : ""}`}>
                  {isSelected && <span className="hue-dot" aria-hidden="true" />}
                  <span>{track.status}</span>
                </span>
              </div>
              <div className="roadmap-card-title relative z-10">
                {isSelected ? (
                  <span className="hue-chip" aria-hidden="true">
                    <Icon name={track.icon} size={18} />
                  </span>
                ) : (
                  <DuotoneIcon
                    name={track.icon}
                    tone="neutral"
                    size="md"
                  />
                )}
                <h3 id={`roadmap-${track.id}-title`}>{track.title}</h3>
              </div>
              <p className="relative z-10">{track.description}</p>
              <div className="relative z-10">
                <span className="roadmap-label">Core Repertoire</span>
                <ul className="roadmap-concepts">
                  {track.concepts.map((concept) => (
                    <li key={concept}><Icon name="check" size={12} />{concept}</li>
                  ))}
                </ul>
              </div>
              <div className="roadmap-card-foot relative z-10">
                <div className="roadmap-depth">
                  <span>Milestone Depth</span>
                  <strong>{track.lessonsCount} Lv · {track.drillsCount} Drills</strong>
                </div>
                <div className="roadmap-bar" role="presentation"><i style={{ width: `${track.progressPercent}%` }} /></div>
                <a
                  href={telegramLink(academyParam)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="roadmap-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    trackPlayClick(`academy_roadmap_${track.id}`, academyParam);
                  }}
                >
                  <span>Practice Track {track.step}</span>
                  <Icon name="arrow-right" size={16} />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* ── 3. Curriculum summary ── */}
      <div className="roadmap-summary">
        <div className="flex items-center gap-4">
          <span className="hidden sm:grid size-14 shrink-0 place-items-center rounded-media border border-mint-border bg-mint-tint">
            <Image
              src="/illustrations/arena-hub-3d.webp"
              alt=""
              width={48}
              height={48}
              sizes="48px"
              className="size-11 object-contain"
            />
          </span>
          <dl className="flex-1">
            <div><dt>Total Levels</dt><dd>100 Levels</dd></div>
            <div><dt>Puzzles &amp; Drills</dt><dd>275+ Tactical Drills</dd></div>
            <div><dt>Practice Opponent</dt><dd>Free Coach · 3 Levels</dd></div>
            <div><dt>Entry Cost</dt><dd>100% Free Practice</dd></div>
          </dl>
        </div>
        <a
          href={telegramLink(academyParam)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("primary", "", "md")}
          onClick={() => trackPlayClick("academy_roadmap_summary", academyParam)}
        >
          <span>Open Academy in Telegram</span>
          <Icon name="arrow-right" size={16} />
        </a>
      </div>
    </div>
  );
}
