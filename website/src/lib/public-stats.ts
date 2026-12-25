import { SITE } from "./config";

export interface PublicPlatformStats {
  completedGames: number;
  puzzlesSolved?: number;
}

const MIN_PUBLIC_GAMES_THRESHOLD = 100;

/**
 * Fetches verified, non-PII aggregate stats from the backend public endpoint during ISR.
 * - Skipped during `next build` so static builds remain fast, deterministic, and offline-safe.
 * - Strict 1.2s timeout and finite-number threshold check; returns `null` when unavailable
 *   so the website never renders invented counters or hangs SSR.
 */
export async function getPublicPlatformStats(): Promise<PublicPlatformStats | null> {
  if (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NODE_ENV === "test"
  ) {
    return null;
  }

  try {
    const res = await fetch(`${SITE.apiUrl.replace(/\/$/, "")}/api/v1/public/stats`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(1200),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!data || typeof data !== "object") return null;
    const record = data as Record<string, unknown>;
    const rawGames = Number(record.completed_games ?? record.completedGames);
    if (!Number.isFinite(rawGames) || rawGames < MIN_PUBLIC_GAMES_THRESHOLD) {
      return null;
    }
    const rawPuzzles = Number(record.puzzles_solved ?? record.puzzlesSolved);
    return {
      completedGames: Math.trunc(rawGames),
      ...(Number.isFinite(rawPuzzles) && rawPuzzles > 0
        ? { puzzlesSolved: Math.trunc(rawPuzzles) }
        : {}),
    };
  } catch {
    return null;
  }
}
