"""YouTube Analytics API v2 Integration.

Fetches audience reach, watch time, retention, subscriber velocity, and per-video metrics
for both YouTube Shorts and long-form videos to power CMO performance reports.
"""
from __future__ import annotations

import logging
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import requests

from . import youtube_auth, youtube_publisher

logger = logging.getLogger("youtube_analytics")

ANALYTICS_REPORTS_ENDPOINT = "https://youtubeanalytics.googleapis.com/v2/reports"


def fetch_channel_overview(days: int = 28) -> Dict[str, Any]:
    """Queries YouTube Analytics API for channel-level metrics over the specified days."""
    if not youtube_auth.is_configured():
        return {"available": False, "error": "not_configured"}

    end_d = (datetime.now(timezone.utc) - timedelta(days=1)).date()  # Yesterday (data processed)
    start_d = end_d - timedelta(days=days)

    params = {
        "ids": "channel==MINE",
        "startDate": start_d.isoformat(),
        "endDate": end_d.isoformat(),
        "metrics": "views,estimatedMinutesWatched,averageViewDuration,likes,comments,shares,subscribersGained,subscribersLost",
    }

    try:
        headers = youtube_auth.get_auth_headers()
        resp = requests.get(ANALYTICS_REPORTS_ENDPOINT, headers=headers, params=params, timeout=15)
        if not resp.ok:
            logger.warning("YouTube Analytics API error: status=%s body=%s", resp.status_code, resp.text)
            return {"available": False, "error": f"http_{resp.status_code}"}

        data = resp.json()
        headers_info = [col["name"] for col in data.get("columnHeaders", [])]
        rows = data.get("rows", [])

        if not rows:
            return {
                "available": True,
                "start_date": start_d.isoformat(),
                "end_date": end_d.isoformat(),
                "views": 0,
                "estimated_minutes_watched": 0,
                "avg_view_duration_seconds": 0,
                "likes": 0,
                "comments": 0,
                "shares": 0,
                "subscribers_gained": 0,
                "subscribers_lost": 0,
                "net_subscribers": 0,
            }

        first_row = rows[0]
        row_dict = dict(zip(headers_info, first_row))

        gained = int(row_dict.get("subscribersGained", 0))
        lost = int(row_dict.get("subscribersLost", 0))

        return {
            "available": True,
            "start_date": start_d.isoformat(),
            "end_date": end_d.isoformat(),
            "views": int(row_dict.get("views", 0)),
            "estimated_minutes_watched": round(float(row_dict.get("estimatedMinutesWatched", 0)), 1),
            "avg_view_duration_seconds": round(float(row_dict.get("averageViewDuration", 0)), 1),
            "likes": int(row_dict.get("likes", 0)),
            "comments": int(row_dict.get("comments", 0)),
            "shares": int(row_dict.get("shares", 0)),
            "subscribers_gained": gained,
            "subscribers_lost": lost,
            "net_subscribers": gained - lost,
        }
    except Exception as e:
        logger.warning("Failed to fetch channel analytics: %s", type(e).__name__)
        return {"available": False, "error": type(e).__name__}


def fetch_top_videos(limit: int = 10, days: int = 28) -> List[Dict[str, Any]]:
    """Fetches top-performing videos (both Shorts and long-form) with their view and watch metrics."""
    if not youtube_auth.is_configured():
        return []

    end_d = (datetime.now(timezone.utc) - timedelta(days=1)).date()
    start_d = end_d - timedelta(days=days)

    params = {
        "ids": "channel==MINE",
        "startDate": start_d.isoformat(),
        "endDate": end_d.isoformat(),
        "metrics": "views,estimatedMinutesWatched,averageViewDuration,likes,comments,shares",
        "dimensions": "video",
        "sort": "-views",
        "maxResults": limit,
    }

    try:
        headers = youtube_auth.get_auth_headers()
        resp = requests.get(ANALYTICS_REPORTS_ENDPOINT, headers=headers, params=params, timeout=15)
        if not resp.ok:
            return []

        data = resp.json()
        headers_info = [col["name"] for col in data.get("columnHeaders", [])]
        rows = data.get("rows", [])

        out = []
        for r in rows:
            row_dict = dict(zip(headers_info, r))
            vid = row_dict.get("video")
            out.append({
                "video_id": vid,
                "url": f"https://www.youtube.com/watch?v={vid}",
                "shorts_url": f"https://www.youtube.com/shorts/{vid}",
                "views": int(row_dict.get("views", 0)),
                "estimated_minutes_watched": round(float(row_dict.get("estimatedMinutesWatched", 0)), 1),
                "avg_view_duration_seconds": round(float(row_dict.get("averageViewDuration", 0)), 1),
                "likes": int(row_dict.get("likes", 0)),
                "comments": int(row_dict.get("comments", 0)),
                "shares": int(row_dict.get("shares", 0)),
            })
        return out
    except Exception as e:
        logger.warning("Failed to fetch top videos analytics: %s", type(e).__name__)
        return []


def fetch_content_type_breakdown(days: int = 28) -> Dict[str, Dict[str, Any]]:
    """Splits YouTube Analytics performance by creatorContentType (Shorts vs Long-form VOD vs Live)."""
    if not youtube_auth.is_configured():
        return {}

    end_d = (datetime.now(timezone.utc) - timedelta(days=1)).date()
    start_d = end_d - timedelta(days=days)

    params = {
        "ids": "channel==MINE",
        "startDate": start_d.isoformat(),
        "endDate": end_d.isoformat(),
        "metrics": "views,estimatedMinutesWatched,averageViewDuration,likes,comments,shares",
        "dimensions": "creatorContentType",
    }

    label_map = {
        "SHORTS": "shorts",
        "VIDEO_ON_DEMAND": "long_videos",
        "LIVE_STREAM": "live",
    }

    try:
        headers = youtube_auth.get_auth_headers()
        resp = requests.get(ANALYTICS_REPORTS_ENDPOINT, headers=headers, params=params, timeout=15)
        if not resp.ok:
            return {}

        data = resp.json()
        headers_info = [col["name"] for col in data.get("columnHeaders", [])]
        breakdown: Dict[str, Dict[str, Any]] = {}
        for r in data.get("rows", []):
            row_dict = dict(zip(headers_info, r))
            raw_type = str(row_dict.get("creatorContentType", "")).upper()
            key = label_map.get(raw_type, raw_type.lower() or "other")
            breakdown[key] = {
                "views": int(row_dict.get("views", 0)),
                "estimated_minutes_watched": round(float(row_dict.get("estimatedMinutesWatched", 0)), 1),
                "avg_view_duration_seconds": round(float(row_dict.get("averageViewDuration", 0)), 1),
                "likes": int(row_dict.get("likes", 0)),
                "comments": int(row_dict.get("comments", 0)),
                "shares": int(row_dict.get("shares", 0)),
            }
        return breakdown
    except Exception as e:
        logger.warning("Failed to fetch content type breakdown: %s", type(e).__name__)
        return {}


def get_full_youtube_analytics(days: int = 28) -> Dict[str, Any]:
    """Combines channel profile data, time-window overview, Shorts vs Long breakdown, and top videos."""
    if not youtube_auth.is_configured():
        return {
            "available": False,
            "error": "not_configured",
            "channel": {},
            "period": {},
            "by_content_type": {},
            "top_videos": [],
        }

    try:
        channel_data = youtube_publisher.get_authenticated_channel()
    except Exception as e:
        channel_data = {"configured": False, "error": type(e).__name__}

    overview = fetch_channel_overview(days=days)
    top_videos = fetch_top_videos(limit=10, days=days)
    by_content_type = fetch_content_type_breakdown(days=days)

    available = overview.get("available", False) and channel_data.get("configured", False)

    return {
        "available": available,
        "error": overview.get("error") or channel_data.get("error"),
        "channel": channel_data,
        "period": overview if overview.get("available") else {},
        "by_content_type": by_content_type,
        "top_videos": top_videos,
    }
