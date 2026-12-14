import { CHALLENGES } from "@/content/challenges";
import { Icon } from "@/icons";

/** Compact 3-tab position switcher shared across mobile and desktop. */
export function ChallengePicker({
  index = 0,
  solvedIds = [],
  onSelect,
  disabled = false,
}: {
  index?: number;
  solvedIds?: readonly string[];
  onSelect?: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="challenge-position-picker min-w-0">
      <div className="challenge-tabs" role="tablist" aria-label="Choose a tactical position">
        {CHALLENGES.map((puzzle, i) => {
          const isSolved = solvedIds.includes(puzzle.id);
          return (
            <button
              key={puzzle.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              disabled={disabled}
              onClick={() => onSelect?.(i)}
              className="challenge-tab"
            >
              <span className="challenge-tab-num" aria-hidden="true">0{i + 1}</span>
              <span className="truncate">{puzzle.shortName}</span>
              {isSolved && (
                <span aria-label="Solved" className="inline-flex shrink-0 text-fg-win">
                  <Icon name="check-circle" size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
