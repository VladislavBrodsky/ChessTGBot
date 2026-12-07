"""Analytics-driven idea ranking for YouTube Shorts / Reels.

Joins live per-video YouTube Analytics (views + average view duration) back to the idea that produced each
published Short, learns which idea features (kind, claim, level, theme) retain viewers best, and ranks the
next candidates by a shrunken-mean score plus an exploration bonus.

Honest-by-design:
- With too few usable observations the exploit term is zero and only exploration/diversity act, so selection
  falls back to the existing curated priority order instead of over-fitting a handful of views.
- Every failure (no credentials, API error, bad cache) degrades to "no model", never to an exception.
"""
from __future__ import annotations

import json
import logging
import math
import os
import time
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, Optional

from . import idea_bank

logger = logging.getLogger("theme_weights")

STATE_DIR = Path(__file__).resolve().parents[1] / "state"
CACHE_FILE = STATE_DIR / "theme_weights.json"

CACHE_TTL_HOURS = 6.0
MIN_OBSERVATIONS = 5       # below this, exploit term is disabled (pure exploration / curated order)
SHRINKAGE_K = 2.0          # pseudo-observations pulling each feature toward the global mean
EXPLORE_C = 0.15           # exploration bonus scale: C / sqrt(n + 1)
DURATION_WEIGHT = 0.6      # retention (avg view duration) matters more than raw reach
VIEWS_WEIGHT = 0.4
THEME_REPEAT_PENALTY = 0.15
CATEGORY_REPEAT_PENALTY = 0.30
PATTERN_REPEAT_PENALTY = 0.10

FEATURE_WEIGHTS = {"kind": 1.0, "claim": 1.0, "level": 0.5, "theme": 1.0, "category": 1.0}


def idea_features(idea: Dict[str, Any]) -> List[str]:
    """Feature keys describing an idea, e.g. ['kind:trap', 'claim:line', 'level:beginner', 'theme:opening trap', 'category:Openings']."""
    claim = str(idea.get("claim") or "")
    bucket = claim if claim.startswith("mate_in_") else "line"
    cat = str(idea.get("category") or ("Openings" if idea.get("kind") == "trap" else "Tactics")).strip()
    return [
        f"kind:{idea.get('kind', 'puzzle')}",
        f"claim:{bucket}",
        f"level:{idea.get('level', 'intermediate')}",
        f"theme:{str(idea.get('theme', '')).strip().lower()}",
        f"category:{cat.lower()}",
    ]


def collect_observations(entries: Iterable[Dict[str, Any]], videos: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Joins published queue entries (idea_id -> video_id) to analytics rows (video_id -> views, avg duration)."""
    ideas = {i["id"]: i for i in idea_bank.IDEAS}
    by_video = {v.get("video_id"): v for v in videos if v.get("video_id")}
    out: List[Dict[str, Any]] = []
    for entry in entries:
        idea = ideas.get(entry.get("idea_id") or "")
        vid = ((entry.get("published") or {}).get("video_id"))
        row = by_video.get(vid)
        if not idea or not row:
            continue
        views = int(row.get("views") or 0)
        if views <= 0:
            continue
        out.append({
            "idea_id": idea["id"],
            "video_id": vid,
            "views": views,
            "avg_view_duration_seconds": float(row.get("avg_view_duration_seconds") or 0.0),
            "features": idea_features(idea),
        })
    return out


def build_model(observations: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Shrunken per-feature performance means from observations. Empty model when there is no usable data."""
    usable = [o for o in observations if o["views"] > 0]
    if not usable:
        return {"n": 0, "global": 0.0, "features": {}}

    max_dur = max(o["avg_view_duration_seconds"] for o in usable) or 1.0
    max_log_views = math.log1p(max(o["views"] for o in usable)) or 1.0
    perfs = []
    for o in usable:
        perf = (
            DURATION_WEIGHT * (o["avg_view_duration_seconds"] / max_dur)
            + VIEWS_WEIGHT * (math.log1p(o["views"]) / max_log_views)
        )
        perfs.append(perf)
    global_mean = sum(perfs) / len(perfs)

    sums: Dict[str, float] = {}
    counts: Dict[str, int] = {}
    for o, perf in zip(usable, perfs):
        for f in o["features"]:
            sums[f] = sums.get(f, 0.0) + perf
            counts[f] = counts.get(f, 0) + 1

    feats = {
        f: {
            "n": counts[f],
            "mean": round((sums[f] + SHRINKAGE_K * global_mean) / (counts[f] + SHRINKAGE_K), 4),
        }
        for f in sums
    }
    return {"n": len(usable), "global": round(global_mean, 4), "features": feats}


def score_idea(idea: Dict[str, Any], model: Dict[str, Any]) -> float:
    """Exploit (learned lift over the global mean) + explore (bonus for rarely-seen features)."""
    exploit_on = model.get("n", 0) >= MIN_OBSERVATIONS
    global_mean = model.get("global", 0.0)
    feats = model.get("features", {})
    total = 0.0
    wsum = 0.0
    for f in idea_features(idea):
        weight = FEATURE_WEIGHTS.get(f.split(":", 1)[0], 1.0)
        stat = feats.get(f)
        n = stat["n"] if stat else 0
        mean = stat["mean"] if stat else global_mean
        exploit = (mean - global_mean) if exploit_on else 0.0
        explore = EXPLORE_C / math.sqrt(n + 1)
        total += weight * (exploit + explore)
        wsum += weight
    return total / wsum if wsum else 0.0


def diversity_penalty(idea: Dict[str, Any], recent: List[Dict[str, Any]]) -> float:
    """Penalise repeating a category or theme within the last two picks, or a third identical kind+claim pattern in a row."""
    if not recent:
        return 0.0
    penalty = 0.0
    theme = str(idea.get("theme", "")).strip().lower()
    cat = str(idea.get("category") or ("Openings" if idea.get("kind") == "trap" else "Tactics")).strip().lower()
    last_two = recent[-2:]
    last_six = recent[-6:]
    penalty += THEME_REPEAT_PENALTY * sum(1 for r in last_two if str(r.get("theme", "")).strip().lower() == theme)
    penalty += CATEGORY_REPEAT_PENALTY * sum(
        1 for r in last_six
        if str(r.get("category") or ("Openings" if r.get("kind") == "trap" else "Tactics")).strip().lower() == cat
    )
    sig = tuple(idea_features(idea)[:2])
    if len(last_two) == 2 and all(tuple(idea_features(r)[:2]) == sig for r in last_two):
        penalty += PATTERN_REPEAT_PENALTY
    return penalty


def rank_candidates(
    candidate_ids: List[str],
    model: Optional[Dict[str, Any]] = None,
    recent_ids: Optional[List[str]] = None,
) -> List[str]:
    """Candidate ids best-first. Ties keep the caller's order, so a model-less call returns the input order."""
    model = model or {"n": 0, "global": 0.0, "features": {}}
    ideas = {i["id"]: i for i in idea_bank.IDEAS}
    recent = [ideas[r] for r in (recent_ids or []) if r in ideas]
    scored = []
    for position, cid in enumerate(candidate_ids):
        idea = ideas.get(cid)
        if idea is None:
            scored.append((float("-inf"), position, cid))
            continue
        scored.append((score_idea(idea, model) - diversity_penalty(idea, recent), position, cid))
    scored.sort(key=lambda t: (-round(t[0], 9), t[1]))
    return [cid for _, _, cid in scored]


def _default_fetcher() -> List[Dict[str, Any]]:
    from . import youtube_analytics  # lazy: avoids importing auth/network machinery unless needed
    return youtube_analytics.fetch_top_videos(limit=50, days=28)


def load_videos(
    ttl_hours: float = CACHE_TTL_HOURS,
    fetcher: Optional[Callable[[], List[Dict[str, Any]]]] = None,
    cache_file: Optional[Path] = None,
    now: Optional[float] = None,
) -> List[Dict[str, Any]]:
    """Analytics rows with a TTL cache so the 60s daemon tick never hammers the Analytics API."""
    cache_file = cache_file or CACHE_FILE
    now = time.time() if now is None else now
    try:
        if cache_file.exists():
            cached = json.loads(cache_file.read_text(encoding="utf-8"))
            if now - float(cached.get("fetched_at", 0)) < ttl_hours * 3600:
                return list(cached.get("videos") or [])
    except Exception as exc:
        logger.warning("theme_weights cache unreadable (%s); refetching", type(exc).__name__)

    try:
        videos = (fetcher or _default_fetcher)() or []
    except Exception as exc:
        logger.warning("theme_weights analytics fetch failed (%s)", type(exc).__name__)
        videos = []

    try:
        cache_file.parent.mkdir(parents=True, exist_ok=True)
        cache_file.write_text(json.dumps({"fetched_at": now, "videos": videos}), encoding="utf-8")
    except Exception as exc:
        logger.warning("theme_weights cache write failed (%s)", type(exc).__name__)
    return videos


def analytics_enabled() -> bool:
    """Off in tests (never hit live analytics from pytest) and via W3_THEME_WEIGHTS=off."""
    if os.getenv("W3_THEME_WEIGHTS", "").strip().lower() in {"off", "0", "false", "no"}:
        return False
    return "PYTEST_CURRENT_TEST" not in os.environ


def current_model(
    entries: Optional[Iterable[Dict[str, Any]]] = None,
    videos: Optional[Iterable[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Live model from published YouTube queue entries + cached analytics; empty model when disabled/unavailable."""
    empty = {"n": 0, "global": 0.0, "features": {}}
    if entries is None and videos is None and not analytics_enabled():
        return empty
    try:
        if entries is None:
            from . import queue
            entries = queue.all_entries(kind="youtube")
        if videos is None:
            videos = load_videos()
        return build_model(collect_observations(entries, videos))
    except Exception as exc:
        logger.warning("theme_weights model unavailable (%s)", type(exc).__name__)
        return empty
