"use client";

import { useEffect, useRef, useState } from "react";
import { MagicCard } from "@/components/magicui/magic-card";
import { Confetti } from "@/components/magicui/confetti";
import { Badge } from "@/components/ui/Badge";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ShowcaseMotionControl } from "@/components/ui/ShowcaseMotionControl";
import { StaticChessBoard, type BoardArrow } from "@/components/StaticChessBoard";
import { useShowcaseActivity } from "@/components/home/useShowcaseActivity";
import { playChessAudio, type ChessAudioCue } from "@/lib/chess-audio";
import { Icon } from "@/icons";
import { SETTLEMENT } from "@/lib/config";

interface ReplayFrame {
  plyLabel: string;
  san: string;
  fen: string;
  clockTop: string;
  clockBottom: string;
  highlights: Record<string, string>;
  status: string;
  evalLabel: string;
  whitePercent: number;
  arrow: BoardArrow;
  destSquare: string;
  soundCue?: Exclude<ChessAudioCue, "error">;
  isCheckmate?: boolean;
}

interface ReplayGame {
  id: "blitz" | "bullet" | "rapid";
  tab: string;
  opening: string;
  whiteSide: string;
  blackSide: string;
  frames: readonly ReplayFrame[];
}

const MOVE_FROM = "rgba(34, 197, 94, 0.32)";
const MOVE_TO = "rgba(34, 197, 94, 0.56)";
const KING_CHECK = "rgba(225, 29, 72, 0.55)";

const REPLAY_GAMES: readonly ReplayGame[] = [
  {
    id: "blitz",
    tab: "3+0 Blitz",
    opening: "C57 · Fried Liver Sacrifice",
    whiteSide: "White · 1640 ELO",
    blackSide: "Black · 1625 ELO",
    frames: [
      {
        plyLabel: "Move 5",
        san: "5... Nxd5",
        fen: "r1bqkb1r/ppp2ppp/2n5/3np3/2B5/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 6",
        clockTop: "02:51",
        clockBottom: "02:54",
        highlights: { f6: MOVE_FROM, d5: MOVE_TO },
        status: "Knight recaptures on d5 — f7 becomes tender",
        evalLabel: "+0.3",
        whitePercent: 54,
        arrow: { from: "f6", to: "d5", tone: "win" },
        destSquare: "d5",
        soundCue: "capture",
      },
      {
        plyLabel: "Move 6",
        san: "6. Nxf7!",
        fen: "r1bqkb1r/ppp2Npp/2n5/3np3/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 6",
        clockTop: "02:51",
        clockBottom: "02:49",
        highlights: { f3: MOVE_FROM, f7: MOVE_TO },
        status: "Knight sacrifice forks queen on d8 and rook on h8",
        evalLabel: "+2.8",
        whitePercent: 78,
        arrow: { from: "f3", to: "f7", tone: "sacrifice" },
        destSquare: "f7",
        soundCue: "capture",
      },
      {
        plyLabel: "Move 6...",
        san: "6... Kxf7",
        fen: "r1bq1b1r/ppp2kpp/2n5/3np3/2B5/8/PPPP1PPP/RNBQK2R w KQ - 0 7",
        clockTop: "02:44",
        clockBottom: "02:49",
        highlights: { e8: MOVE_FROM, f7: MOVE_TO },
        status: "King forced onto exposed f7 diagonal",
        evalLabel: "+3.4",
        whitePercent: 83,
        arrow: { from: "e8", to: "f7", tone: "win" },
        destSquare: "f7",
        soundCue: "capture",
      },
      {
        plyLabel: "Move 7",
        san: "7. Qf3+",
        fen: "r1bq1b1r/ppp2kpp/2n5/3np3/2B5/5Q2/PPPP1PPP/RNB1K2R b KQ - 1 7",
        clockTop: "02:44",
        clockBottom: "02:47",
        highlights: { d1: MOVE_FROM, f3: MOVE_TO, f7: KING_CHECK },
        status: "Double attack on king f7 and pinned knight d5",
        evalLabel: "+4.6",
        whitePercent: 89,
        arrow: { from: "d1", to: "f3", tone: "win" },
        destSquare: "f3",
        soundCue: "move",
      },
    ],
  },
  {
    id: "bullet",
    tab: "1+0 Bullet",
    opening: "Morphy · Opera House Finish",
    whiteSide: "White · 1790 ELO",
    blackSide: "Black · 1772 ELO",
    frames: [
      {
        plyLabel: "Move 15",
        san: "15... Qe6",
        fen: "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
        clockTop: "00:24",
        clockBottom: "00:29",
        highlights: { b6: MOVE_FROM, e6: MOVE_TO },
        status: "Black hopes to trade queens — back rank is fatal",
        evalLabel: "+4.5",
        whitePercent: 84,
        arrow: { from: "b6", to: "e6", tone: "win" },
        destSquare: "e6",
        soundCue: "move",
      },
      {
        plyLabel: "Move 16",
        san: "16. Qb8+!",
        fen: "1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 b k - 2 16",
        clockTop: "00:24",
        clockBottom: "00:27",
        highlights: { b3: MOVE_FROM, b8: MOVE_TO, e8: KING_CHECK },
        status: "Queen sacrifice deflects the d7 knight from d8",
        evalLabel: "+M2",
        whitePercent: 95,
        arrow: { from: "b3", to: "b8", tone: "sacrifice" },
        destSquare: "b8",
        soundCue: "move",
      },
      {
        plyLabel: "Move 16...",
        san: "16... Nxb8",
        fen: "1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 w k - 0 17",
        clockTop: "00:21",
        clockBottom: "00:27",
        highlights: { d7: MOVE_FROM, b8: MOVE_TO },
        status: "Forced capture leaves the d-file completely open",
        evalLabel: "+M1",
        whitePercent: 98,
        arrow: { from: "d7", to: "b8", tone: "win" },
        destSquare: "b8",
        soundCue: "capture",
      },
      {
        plyLabel: "Move 17",
        san: "17. Rd8#",
        fen: "1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17",
        clockTop: "00:21",
        clockBottom: "00:26",
        highlights: { d1: MOVE_FROM, d8: MOVE_TO, e8: KING_CHECK },
        status: `Checkmate · ${SETTLEMENT.winnerPercent}% pot settled to winner balance`,
        evalLabel: "#",
        whitePercent: 100,
        arrow: { from: "d1", to: "d8", tone: "win" },
        destSquare: "d8",
        soundCue: "checkmate",
        isCheckmate: true,
      },
    ],
  },
  {
    id: "rapid",
    tab: "10+0 Rapid",
    opening: "Philidor · Smothered Mate",
    whiteSide: "White · Free Coach",
    blackSide: "Black · Hard AI",
    frames: [
      {
        plyLabel: "Move 1",
        san: "1. Nf7+",
        fen: "r4rk1/pp3Npp/2p5/3Q4/8/8/PPP2PPP/6K1 b - - 1 1",
        clockTop: "08:42",
        clockBottom: "08:50",
        highlights: { g5: MOVE_FROM, f7: MOVE_TO, g8: KING_CHECK },
        status: "Knight checks on f7 — king retreats to the corner",
        evalLabel: "+M4",
        whitePercent: 90,
        arrow: { from: "g5", to: "f7", tone: "win" },
        destSquare: "f7",
        soundCue: "move",
      },
      {
        plyLabel: "Move 2",
        san: "2. Nh6+",
        fen: "r4r1k/pp4pp/2p4N/3Q4/8/8/PPP2PPP/6K1 b - - 3 2",
        clockTop: "08:36",
        clockBottom: "08:46",
        highlights: { f7: MOVE_FROM, h6: MOVE_TO, h8: KING_CHECK },
        status: "Double check from queen and knight — king must move",
        evalLabel: "+M3",
        whitePercent: 94,
        arrow: { from: "f7", to: "h6", tone: "win" },
        destSquare: "h6",
        soundCue: "move",
      },
      {
        plyLabel: "Move 3",
        san: "3. Qg8+!",
        fen: "r4rQk/pp4pp/2p4N/8/8/8/PPP2PPP/6K1 b - - 5 3",
        clockTop: "08:31",
        clockBottom: "08:44",
        highlights: { d5: MOVE_FROM, g8: MOVE_TO, h8: KING_CHECK },
        status: "Queen sacrifice forces Black's rook onto g8",
        evalLabel: "+M2",
        whitePercent: 98,
        arrow: { from: "d5", to: "g8", tone: "sacrifice" },
        destSquare: "g8",
        soundCue: "move",
      },
      {
        plyLabel: "Move 4",
        san: "4. Nf7#",
        fen: "r5rk/pp3Npp/2p5/8/8/8/PPP2PPP/6K1 b - - 1 4",
        clockTop: "08:29",
        clockBottom: "08:43",
        highlights: { h6: MOVE_FROM, f7: MOVE_TO, h8: KING_CHECK },
        status: "Smothered mate · Server verified legal finish",
        evalLabel: "#",
        whitePercent: 100,
        arrow: { from: "h6", to: "f7", tone: "win" },
        destSquare: "f7",
        soundCue: "checkmate",
        isCheckmate: true,
      },
    ],
  },
];

/**
 * Living Grandmaster Tactical Replay Theater:
 * Auto-plays verified 4-ply tactical sequences when in viewport (pauses offscreen,
 * in hidden tabs, under reduced motion, or via user control) and lets visitors scrub every move.
 */
export function ArenaMatchPreview() {
  const [gameId, setGameId] = useState<ReplayGame["id"]>("bullet");
  const [frameIdx, setFrameIdx] = useState<number>(3);
  const [paused, setPaused] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const { ref, active } = useShowcaseActivity();
  const isFirstRender = useRef(true);

  const game = REPLAY_GAMES.find((item) => item.id === gameId) ?? REPLAY_GAMES[1];
  const frame = game.frames[Math.min(frameIdx, game.frames.length - 1)];
  const running = active && !paused;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % game.frames.length);
    }, 2100);
    return () => window.clearInterval(timer);
  }, [running, game.frames.length]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (soundEnabled && active) {
      playChessAudio(frame.soundCue ?? "move");
    }
  }, [game.id, frameIdx, soundEnabled, active, frame.soundCue]);

  const handleSelectGame = (nextId: ReplayGame["id"]) => {
    setGameId(nextId);
    setFrameIdx(0);
  };

  const handleScrubKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setPaused(true);
    const delta = event.key === "ArrowRight" ? 1 : -1;
    setFrameIdx((prev) => (prev + delta + game.frames.length) % game.frames.length);
  };

  return (
    <MagicCard
      className="showcase-panel arena-theater-card flex flex-col gap-3.5 border border-line bg-surface"
      data-interactive-workspace
    >
      <div ref={ref} className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 text-body-sm font-semibold text-fg">
            <span
              className="arena-pulse-dot"
              data-running={running ? "true" : undefined}
              aria-hidden="true"
            />
            <span className="min-w-0 truncate">{game.opening}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="hidden sm:inline-flex">
              <Badge tone="accent" icon="shield-check">Replay</Badge>
            </span>
            <button
              type="button"
              aria-pressed={soundEnabled}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playChessAudio("move");
              }}
              aria-label={soundEnabled ? "Mute replay audio" : "Enable tactile replay audio"}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border px-2 font-mono text-overline uppercase transition-colors cursor-pointer ${
                soundEnabled
                  ? "border-mint-border bg-mint-tint text-fg-win"
                  : "border-line bg-inset text-fg-muted hover:text-fg"
              }`}
            >
              <span>{soundEnabled ? "SFX on" : "SFX off"}</span>
            </button>
            <ShowcaseMotionControl
              name="tactical board replay"
              paused={paused}
              onToggle={() => setPaused((v) => !v)}
            />
          </div>
        </div>

        <SegmentedControl
          label="Choose sample match pace"
          options={["blitz", "bullet", "rapid"] as const}
          value={gameId}
          onChange={handleSelectGame}
          columns={3}
          renderLabel={(id) => REPLAY_GAMES.find((item) => item.id === id)?.tab ?? id}
        />

        {/* Opponent Clock Bar */}
        <div className="flex items-center justify-between gap-2 rounded-control border border-line bg-inset px-3 py-2 text-caption">
          <span className="truncate font-medium text-fg-muted">{game.blackSide}</span>
          <span className="rounded-board border border-line bg-surface px-2 py-0.5 font-mono font-bold tabular-nums text-fg">
            {frame.clockTop}
          </span>
        </div>

        {/* Broadcast Evaluation Bar + Live Animated Board Stage */}
        <div className="arena-board-stage mx-auto w-full max-w-[21rem]">
          <div
            className="eval-bar"
            role="meter"
            aria-label={`Position evaluation: ${frame.evalLabel} for White`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={frame.whitePercent}
            aria-valuetext={`${frame.evalLabel} for White`}
          >
            <div
              className="eval-bar-fill"
              data-mate={frame.isCheckmate ? "true" : undefined}
              style={{ height: `${frame.whitePercent}%` }}
            />
            <span className="eval-bar-label" data-mate={frame.isCheckmate ? "true" : undefined}>
              {frame.evalLabel}
            </span>
          </div>

          <div className="relative min-w-0">
            <StaticChessBoard
              fen={frame.fen}
              label={`${game.opening} after ${frame.san}: ${frame.status}`}
              highlights={frame.highlights}
              arrow={frame.arrow}
              activeSquare={frame.destSquare}
            />
            <Confetti burst={frame.isCheckmate ? `${game.id}-${frameIdx}` : null} />
          </div>
        </div>

        {/* Active Player Clock Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-mint-border bg-mint-tint px-3 py-2 text-caption">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-semibold text-fg">{game.whiteSide}</span>
            {frame.isCheckmate && (
              <span className="arena-checkmate-pill" role="status">
                <Icon name="trophy" size={13} className="shrink-0" />
                <span>Mate · {frame.san}</span>
              </span>
            )}
          </div>
          <span className="rounded-board border border-mint-border bg-surface px-2 py-0.5 font-mono font-bold tabular-nums text-fg-win">
            {frame.clockBottom}
          </span>
        </div>

        {/* Interactive 4-Ply SAN Scrubbing Strip */}
        <div
          className="grid grid-cols-4 gap-1.5"
          role="group"
          aria-label="Scrub tactical move sequence"
          onKeyDown={handleScrubKeyDown}
        >
          {game.frames.map((step, idx) => {
            const selected = idx === frameIdx;
            return (
              <button
                key={step.san}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setPaused(true);
                  setFrameIdx(idx);
                }}
                className={`min-h-11 rounded-control border px-1.5 py-1.5 font-mono text-overline font-semibold transition-colors cursor-pointer ${
                  selected
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-line bg-inset text-fg-muted hover:border-line-strong hover:text-fg"
                }`}
              >
                {step.san}
              </button>
            );
          })}
        </div>

        <div
          key={`${game.id}-${frameIdx}`}
          className="showcase-selection-feedback flex items-start gap-2 rounded-control border border-line bg-inset px-3 py-2.5 text-caption"
          aria-live="polite"
        >
          <Icon
            name={frame.isCheckmate ? "trophy" : "lightning"}
            size={15}
            className="mt-0.5 shrink-0 text-fg-win"
          />
          <div className="min-w-0">
            <strong className="font-semibold text-fg">{frame.plyLabel} · {frame.san}: </strong>
            <span className="text-fg-muted">{frame.status}</span>
          </div>
        </div>

        <p className="border-t border-line pt-2.5 text-caption text-fg-muted">
          Sample tactical replay · Not a live match.
        </p>
      </div>
    </MagicCard>
  );
}
