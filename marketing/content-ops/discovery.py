"""Read-only chess news and YouTube opportunity report; never drafts or publishes claims.

Uses the official YouTube Data API v3 (`playlistItems` + batched `videos.list`) authenticated
either via `YOUTUBE_API_KEY` or via the existing YouTube OAuth 2.0 Bearer token
(`pipeline/youtube_auth.py`), respecting robots.txt and YouTube's official API contract.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import statistics
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from agents.scraper import ScraperAgent
from keyword_strategy import article_candidates, prioritize
from pipeline import youtube_auth

HERE = Path(__file__).resolve().parent
API = "https://www.googleapis.com/youtube/v3/"

IMPORTANT_EVENT_PATTERNS = (
    r"\bworld\s+(?:chess\s+)?champion(?:ship)?\b",
    r"\bworld\s+(?:rapid|blitz)\b",
    r"\bfide\b",
    r"\bcandidates\b",
    r"\bspeed\s+chess\s+championship\b|\bscc\b",
    r"\btotal\s+(?:world\s+)?chess\b",
    r"\btitled\s+tuesday\b",
    r"\barmageddon\b",
    r"\bolympiad\b",
    r"\bworld\s+cup\b",
    r"\bgrand\s+swiss\b",
    r"\bfreestyle\s+chess\b",
    r"\btata\s+steel\b|\bnorway\s+chess\b|\bsinquefield\b|\bgrand\s+chess\s+tour\b",
    r"\bmagnus\b|\bcarlsen\b|\bhikaru\b|\bnakamura\b|\bgukesh\b|\bfirouzja\b|\bgiri\b|"
    r"\bcaruana\b|\bnepomniachtchi\b|\bdubov\b|\bsindarov\b|\bpragg\w*\b|\berigaisi\b|\babdusattorov\b|\bniemann\b",
    r"чемпионат\s+мира|фиде|карлсен|дубов|непомнящий",
    r"campeonato\s+mundial|torneo|gran\s+maestro",
)
CHESS_TERMS = (
    r"\bchess\b|\bgambit\b|\bmate\b|\bcheckmate\b|\bblitz\b|\bbullet\b|\bgrandmaster\b|\bgm\b|"
    r"\brook\b|\bqueen\b|\bknight\b|\bbishop\b|\bpawn\b|\belo\b|\bendgame\b|\bopening\b|\bblunder\b|\brapid\b",
    r"шахмат|мат\b|гамбит|блиц|гроссмейстер|ферз|ладь|дебют|эндшпил",
    r"ajedrez|jaque|gambito|apertura|jugada|reloj|torneo",
)
OFF_TOPIC_PATTERNS = (
    r"\bgta\s*6\s+lore\b",
    r"\bzelda\b",
    r"\bunsung\s+warriors\b",
    r"\bcounter\s*strike\b",
    r"\bclean\s+shave\b|\bvimal\s+anna\b|\bhaircut\b|\bgym\s+vlog\b",
)


def classify_youtube_event(title: str, description: str = "") -> Dict[str, Any]:
    """Identifies whether a YouTube video covers an important chess event and filters off-topic uploads."""
    combined = f"{title or ''} {description or ''}".strip()
    if not combined:
        return {"is_chess_relevant": True, "is_important_event": False, "event_score": 0}
    has_chess = any(re.search(pat, combined, re.I) for pat in CHESS_TERMS)
    has_event = any(re.search(pat, combined, re.I) for pat in IMPORTANT_EVENT_PATTERNS)
    is_off_topic = any(re.search(pat, title or "", re.I) for pat in OFF_TOPIC_PATTERNS) and not re.search(
        r"\bchess\b|шахмат|ajedrez", title or "", re.I
    )
    if is_off_topic:
        return {"is_chess_relevant": False, "is_important_event": False, "event_score": -10}
    event_score = (25 if has_event else 0) + (10 if has_chess else 0)
    return {
        "is_chess_relevant": bool(has_chess or has_event or not is_off_topic),
        "is_important_event": bool(has_event),
        "event_score": event_score,
    }


def _get(endpoint: str, params: dict, headers: Optional[Dict[str, str]] = None) -> dict:
    url = API + endpoint + "?" + urlencode(params)
    req = Request(url, headers=headers or {})
    with urlopen(req, timeout=15) as response:
        return json.load(response)


def _utc(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def rank_videos(videos: List[Dict[str, Any]], now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """Compare view velocity to each channel's own recent median; signal is a hypothesis."""
    now = now or datetime.now(timezone.utc)
    candidates: List[Dict[str, Any]] = []
    for item in videos:
        try:
            age = (now - _utc(item["published_at"])).total_seconds() / 3600
            views = int(item["views"])
        except (KeyError, ValueError, TypeError):
            continue
        if not 0.25 <= age <= 168 or views < 0:
            continue
        meta = classify_youtube_event(item.get("title", ""), item.get("description", ""))
        if item.get("title") and not meta["is_chess_relevant"]:
            continue
        candidates.append(
            {
                **item,
                "age_hours": round(age, 1),
                "views_per_hour": round(views / max(age, 0.5), 1),
                "is_important_event": meta["is_important_event"],
                "event_score": meta["event_score"],
            }
        )
    by_channel: Dict[str, List[float]] = {}
    for item in candidates:
        by_channel.setdefault(item["channel_id"], []).append(item["views_per_hour"])
    for item in candidates:
        peers = by_channel[item["channel_id"]]
        baseline = list(peers)
        baseline.remove(item["views_per_hour"])
        item["baseline_views_per_hour"] = round(statistics.median(baseline), 1) if len(baseline) >= 2 else None
        item["velocity_lift"] = (
            round(item["views_per_hour"] / item["baseline_views_per_hour"], 2)
            if item["baseline_views_per_hour"]
            else None
        )
        item["signal"] = "outlier" if item["velocity_lift"] and item["velocity_lift"] >= 2 else "unproven"
    return sorted(
        candidates,
        key=lambda row: (
            1 if row.get("signal") == "outlier" else 0,
            row.get("velocity_lift") or 0,
            row.get("event_score") or 0,
            row["views_per_hour"],
        ),
        reverse=True,
    )


def youtube_videos(
    sources: List[Dict[str, Any]],
    api_key: Optional[str] = None,
    max_channels: int = 15,
    auth_headers: Optional[Dict[str, str]] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Uploads playlists plus batched statistics via the official YouTube Data API v3.

    Accepts either `api_key` (`YOUTUBE_API_KEY`) or OAuth `auth_headers` (`Authorization: Bearer ...`).
    """
    raw: List[Dict[str, Any]] = []
    failures: List[Dict[str, Any]] = []
    channels = [
        s
        for s in sources
        if s.get("kind") == "youtube_channel"
        and s.get("verified")
        and s.get("automation_allowed")
        and s.get("channel_id")
    ]
    for source in sorted(channels, key=lambda s: (-int(s.get("priority", 0)), s.get("id", "")))[:max_channels]:
        try:
            playlist = "UU" + source["channel_id"][2:]
            params: Dict[str, Any] = {"part": "snippet", "playlistId": playlist, "maxResults": 8}
            if api_key:
                params["key"] = api_key
            data = _get("playlistItems", params, headers=auth_headers)
            for item in data.get("items", []):
                snippet = item["snippet"]
                if snippet.get("liveBroadcastContent") == "upcoming":
                    continue
                video_id = snippet["resourceId"]["videoId"]
                raw.append(
                    {
                        "video_id": video_id,
                        "channel_id": source["channel_id"],
                        "channel": source["name"],
                        "language": source.get("language", "en"),
                        "title": snippet.get("title", ""),
                        "description": (snippet.get("description") or "")[:300],
                        "published_at": snippet.get("publishedAt"),
                        "url": "https://www.youtube.com/watch?v=" + video_id,
                        "source": "youtube-data-api",
                    }
                )
        except Exception as exc:
            failures.append(
                {"source": source["id"], "error": type(exc).__name__, "http_status": getattr(exc, "code", None)}
            )
    ids = list(dict.fromkeys(row["video_id"] for row in raw))
    stats: Dict[str, Dict[str, Any]] = {}
    for start in range(0, len(ids), 50):
        try:
            params = {"part": "statistics", "id": ",".join(ids[start : start + 50])}
            if api_key:
                params["key"] = api_key
            data = _get("videos", params, headers=auth_headers)
            stats.update({item["id"]: item.get("statistics", {}) for item in data.get("items", [])})
        except Exception as exc:
            failures.append(
                {
                    "source": "youtube-statistics",
                    "error": type(exc).__name__,
                    "http_status": getattr(exc, "code", None),
                }
            )
    enriched = []
    for row in raw:
        st = stats.get(row["video_id"])
        if st and "viewCount" in st:
            enriched.append(
                {
                    **row,
                    "views": int(st["viewCount"]),
                    "likes": int(st.get("likeCount", 0)) if "likeCount" in st else None,
                    "comments": int(st.get("commentCount", 0)) if "commentCount" in st else None,
                }
            )
    return enriched, failures


def vidiq_context(path: Optional[str]) -> List[Dict[str, Any]]:
    """Optional user-provided vidIQ export. Context only; never combined with API counts."""
    if not path:
        return []
    with Path(path).open(newline="", encoding="utf-8-sig") as stream:
        return [
            {k: v for k, v in row.items() if k in {"video_id", "keyword", "search_volume", "competition", "captured_at"}}
            for row in csv.DictReader(stream)
        ][:500]


def _resolve_youtube_auth() -> Tuple[Optional[str], Optional[Dict[str, str]], Optional[str]]:
    """Returns (api_key, oauth_headers, error_message) for official YouTube Data API v3 discovery."""
    api_key = (os.getenv("YOUTUBE_API_KEY") or "").strip() or None
    if api_key:
        return api_key, None, None
    if youtube_auth.is_configured():
        try:
            return None, youtube_auth.get_auth_headers(), None
        except Exception as exc:
            return None, None, f"YouTube OAuth refresh failed ({type(exc).__name__}); run `daily.py youtube-auth --local`"
    return None, None, "YOUTUBE_API_KEY absent and YouTube OAuth not configured; official video metrics unavailable"


def build_report(
    gsc_csv: Optional[str] = None,
    vidiq_csv: Optional[str] = None,
    include_network: bool = True,
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc)
    scraper = ScraperAgent()
    report: Dict[str, Any] = {
        "captured_at": now.isoformat(),
        "keywords": article_candidates(prioritize(gsc_csv)),
        "news": [],
        "competitors": [],
        "youtube": [],
        "vidiq_context": vidiq_context(vidiq_csv),
        "failures": [],
        "editorial_rules": [
            "Read the full primary page and verify event date and chess claims before publishing",
            "A velocity outlier is an opportunity signal, not proof a topic will go viral",
            "Create original text, diagrams and media; credit sources",
            "Do not publish unverified news or product claims",
        ],
    }
    if not include_network:
        return report
    try:
        report["news"] = scraper.fetch_feed_trends(limit=20)
        report["failures"].extend(s for s in getattr(scraper, "feed_status", []) if s.get("error"))
    except Exception as exc:
        report["failures"].append({"source": "feeds", "error": str(exc)[:160]})
    try:
        report["competitors"] = scraper.inspect_telegram_competitors(["chesscom_ru", "edchessss"])[:30]
        report["failures"].extend(getattr(scraper, "competitor_failures", []))
    except Exception as exc:
        report["failures"].append({"source": "telegram", "error": str(exc)[:160]})
    api_key, oauth_headers, auth_err = _resolve_youtube_auth()
    if api_key or oauth_headers:
        videos, failures = youtube_videos(
            scraper.sources.get("viral_sources", []),
            api_key=api_key,
            auth_headers=oauth_headers,
        )
        report["youtube"] = rank_videos(videos, now)
        report["failures"].extend(failures)
    else:
        report["failures"].append({"source": "youtube", "error": auth_err})
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--gsc-csv")
    parser.add_argument("--vidiq-csv")
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--output", default=str(HERE / "state" / "latest-discovery.json"))
    args = parser.parse_args()
    report = build_report(args.gsc_csv, args.vidiq_csv, not args.offline)
    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(
        json.dumps(
            {
                "report": str(out),
                "keywords": len(report["keywords"]),
                "news": len(report["news"]),
                "youtube": len(report["youtube"]),
                "failures": report["failures"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
