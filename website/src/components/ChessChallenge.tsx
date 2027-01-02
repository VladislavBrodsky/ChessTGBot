"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Chess, type Square } from "chess.js";
import { FogBoard } from "./FogBoard";
import { ChallengeIntro } from "./ChallengeIntro";
import { ChallengePicker } from "./ChallengePicker";
import { Button } from "./ui/Button";
import { PlayButton } from "./PlayButton";
import { ShareButtons } from "./ShareButtons";
import { CHALLENGES } from "@/content/challenges";
import { SITE } from "@/lib/config";
import { trackPuzzleInteraction } from "@/lib/analytics";
import { playChessAudio } from "@/lib/chess-audio";
import { board } from "../../../design-system/website/tokens";
import { Icon } from "@/icons";
import { Confetti } from "./magicui/confetti";

export function ChessChallenge({
  headingId,
  headingAs,
}: {
  headingId?: string;
  headingAs?: "h2" | "h3";
} = {}) {
  const startedPuzzle = useRef<string | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [index, setIndex] = useState(() => {
    const id = new URLSearchParams(window.location.search).get("puzzle");
    return Math.max(
      0,
      CHALLENGES.findIndex((p) => p.id === id),
    );
  });
  const puzzle = CHALLENGES[index];
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [solveTimes, setSolveTimes] = useState<Record<string, number>>({});
  const [position, setPosition] = useState<string>(puzzle.fen);
  const [outcome, setOutcome] = useState<"playing" | "solved" | "revealed">(
    "playing",
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [lastTried, setLastTried] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [moveError, setMoveError] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  const [feedback, setFeedback] = useState(
    "White to move. Find checkmate in one.",
  );

  const allSolved = solvedIds.length === CHALLENGES.length;
  const totalSolveTime = useMemo(
    () =>
      CHALLENGES.reduce((sum, item) => sum + (solveTimes[item.id] ?? 0), 0),
    [solveTimes],
  );

  const squareStyles = useMemo<Record<string, CSSProperties>>(() => {
    if (outcome !== "playing") {
      return {
        [puzzle.from]: { backgroundColor: "rgba(34, 197, 94, 0.28)" },
        [puzzle.to]: { backgroundColor: board.selected },
      };
    }
    const styles: Record<string, CSSProperties> = {};
    if (hint) {
      styles[puzzle.from] = {
        backgroundColor: "rgba(245, 196, 81, 0.42)",
        boxShadow: "inset 0 0 0 2px rgba(245, 196, 81, 0.9)",
      };
    }
    if (selected) {
      styles[selected] = { backgroundColor: board.selected };
      const game = new Chess(puzzle.fen);
      const legalMoves = game.moves({ square: selected as Square, verbose: true });
      for (const mv of legalMoves) {
        if (mv.captured) {
          styles[mv.to] = {
            ...(styles[mv.to] ?? {}),
            backgroundImage:
              "radial-gradient(circle, transparent 56%, rgba(11, 12, 14, 0.34) 58%, rgba(11, 12, 14, 0.34) 72%, transparent 74%)",
          };
        } else {
          styles[mv.to] = {
            ...(styles[mv.to] ?? {}),
            backgroundImage:
              "radial-gradient(circle, rgba(11, 12, 14, 0.30) 21%, transparent 23%)",
          };
        }
      }
    }
    return styles;
  }, [outcome, puzzle.from, puzzle.to, puzzle.fen, hint, selected]);

  function markStarted() {
    if (startedAtRef.current === null) {
      startedAtRef.current = performance.now();
    }
  }

  function reset(next = index) {
    if (next !== index) {
      trackPuzzleInteraction(CHALLENGES[next].id, "switch");
    }
    setIndex(next);
    startedPuzzle.current = null;
    startedAtRef.current = null;
    setPosition(CHALLENGES[next].fen);
    setOutcome("playing");
    setSelected(null);
    setLastTried(null);
    setHint(false);
    setMoveError(false);
    setFeedback("White to move. Find checkmate in one.");
  }

  function tryMove(move: string | { from: string; to: string }) {
    if (outcome !== "playing") return false;
    markStarted();
    if (startedPuzzle.current !== puzzle.id) {
      trackPuzzleInteraction(puzzle.id, "start");
      startedPuzzle.current = puzzle.id;
    }
    const moveNotation =
      typeof move === "string" ? move : `${move.from}-${move.to}`;
    setLastTried(typeof move === "string" ? move : null);
    try {
      const game = new Chess(puzzle.fen);
      game.move(move);
      if (!game.isCheckmate()) {
        trackPuzzleInteraction(puzzle.id, "move_try", {
          move: moveNotation,
          is_checkmate: false,
        });
        setMoveError(true);
        setErrorCount((c) => c + 1);
        if (soundEnabled) playChessAudio("error");
        setFeedback(`${moveNotation} is legal, but not checkmate. Try another move.`);
        return false;
      }
      const elapsed = startedAtRef.current !== null
        ? Math.max(0.8, Math.round(((performance.now() - startedAtRef.current) / 1000) * 10) / 10)
        : 0.8;
      trackPuzzleInteraction(puzzle.id, "solve", {
        winning_move: moveNotation,
      });
      setPosition(game.fen());
      setMoveError(false);
      setOutcome("solved");
      setSolveTimes((prev) => (prev[puzzle.id] ? prev : { ...prev, [puzzle.id]: elapsed }));
      setSolvedIds((current) => (current.includes(puzzle.id) ? current : [...current, puzzle.id]));
      setSelected(null);
      if (soundEnabled) playChessAudio("checkmate");
      setFeedback(`Checkmate with ${puzzle.answer} in ${elapsed.toFixed(1)}s. Nicely calculated.`);
      return true;
    } catch {
      trackPuzzleInteraction(puzzle.id, "move_try", {
        move: moveNotation,
        is_legal: false,
      });
      setMoveError(true);
      setErrorCount((c) => c + 1);
      if (soundEnabled) playChessAudio("error");
      setFeedback("That move isn’t legal here. Drag a piece or tap one of the candidate moves.");
      return false;
    }
  }

  function reveal() {
    trackPuzzleInteraction(puzzle.id, "reveal");
    const game = new Chess(puzzle.fen);
    game.move(puzzle.answer);
    setPosition(game.fen());
    setOutcome("revealed");
    setMoveError(false);
    setSelected(null);
    setLastTried(null);
    setFeedback("Solution shown: " + puzzle.answer);
  }

  return (
    <div className="challenge-layout">
      <ChallengeIntro
        solved={outcome === "solved"}
        solvedCount={solvedIds.length}
        totalCount={CHALLENGES.length}
        explanation={outcome === "playing" ? undefined : puzzle.explanation}
        headingId={headingId}
        headingAs={headingAs}
      />
      <ChallengePicker index={index} solvedIds={solvedIds} onSelect={reset} />
      <div className="challenge-board">
        <div className="relative mx-auto min-w-0 w-full max-w-100">
          <Confetti
            key={`${puzzle.id}-${allSolved ? "mastery" : "solve"}`}
            burst={outcome === "solved" ? `${puzzle.id}-${allSolved ? "all" : "one"}` : null}
            celebration={allSolved ? "mastery" : "default"}
          />
          <div className="challenge-board-heading">
            <span className="min-w-0 font-semibold text-fg">{puzzle.name}</span>
            <div className="flex shrink-0 items-center gap-2">
              <span className="whitespace-nowrap font-mono tabular-nums text-fg-muted">
                <span className="hidden sm:inline">{outcome === "playing" ? "Mate in 1" : "Checkmate"} · </span>
                0{index + 1}/03
              </span>
              <button
                type="button"
                aria-pressed={soundEnabled}
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playChessAudio("move");
                }}
                aria-label={soundEnabled ? "Mute board sound effects" : "Enable tactile board sound effects"}
                className={`inline-flex min-h-11 items-center gap-1 rounded-pill border px-2.5 font-mono text-overline uppercase transition-colors cursor-pointer ${
                  soundEnabled
                    ? "border-mint-border bg-mint-tint text-fg-win"
                    : "border-line bg-inset text-fg-muted hover:text-fg"
                }`}
              >
                <span>{soundEnabled ? "SFX on" : "SFX"}</span>
              </button>
            </div>
          </div>
          <FogBoard
            position={position}
            label={
              outcome === "playing"
                ? puzzle.label
                : "Checkmate. " + puzzle.explanation
            }
            allowDragging={outcome === "playing"}
            showNotation
            onPieceDrop={({ sourceSquare, targetSquare }) =>
              targetSquare
                ? tryMove({ from: sourceSquare, to: targetSquare })
                : false
            }
            onSquareClick={({ square }) => {
              if (outcome !== "playing") return;
              markStarted();
              const game = new Chess(puzzle.fen);
              const piece = game.get(square as Parameters<typeof game.get>[0]);
              if (piece && piece.color === game.turn()) {
                setSelected(square === selected ? null : square);
                return;
              }
              if (selected) {
                tryMove({ from: selected, to: square });
                setSelected(null);
              }
            }}
            squareStyles={squareStyles}
          />
        </div>
      </div>
      <div className="challenge-controls space-y-3">
        {outcome === "playing" && (
          <div className="space-y-1.5">
            <p className="text-caption font-semibold text-fg-muted">
              Pick the winning move (or play on the board)
            </p>
            <div className="challenge-candidates" role="group" aria-label="Candidate moves">
              {puzzle.options.map((san) => {
                const isWrongAttempt = moveError && lastTried === san;
                return (
                  <button
                    key={san}
                    type="button"
                    onClick={() => tryMove(san)}
                    data-invalid={isWrongAttempt ? "true" : undefined}
                    className="challenge-candidate-btn"
                  >
                    <Icon name="lightning" size={14} className="shrink-0 text-fg-win" />
                    <span>{san}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <p
          key={`${puzzle.id}-${outcome}-${errorCount}`}
          id="challenge-feedback"
          role="status"
          className={`challenge-feedback text-caption font-medium ${
            moveError ? "input-error-shake" : "showcase-selection-feedback"
          }`}
          data-outcome={outcome}
          data-error={moveError}
        >
          {feedback}
        </p>
        {allSolved && (
          <div className="challenge-mastery-banner" role="status">
            <div className="flex items-start gap-2.5">
              <Icon name="trophy" size={20} className="mt-0.5 shrink-0 text-fg-premium" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-body-sm font-semibold text-fg">
                    3/3 Mate-in-1 Mastery
                  </strong>
                  <span className="font-mono text-caption font-semibold tabular-nums text-fg-premium">
                    {totalSolveTime.toFixed(1)}s session
                  </span>
                </div>
                <p className="text-caption text-fg-muted">
                  All three checkmate patterns solved in this session. Ready to test your tactics against real opponents?
                </p>
              </div>
            </div>
          </div>
        )}
        {hint && outcome === "playing" && (
          <p className="rounded-control border border-mint-border bg-mint-tint px-3 py-2 text-caption text-fg">
            {puzzle.hint}
          </p>
        )}
        {outcome === "playing" ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                if (!hint) trackPuzzleInteraction(puzzle.id, "hint");
                setHint(!hint);
              }}
              aria-expanded={hint}
            >
              {hint ? "Hide hint" : "Give me a hint"}
            </Button>
            <Button variant="soft" size="sm" onClick={reveal}>
              Show solution
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" size="sm" onClick={() => reset()}>
              <Icon name="arrow-counter-clockwise" size={16} />
              Try again
            </Button>
            <Button size="sm" onClick={() => reset((index + 1) % CHALLENGES.length)}>
              Next position
              <Icon name="arrow-right" size={16} />
            </Button>
            <PlayButton variant="ghost" size="sm" trackingLocation="puzzle_solved_banner" />
          </div>
        )}
        <ShareButtons
          title={outcome === "solved"
            ? `I found mate in ${puzzle.name}. Can you solve the same position?`
            : `Can you find the mate in one? Try ${puzzle.name}.`}
          url={`${SITE.url}/academy?puzzle=${puzzle.id}#challenge`}
          compact
        />
      </div>
    </div>
  );
}
