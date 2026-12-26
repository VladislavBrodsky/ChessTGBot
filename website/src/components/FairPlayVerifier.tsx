"use client";

import { useRef, useState, type CSSProperties } from "react";
import { Chess } from "chess.js";
import { Card } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { DuotoneIcon } from "./ui/DuotoneIcon";
import { SegmentedControl } from "./ui/SegmentedControl";
import { BlurCrossfade } from "./ui/BlurCrossfade";
import { useGlideIndicator } from "./ui/useGlideIndicator";
import { FogBoard } from "./FogBoard";
import { playChessAudio } from "@/lib/chess-audio";
import { Icon, type IconName } from "@/icons";
import sample from "@/content/fair-play-example.json";

const FAIR_PLAY_LAYERS = [
  { id: "validation", title: "Move validation", tag: "Legal position", icon: "cpu", summary: "The backend checks each move against the current board before applying it. A legal move is not proof of unaided play." },
  { id: "clocks", title: "Server clocks", tag: "Time control", icon: "clock", summary: "The server runs the match clocks. Disconnecting does not pause the active player's clock." },
  { id: "pairing", title: "Matchmaking", tag: "Pairing safeguards", icon: "users-three", summary: "The wager queue seeks similar ratings and equal stakes. Ratings and eligible time controls can widen as players wait." },
  { id: "audit", title: "Honest play", tag: "Reporting and review", icon: "shield-check", summary: "Engines, bots and outside assistance are prohibited in player matches. Report suspected unfair play using the match ID." },
] as const satisfies readonly { id: string; title: string; tag: string; icon: IconName; summary: string }[];

type Layer = (typeof FAIR_PLAY_LAYERS)[number]["id"];
type Example = keyof typeof sample.moves;

function MoveExample({ soundEnabled }: { soundEnabled: boolean }) {
  const [moveId, setMoveId] = useState<Example>("legal");
  const handleMoveChange = (next: Example) => {
    setMoveId(next);
    if (soundEnabled) playChessAudio(next === "legal" ? "move" : "error");
  };
  const move = sample.moves[moveId];
  const board = new Chess(sample.fen);
  let accepted = false;
  try {
    accepted = Boolean(board.move(move));
  } catch {
    // chess.js rejects moves that would put the moving side's king in check.
  }

  const displayFen = accepted ? board.fen() : sample.fen;
  const squareStyles: Record<string, CSSProperties> = accepted
    ? {
        g1: { backgroundColor: "rgba(34, 197, 94, 0.22)" },
        f3: { backgroundColor: "rgba(34, 197, 94, 0.36)" },
      }
    : {
        e8: { backgroundColor: "rgba(225, 29, 72, 0.24)" },
        e2: { boxShadow: "inset 0 0 0 2px rgba(225, 29, 72, 0.75)", backgroundColor: "rgba(225, 29, 72, 0.16)" },
        e1: { boxShadow: "inset 0 0 0 2px rgba(225, 29, 72, 0.75)" },
      };

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,13.5rem)] sm:items-start">
      <div className="space-y-3 min-w-0">
        <p className="text-caption text-fg-muted">White to move: a black rook on e8 pins the white bishop on e2 to the king on e1.</p>
        <SegmentedControl
          label="Try a sample chess move"
          columns={2}
          options={["legal", "illegal"] as const}
          value={moveId}
          onChange={handleMoveChange}
          renderLabel={(id) => id === "legal" ? "Nf3" : "Bd3"}
        />
        <div aria-live="polite" aria-atomic="true">
          <BlurCrossfade contentKey={moveId}>
            <div className={`rounded-media border border-line bg-surface p-4 space-y-2 ${!accepted ? "input-error-shake" : ""}`}>
              <span className={`inline-flex items-center gap-2 text-title font-semibold ${accepted ? "text-fg-win" : "text-fg-loss"}`}>
                {accepted ? (
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    className="check-draw-svg"
                  >
                    <circle cx="9" cy="9" r="7.5" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
                    <path
                      d="M5.75 9.25L8 11.5L12.5 6.75"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      className="check-draw-path"
                    />
                  </svg>
                ) : (
                  <Icon name="x" size={18} />
                )}
                {accepted ? "Legal move" : "Illegal move"}
              </span>
              <p className="text-body-sm text-fg-muted">
                {accepted ? "The knight can move from g1 to f3 without exposing the king." : "Moving the bishop from e2 to d3 would expose the king to the rook. The board stays unchanged."}
              </p>
              <p className="text-caption text-fg-muted">Local chess rules example · No live server request</p>
            </div>
          </BlurCrossfade>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[13.5rem]">
        <FogBoard
          key={moveId}
          position={displayFen}
          label={accepted ? "Board after legal move Nf3" : "Board unchanged: bishop on e2 is pinned by rook on e8"}
          showNotation
          squareStyles={squareStyles}
        />
      </div>
    </div>
  );
}

const EXAMPLE_ROWS: Record<Exclude<Layer, "validation">, readonly [string, string][]> = {
  clocks: [["Active side", "Clock counts down"], ["Disconnected player", "No pause"], ["Reconnect", "Resume if match is still active"]],
  pairing: [["Stake", "Equal amount"], ["Rating / time control", "Can widen with queue wait"], ["Automatic wager queue", "Same account, same IP, direct referral and recent-opponent safeguards"], ["Friend invites", "Separate chosen-opponent flow"]],
  audit: [["Match ID", "Identify the game"], ["Stored move list", "Available for review"], ["Support", "Contact through the Telegram bot"]],
};

export function FairPlayVerifier() {
  const [activeId, setActiveId] = useState<Layer>("validation");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const active = FAIR_PLAY_LAYERS.find((layer) => layer.id === activeId) ?? FAIR_PLAY_LAYERS[0];

  useGlideIndicator(listRef, activeId);

  return (
    <Card className="border border-line bg-surface" data-interactive-workspace data-fair-play-example>
      <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div className="space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge icon="shield-check">Fair play guide</Badge>
            <button
              type="button"
              aria-pressed={soundEnabled}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playChessAudio("move");
              }}
              aria-label={soundEnabled ? "Mute fair play board sound" : "Enable fair play board sound"}
              className={`inline-flex min-h-11 items-center justify-center rounded-control border px-2.5 font-mono text-overline uppercase transition-colors cursor-pointer ${
                soundEnabled
                  ? "border-mint-border bg-mint-tint text-fg-win"
                  : "border-line bg-inset text-fg-muted hover:text-fg"
              }`}
            >
              {soundEnabled ? "SFX on" : "SFX off"}
            </button>
          </div>
          <div
            ref={listRef}
            role="group"
            aria-label="Choose a fair play topic"
            className="glide-container grid gap-1 border-y border-line py-1.5"
          >
            <span aria-hidden="true" className="glide-pill" />
            {FAIR_PLAY_LAYERS.map((layer) => {
              const isSelected = layer.id === activeId;
              return (
                <button
                  key={layer.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveId(layer.id)}
                  className={`relative z-10 flex min-h-11 w-full items-center gap-3 rounded-control px-2.5 py-2 text-left cursor-pointer transition-colors duration-150 ${
                    isSelected ? "text-fg-win" : "text-fg"
                  }`}
                >
                  <DuotoneIcon name={layer.icon} tone={isSelected ? "accent" : "neutral"} size="sm" />
                  <span className="min-w-0 flex-1 font-semibold text-body-sm">{layer.title}</span>
                  <Icon
                    name="caret-right"
                    size={16}
                    className={`shrink-0 transition-transform duration-150 ${isSelected ? "translate-x-0.5 text-fg-win" : "text-fg-muted"}`}
                  />
                </button>
              );
            })}
          </div>
          <p className="text-caption text-fg-muted">Illustrative guide, not a live integrity check</p>
        </div>
        <div className="min-w-0 flex flex-col gap-4 rounded-media bg-inset p-4 sm:p-5">
          <div aria-live="polite" aria-atomic="true">
            <BlurCrossfade contentKey={active.id}>
              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="text-heading-sm font-semibold text-fg">{active.tag}</h3>
                  <p className="text-body-sm text-fg-muted">{active.summary}</p>
                </div>
                {active.id === "validation" ? (
                  <MoveExample soundEnabled={soundEnabled} />
                ) : (
                  <dl className="divide-y divide-line rounded-control border border-line bg-surface px-3.5">
                    {EXAMPLE_ROWS[active.id].map(([label, value]) => (
                      <div key={label} className="grid gap-1 py-3 text-caption sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
                        <dt className="text-fg-muted">{label}</dt>
                        <dd className="font-semibold text-fg sm:text-right">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </BlurCrossfade>
          </div>
        </div>
      </div>
    </Card>
  );
}
