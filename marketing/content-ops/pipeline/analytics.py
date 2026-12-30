"""Real-Time Performance Analytics & Lead Generation Auditor.

Tracks live impression counts, engagement rates, bookmark ratios, and follower velocity
across X (Twitter) and Telegram to power the CMO Agent's dynamic strategy feedback loop.
"""
from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import requests

from . import queue, x_publisher, telegram_publisher, youtube_analytics, meta_analytics

logger = logging.getLogger("analytics")

STATE_DIR = Path(__file__).resolve().parents[1] / "state"
REPORTS_DIR = Path(__file__).resolve().parents[1] / "reports"
METRICS_FILE = STATE_DIR / "performance_metrics.json"


def fetch_x_metrics(limit: int = 20) -> Dict[str, Any]:
    """Fetches live public metrics for recent tweets and account follower count."""
    try:
        auth = x_publisher.get_oauth1_auth()
        # 1. Account profile metrics
        user_res = requests.get(
            "https://api.x.com/2/users/me?user.fields=public_metrics,description,created_at",
            auth=auth,
            timeout=10,
        )
        if not user_res.ok:
            return {"account": {}, "recent_tweets": [], "error": f"account_http_{user_res.status_code}"}
        user_data = user_res.json().get("data", {})
        if not user_data.get("id"):
            return {"account": {}, "recent_tweets": [], "error": "account_data_unavailable"}

        # 2. Recent tweet metrics
        uid = user_data.get("id")
        tweets_metrics = []
        t_res = requests.get(
            f"https://api.x.com/2/users/{uid}/tweets?max_results={min(limit, 100)}&tweet.fields=public_metrics,created_at,text",
            auth=auth,
            timeout=10,
        )
        if not t_res.ok:
            return {"account": user_data, "recent_tweets": [], "error": f"tweets_http_{t_res.status_code}"}
        tweets_metrics = t_res.json().get("data", [])

        return {
            "account": {
                "username": user_data.get("username"),
                "name": user_data.get("name"),
                "followers": (user_data.get("public_metrics") or {}).get("followers_count", 0),
                "following": (user_data.get("public_metrics") or {}).get("following_count", 0),
                "tweet_count": (user_data.get("public_metrics") or {}).get("tweet_count", 0),
            },
            "recent_tweets": tweets_metrics,
            "available": True,
        }
    except Exception as e:
        logger.warning("Error fetching live X metrics: %s", type(e).__name__)
        return {"account": {}, "recent_tweets": [], "error": type(e).__name__}


def fetch_telegram_metrics() -> Dict[str, Any]:
    """Fetches channel subscriber count and chat metrics."""
    token, channel = telegram_publisher._credentials()
    if not token or not channel:
        return {"members": None, "configured": False, "available": False}
    try:
        res = requests.get(
            f"https://api.telegram.org/bot{token}/getChatMemberCount?chat_id={channel}",
            timeout=10,
        )
        count = res.json().get("result") if res.ok else None
        return {"channel": channel, "members": count, "configured": True, "available": isinstance(count, int)}
    except Exception as e:
        # Request exceptions can embed the bot token in their URL.
        logger.warning("Error fetching Telegram metrics: %s", type(e).__name__)
        return {"members": None, "configured": True, "available": False, "error": type(e).__name__}


def fetch_youtube_metrics(days: int = 28) -> Dict[str, Any]:
    """Fetches YouTube channel overview and video analytics."""
    return youtube_analytics.get_full_youtube_analytics(days=days)


def fetch_meta_metrics(days: int = 28) -> Dict[str, Any]:
    """Fetches Facebook Page and Instagram Business analytics."""
    return meta_analytics.get_full_meta_analytics(days=days)


def fetch_product_kpis() -> Dict[str, Any]:
    """Optionally fetches live North Star & Play/Academy KPIs from backend /api/v1/admin/player-metrics.

    Gracefully returns available=False when W3_ADMIN_TOKEN (or METRICS_READ_TOKEN) is unset
    or the API is unreachable.
    """
    api_base = (os.environ.get("W3_API_BASE") or "https://api.web3chess.online").rstrip("/")
    raw_token = os.environ.get("W3_ADMIN_TOKEN") or os.environ.get("METRICS_READ_TOKEN") or ""
    token = raw_token.strip().strip('"').strip("'")
    empty = {
        "available": False,
        "error": "not_configured",
        "waep_7d": None,
        "dau": None,
        "wau": None,
        "mau": None,
        "d1_retention_pct": None,
        "d7_retention_pct": None,
        "attributed_registrations": None,
        "attributed_play_starts": None,
        "attributed_academy_starts": None,
        "direct_organic": None,
        "by_bucket": {},
    }
    if not token:
        return empty
    try:
        res = requests.get(
            f"{api_base}/api/v1/admin/player-metrics",
            headers={"Authorization": f"Bearer {token}", "X-Metrics-Token": token},
            timeout=10,
        )
        if not res.ok:
            return {**empty, "error": f"http_{res.status_code}"}
        payload = res.json()
        sources = payload.get("sources") or []
        buckets: Dict[str, Dict[str, int]] = {}
        total_reg = total_play = total_acad = 0
        for row in sources:
            camp = str(row.get("campaign") or "").lower()
            reg = int(row.get("registrations") or 0)
            play = int(row.get("players") or 0)
            acad = int(row.get("academy_active") or 0)
            total_reg += reg
            total_play += play
            total_acad += acad
            tokens = [t for t in camp.split("_") if t]
            bucket = f"{tokens[1]}_{tokens[2]}" if len(tokens) >= 3 and tokens[0] == "mk" else (tokens[1] if len(tokens) >= 2 else "other")
            b = buckets.setdefault(bucket, {"registrations": 0, "players": 0, "academy_active": 0})
            b["registrations"] += reg
            b["players"] += play
            b["academy_active"] += acad
        ret = payload.get("retention") or {}
        d1 = (ret.get("d1") or {}).get("rate")
        d7 = (ret.get("d7") or {}).get("rate")
        return {
            "available": True,
            "error": None,
            "waep_7d": payload.get("waep_7d"),
            "dau": payload.get("dau"),
            "wau": payload.get("wau"),
            "mau": payload.get("mau"),
            "d1_retention_pct": round(float(d1) * 100, 1) if d1 is not None else None,
            "d7_retention_pct": round(float(d7) * 100, 1) if d7 is not None else None,
            "attributed_registrations": total_reg,
            "attributed_play_starts": total_play,
            "attributed_academy_starts": total_acad,
            "direct_organic": payload.get("direct_organic"),
            "by_bucket": buckets,
        }
    except Exception as exc:
        logger.warning("Error fetching product KPIs: %s", type(exc).__name__)
        return {**empty, "error": type(exc).__name__}


def audit_performance() -> Dict[str, Any]:
    """Compiles a full lead generation and audience reach audit report."""
    now_iso = queue.iso(queue.utcnow())
    x_data = fetch_x_metrics(limit=25)
    tg_data = fetch_telegram_metrics()
    yt_data = fetch_youtube_metrics()
    meta_data = fetch_meta_metrics()
    product_kpis = fetch_product_kpis()

    tweets = x_data.get("recent_tweets", [])
    total_impressions = sum(t.get("public_metrics", {}).get("impression_count", 0) for t in tweets)
    total_likes = sum(t.get("public_metrics", {}).get("like_count", 0) for t in tweets)
    total_replies = sum(t.get("public_metrics", {}).get("reply_count", 0) for t in tweets)
    total_retweets = sum(t.get("public_metrics", {}).get("retweet_count", 0) for t in tweets)
    total_bookmarks = sum(t.get("public_metrics", {}).get("bookmark_count", 0) for t in tweets)

    x_available = bool(x_data.get("available"))
    avg_impressions = round(total_impressions / len(tweets), 1) if tweets else (0 if x_available else None)
    engagement_rate = (
        round(((total_likes + total_replies + total_retweets + total_bookmarks) / max(total_impressions, 1)) * 100, 2)
        if total_impressions > 0 else (0.0 if x_available else None)
    )

    # Correlate with queue entries to identify top-performing categories
    published_entries = [
        e for e in queue.all_entries()
        if e.get("kind") in ("x_post", "x_thread") and e.get("status") == "published"
    ]

    yt_views = int(((yt_data.get("period") or {}).get("views")) or 0) if yt_data.get("available") else 0
    yt_attr = sum(
        v.get("registrations", 0)
        for k, v in (product_kpis.get("by_bucket") or {}).items()
        if k.startswith("yt")
    )
    if yt_views >= 5000 and product_kpis.get("available") and yt_attr == 0:
        bottleneck = (
            f"YouTube Shorts reached {yt_views:,} views in 28d with 0 attributed Mini App registrations; "
            "prioritize @chess_matbot end-card CTAs and pinned channel bio handoffs."
        )
    elif not product_kpis.get("available"):
        bottleneck = (
            "Product KPIs unavailable (set W3_ADMIN_TOKEN in marketing/.env matching backend "
            "METRICS_READ_TOKEN to join WAEP, attributed Play Starts, and Academy Starts with social reach)."
        )
    else:
        bottleneck = (
            f"WAEP (7d)={product_kpis.get('waep_7d')}, Attributed Play={product_kpis.get('attributed_play_starts')}, "
            f"Attributed Academy={product_kpis.get('attributed_academy_starts')}."
        )

    report = {
        "timestamp": now_iso,
        "x_reach": {
            "available": x_available,
            "error": x_data.get("error"),
            "account": x_data.get("account", {}),
            "tracked_tweets_count": len(tweets) if x_available else None,
            "total_impressions": total_impressions if x_available else None,
            "avg_impressions_per_tweet": avg_impressions,
            "total_likes": total_likes if x_available else None,
            "total_replies": total_replies if x_available else None,
            "total_retweets": total_retweets if x_available else None,
            "total_bookmarks": total_bookmarks if x_available else None,
            "engagement_rate_pct": engagement_rate,
        },
        "telegram_reach": tg_data,
        "youtube_reach": yt_data,
        "meta_reach": meta_data,
        "product_kpis": product_kpis,
        "cmo_strategic_assessment": {
            "account_stage": "Measure from the connected account before assigning a growth stage",
            "primary_bottleneck": bottleneck,
            "recommended_growth_vectors": [
                "Route every Telegram CTA with intent-preserving mk_tg_academy_* and mk_tg_play_* deep links.",
                "Split YouTube Shorts end-cards & voiceovers by Play (@chess_matbot) vs Academy (web3chess.online/academy).",
                "Rotate Telegram Slot 2 across Academy Progression, Friend Duels, Free Coach, and Weekly Tournament.",
                "Track Weekly Active Engaged Players (WAEP) alongside attributed Play and Academy starts every Monday.",
            ],
        },
    }

    try:
        STATE_DIR.mkdir(parents=True, exist_ok=True)
        METRICS_FILE.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        _write_daily_kpi_markdown(report)
    except Exception as e:
        logger.warning(f"Could not persist performance report: {e}")

    return report


def _write_daily_kpi_markdown(report: Dict[str, Any]) -> None:
    """Writes a concise daily closed-loop CMO & North Star KPI snapshot to reports/cmo-daily-kpi-YYYY-MM-DD.md."""
    ts = str(report.get("timestamp") or "")
    day_str = ts[:10] if len(ts) >= 10 else datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if day_str.startswith("2099"):
        return
    kpis = report.get("product_kpis") or {}
    yt = report.get("youtube_reach") or {}
    yt_period = yt.get("period") or {}
    yt_chan = yt.get("channel") or {}
    tg = report.get("telegram_reach") or {}
    assess = report.get("cmo_strategic_assessment") or {}

    lines = [
        f"# Web3Chess Closed-Loop KPI Snapshot — {day_str}",
        "",
        f"Updated: `{ts}`",
        "",
        "## 1. North Star & Product Activation (`api.web3chess.online`)",
        "| Metric | Value |",
        "|---|---:|",
        f"| **WAEP (7d North Star)** | `{kpis.get('waep_7d')}` |",
        f"| **DAU / WAU / MAU** | `{kpis.get('dau')}` / `{kpis.get('wau')}` / `{kpis.get('mau')}` |",
        f"| **D1 / D7 Retention** | `{kpis.get('d1_retention_pct')}%` / `{kpis.get('d7_retention_pct')}%` |",
        f"| **Attributed Registrations** | `{kpis.get('attributed_registrations')}` |",
        f"| **Attributed Play Starts** | `{kpis.get('attributed_play_starts')}` |",
        f"| **Attributed Academy Active** | `{kpis.get('attributed_academy_starts')}` |",
        f"| **Direct / Organic `@chess_matbot` Search (7d / Total)** | `{(kpis.get('direct_organic') or {}).get('registrations_7d')}` / `{(kpis.get('direct_organic') or {}).get('registrations_total')}` reg · `{(kpis.get('direct_organic') or {}).get('players_7d')}` / `{(kpis.get('direct_organic') or {}).get('players_total')}` play · `{(kpis.get('direct_organic') or {}).get('academy_active_7d')}` / `{(kpis.get('direct_organic') or {}).get('academy_active_total')}` academy |",
        "",
        "## 2. Top-of-Funnel Channel Reach",
        "| Channel | Reach / Subscribers | 28d Views / Engagement |",
        "|---|---|---|",
        f"| **YouTube (`@web3chessonline`)** | `{yt_chan.get('subscribers')}` subs · `{yt_chan.get('video_count')}` videos | `{yt_period.get('views')}` views · `{yt_period.get('avg_view_duration_seconds')}s` AVD |",
        f"| **Telegram (`{tg.get('channel') or '@chess_hub'}`)** | `{tg.get('members')}` members | Live daily puzzle + Academy cadence |",
        "",
        "## 3. Attributed Funnel by Source Bucket",
        "| Bucket | Registrations | Play Starts | Academy Active |",
        "|---|---:|---:|---:|",
    ]
    for bucket, counts in sorted((kpis.get("by_bucket") or {}).items(), key=lambda kv: -int(kv[1].get("registrations") or 0)):
        lines.append(
            f"| `{bucket}` | `{counts.get('registrations', 0)}` | `{counts.get('players', 0)}` | `{counts.get('academy_active', 0)}` |"
        )
    lines.extend([
        "",
        "## 4. Primary Bottleneck",
        f"- {assess.get('primary_bottleneck')}",
        "",
    ])
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / f"cmo-daily-kpi-{day_str}.md").write_text("\n".join(lines), encoding="utf-8")
