"use client";

import { useRef, useState } from "react";
import { Chess } from "chess.js";
import { FogBoard } from "./FogBoard";
import { ChallengeIntro } from "./ChallengeIntro";
import { ChallengePicker } from "./ChallengePicker";
import { Button } from "./ui/Button";
import { PlayButton } from "./PlayButton";
import { ShareButtons } from "./ShareButtons";
import { CHALLENGES } from "@/content/challenges";
import { SITE } from "@/lib/config";
import { trackPuzzleInteraction } from "@/lib/analytics";
import { board } from "../../../design-system/website/tokens";
import { Icon } from "@/icons";
import { Confetti } from "./magicui/confetti";

export function ChessChallenge() {
  const startedPuzzle = useRef<string | null>(null);
  const [index, setIndex] = useState(() => {
    const id = new URLSearchParams(window.location.search).get("puzzle");
    return Math.max(
      0,
      CHALLENGES.findIndex((p) => p.id === id),
    );
  });
  const puzzle = CHALLENGES[index];
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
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

  function reset(next = index) {
    if (next !== index) {
      trackPuzzleInteraction(CHALLENGES[next].id, "switch");
    }
    setIndex(next);
    startedPuzzle.current = null;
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
        setFeedback(`${moveNotation} is legal, but not checkmate. Try another move.`);
        return false;
      }
      trackPuzzleInteraction(puzzle.id, "solve", {
        winning_move: moveNotation,
      });
      setPosition(game.fen());
      setMoveError(false);
      setOutcome("solved");
      setSolvedIds((current) => (current.includes(puzzle.id) ? current : [...current, puzzle.id]));
      setSelected(null);
      setFeedback(`Checkmate with ${puzzle.answer}. Nicely calculated.`);
      return true;
    } catch {
      trackPuzzleInteraction(puzzle.id, "move_try", {
        move: moveNotation,
        is_legal: false,
      });
      setMoveError(true);
      setErrorCount((c) => c + 1);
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
      />
      <ChallengePicker index={index} solvedIds={solvedIds} onSelect={reset} />
      <div className="challenge-board">
        <div className="relative mx-auto min-w-0 w-full max-w-100">
          <Confetti key={puzzle.id} burst={outcome === "solved" ? puzzle.id : null} />
          <div className="challenge-board-heading">
            <span className="truncate font-semibold text-fg">{puzzle.name}</span>
            <span className="shrink-0 whitespace-nowrap font-mono tabular-nums text-fg-muted">
              {outcome === "playing" ? "Mate in 1" : "Checkmate"} · 0{index + 1}/03
            </span>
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
            squareStyles={
              outcome !== "playing"
                ? { [puzzle.to]: { backgroundColor: board.selected } }
                : selected
                  ? { [selected]: { backgroundColor: board.selected } }
                  : {}
            }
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
