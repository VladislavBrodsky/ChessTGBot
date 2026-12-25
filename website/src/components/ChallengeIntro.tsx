import { Badge } from "./ui/Badge";

export function ChallengeIntro({
  solved = false,
  solvedCount = 0,
  totalCount = 3,
  explanation,
  headingId = "challenge-title",
  headingAs = "h2",
}: {
  solved?: boolean;
  solvedCount?: number;
  totalCount?: number;
  explanation?: string;
  headingId?: string;
  headingAs?: "h2" | "h3";
}) {
  const Heading = headingAs;
  return (
    <div className="challenge-intro">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent" icon="target">
            Mate in 1
          </Badge>
          <div
            className="inline-flex items-center gap-2 rounded-pill border border-line bg-inset px-2.5 py-1 text-caption font-mono tabular-nums text-fg-muted"
            aria-label={`${solvedCount} of ${totalCount} solved`}
          >
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: totalCount }, (_, i) => (
                <span
                  key={i}
                  className={`size-1.5 rounded-full ${i < solvedCount ? "bg-win-fill" : "bg-line-strong"}`}
                />
              ))}
            </span>
            <span>
              {solvedCount}/{totalCount} solved
            </span>
          </div>
        </div>
        <Heading id={headingId} className="text-heading-sm font-semibold tracking-tight text-fg">
          {solved ? "Checkmate — nicely calculated" : "Find the winning move"}
        </Heading>
      </div>
      <p className="max-w-[44ch] text-body-sm text-fg-muted">
        {explanation || "Tap or drag on the board — or pick one of the candidate moves below."}
      </p>
    </div>
  );
}
