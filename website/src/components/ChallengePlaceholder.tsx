import { ChallengeIntro } from "./ChallengeIntro";
import { ChallengePicker } from "./ChallengePicker";
import { StaticChessBoard } from "./StaticChessBoard";
import { Button } from "./ui/Button";
import { Icon } from "@/icons";
import { CHALLENGES } from "@/content/challenges";

/** Match the loaded workspace instead of guessing heights with blank bars. */
export function ChallengePlaceholder({
  error = false,
  headingId,
  headingAs,
}: {
  error?: boolean;
  headingId?: string;
  headingAs?: "h2" | "h3";
}) {
  const puzzle = CHALLENGES[0];
  return (
    <div className="challenge-layout" aria-busy={!error} data-error={error}>
      <ChallengeIntro solvedCount={0} totalCount={CHALLENGES.length} headingId={headingId} headingAs={headingAs} />
      {!error && <ChallengePicker disabled />}
      <div className="challenge-board">
        <div className="mx-auto min-w-0 w-full max-w-100">
          <div className="challenge-board-heading">
            <span className="font-semibold text-fg">{puzzle.name}</span>
            <span className="text-fg-muted">White to move · 01/03</span>
          </div>
          <StaticChessBoard fen={puzzle.fen} label={puzzle.label} />
        </div>
      </div>
      {error ? (
        <div className="challenge-controls space-y-4">
          <h3 className="text-heading-sm font-medium">Let’s try that again</h3>
          <p className="text-body text-fg-muted">Your board is here. Reload to try the move controls again.</p>
          <Button onClick={() => window.location.reload()}>
            Reload challenge
            <Icon name="arrow-counter-clockwise" size={16} />
          </Button>
        </div>
      ) : (
        <div className="challenge-controls challenge-loading-controls loading-sheen space-y-3" aria-hidden="true" inert>
          <div className="space-y-1.5">
            <p className="text-caption font-semibold text-fg-muted">
              Pick the winning move (or play on the board)
            </p>
            <div className="challenge-candidates">
              {puzzle.options.map((san) => (
                <button key={san} type="button" disabled className="challenge-candidate-btn">
                  <Icon name="lightning" size={14} className="shrink-0 text-fg-win" />
                  <span>{san}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="challenge-feedback text-caption font-medium">
            White to move. Find checkmate in one.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button disabled variant="soft" size="sm">Give me a hint</Button>
            <Button disabled variant="soft" size="sm">Show solution</Button>
          </div>
          <div className="border-t border-line pt-4">
            <p className="mb-3 text-caption font-medium text-fg-muted">Make it a friendly rivalry</p>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <Button disabled variant="secondary" size="sm">
                <Icon name="paper-plane-tilt" size={16} />
                Challenge a friend
              </Button>
              <Button disabled variant="secondary" size="sm">
                <Icon name="copy" size={16} />
                Copy link
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
