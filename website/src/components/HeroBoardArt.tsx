import { Icon } from "@/icons";
import { ChessPieceIcon } from "./ChessPieceIcon";

/**
 * Bespoke architectural chess visuals for /rules and /blog heroes,
 * eliminating the duplicated 3D open-book sculpture across 3 major routes.
 */
export function HeroBoardArt({ variant }: { variant: "rules" | "journal" }) {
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
        <div
          aria-hidden="true"
          className="grid grid-cols-8 overflow-hidden rounded-control border border-line"
        >
          {ranks.map((rank, rIdx) =>
            files.map((file, fIdx) => {
              const sq = `${file}${rank}`;
              const isDark = (rIdx + fIdx) % 2 === 1;
              const isOrigin = sq === "e4";
              const isTarget = targets.has(sq);
              return (
                <div
                  key={sq}
                  className={`relative aspect-square flex items-center justify-center ${
                    isOrigin
                      ? "bg-mint-tint"
                      : isDark
                        ? "bg-inset"
                        : "bg-elevated"
                  }`}
                >
                  {isOrigin && (
                    <ChessPieceIcon piece="knight" className="size-5 text-fg-win" />
                  )}
                  {isTarget && (
                    <span className="size-2.5 rounded-full bg-win-fill" />
                  )}
                  {fIdx === 0 && (
                    <span className="absolute start-0.5 top-0.5 font-mono text-[9px] leading-none text-fg-muted">
                      {rank}
                    </span>
                  )}
                  {rIdx === 7 && (
                    <span className="absolute bottom-0.5 end-0.5 font-mono text-[9px] leading-none text-fg-muted">
                      {file}
                    </span>
                  )}
                </div>
              );
            }),
          )}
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
        <span>39 verified guides</span>
        <span>EN · ES · RU</span>
      </figcaption>
    </figure>
  );
}
