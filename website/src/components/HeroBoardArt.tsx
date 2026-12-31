import { Icon } from "@/icons";
import { board } from "../../../design-system/website/tokens";
import { BoardFrame } from "./BoardFrame";

/**
 * Bespoke architectural chess visuals for /rules and /blog heroes,
 * unified on the shared Fog/Grandmaster board tokens so every board across
 * Home, Rules, Academy, Fair Play, and Journal shares one visual language.
 */
export function HeroBoardArt({
  variant,
  guideCount = 41,
}: {
  variant: "rules" | "journal";
  guideCount?: number;
}) {
  if (variant === "rules") {
    const files = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
    const ranks = [8, 7, 6, 5, 4, 3, 2, 1] as const;
    const targets = new Set(["d6", "f6", "g5", "g3", "f2", "d2", "c3", "c5"]);
    return (
      <figure
        data-art="rules"
        className="mx-auto w-full max-w-[23rem] rounded-card border border-line bg-surface p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-2 text-caption">
          <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
            <Icon name="strategy" size={15} className="text-fg-win" />
            <span>FIDE 8×8 Coordinate Grid</span>
          </span>
          <span className="font-mono text-overline text-fg-win">Ne4 · 8 squares</span>
        </div>
        <div aria-hidden="true">
          <BoardFrame notation>
            <div className="static-board">
              {ranks.map((rank, rIdx) =>
                files.map((file, fIdx) => {
                  const sq = `${file}${rank}`;
                  const isDark = (rIdx + fIdx) % 2 === 1;
                  const isOrigin = sq === "e4";
                  const isTarget = targets.has(sq);
                  return (
                    <div
                      key={sq}
                      className="static-board-square relative"
                      style={{
                        background: isOrigin
                          ? board.selected
                          : isDark
                            ? board.squareDark
                            : board.squareLight,
                      }}
                    >
                      {isOrigin && (
                        <svg
                          viewBox="0 0 48 48"
                          fill={board.pieceWhite.fill}
                          stroke={board.pieceWhite.stroke}
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M15 37c0-6 3.5-9.5 4.5-13.5-2.5.5-5.5 1.5-7 3.5l-2.5-3.5c1-4.5 5-9.5 9-12.5l1-4.5 4.5 3c2.5 0 6.5 1.5 8.5 6 2 4.5 2 11 1.5 21.5Z" />
                          <circle cx="21.5" cy="15.5" r="1.4" fill="#000000" stroke="none" />
                          <path d="M12 37h24l2.5 5h-29Z" />
                        </svg>
                      )}
                      {isTarget && (
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: board.moveHint }}
                        />
                      )}
                    </div>
                  );
                }),
              )}
            </div>
          </BoardFrame>
        </div>
        <figcaption className="mt-3 flex items-center justify-between gap-2 text-caption text-fg-muted">
          <span>64 squares · 6 piece laws</span>
          <span className="font-mono text-overline text-fg">1–60m flat clocks</span>
        </figcaption>
      </figure>
    );
  }

  return (
    <figure
      data-art="journal"
      className="mx-auto w-full max-w-[23rem] rounded-card border border-line bg-surface p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
        <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-fg">
          <Icon name="book-open-text" size={15} className="text-fg-win" />
          <span>Chronicles Notation</span>
        </span>
        <span className="font-mono text-overline text-fg-win">C50 · Italian</span>
      </div>
      <ol className="mt-3 divide-y divide-line font-mono text-caption">
        <li className="flex items-center justify-between py-2.5">
          <span className="text-fg-muted">1. e4 e5</span>
          <span className="font-sans text-caption font-medium text-fg">Center control</span>
        </li>
        <li className="flex items-center justify-between py-2.5">
          <span className="text-fg-muted">2. Nf3 Nc6</span>
          <span className="font-sans text-caption font-medium text-fg">Knight pressure</span>
        </li>
        <li className="flex items-center justify-between py-2.5">
          <span className="font-semibold text-fg-win">3. Bc4</span>
          <span className="font-sans text-caption font-semibold text-fg-win">Target f7</span>
        </li>
      </ol>
      <figcaption className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-caption text-fg-muted">
        <span>{guideCount} verified guides</span>
        <span>EN · ES · RU</span>
      </figcaption>
    </figure>
  );
}
