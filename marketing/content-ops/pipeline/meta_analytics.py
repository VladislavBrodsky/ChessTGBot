"""Meta Graph API v25.0 Analytics for Facebook Pages and Instagram Business Accounts.

Uses current (2026) non-deprecated metrics:
- Facebook Page Insights: page_media_view, page_post_engagements, page_views_total,
  page_follows, and post_media_view (avoiding deprecated page_impressions/page_fans).
- Instagram Insights: views, reach, accounts_engaged, total_interactions, saved, shares
  (avoiding deprecated impressions/plays).
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import requests

from . import meta_auth

logger = logging.getLogger("meta_analytics")

FB_PAGE_METRICS = [
    "page_media_view",
    "page_post_engagements",
    "page_views_total",
    "page_follows",
]

IG_ACCOUNT_METRICS = [
    "views",
    "reach",
    "accounts_engaged",
    "total_interactions",
]


def _extract_insight_sum(entry: Dict[str, Any]) -> int:
    """Sums time-series values or reads total_value from a Graph insights metric item."""
    total_val = entry.get("total_value")
    if isinstance(total_val, dict) and "value" in total_val:
        try:
            return int(total_val["value"])
        except (TypeError, ValueError):
            return 0

    values = entry.get("values") or []
    total = 0
    for item in values:
        val = item.get("value")
        if isinstance(val, (int, float)):
            total += int(val)
    return total


def _fetch_insights_with_fallback(
    endpoint: str,
    metrics: List[str],
    base_params: Dict[str, Any],
) -> Dict[str, int]:
    """Queries insights metrics together, falling back to per-metric calls if one fails."""
    auth = meta_auth.auth_params()
    joined = ",".join(metrics)
    resp = requests.get(
        endpoint,
        params={"metric": joined, **base_params, **auth},
        timeout=15,
    )
    if resp.ok:
        out: Dict[str, int] = {}
        for item in resp.json().get("data", []):
            name = item.get("name")
            if name:
                out[name] = _extract_insight_sum(item)
        return out

    out = {}
    for m in metrics:
        r = requests.get(
            endpoint,
            params={"metric": m, **base_params, **auth},
            timeout=15,
        )
        if r.ok:
            for item in r.json().get("data", []):
                name = item.get("name")
                if name:
                    out[name] = _extract_insight_sum(item)
    return out


def fetch_facebook_page_analytics(days: int = 28, post_limit: int = 10) -> Dict[str, Any]:
    """Fetches Facebook Page profile, period insights, and recent post engagement."""
    creds = meta_auth.get_page_credentials()
    page_id = creds.get("page_id")
    token = creds.get("page_access_token")
    if not page_id or not token:
        return {"available": False, "error": "not_configured"}

    auth = meta_auth.auth_params(token)
    end_dt = datetime.now(timezone.utc)
    start_dt = end_dt - timedelta(days=days)

    try:
        prof_resp = requests.get(
            meta_auth.graph_url(page_id),
            params={"fields": "id,name,username,followers_count,fan_count,link", **auth},
            timeout=15,
        )
        if not prof_resp.ok:
            return {"available": False, "error": f"page_http_{prof_resp.status_code}"}
        prof = prof_resp.json()

        insights = _fetch_insights_with_fallback(
            meta_auth.graph_url(f"{page_id}/insights"),
            FB_PAGE_METRICS,
            {
                "period": "day",
                "since": int(start_dt.timestamp()),
                "until": int(end_dt.timestamp()),
            },
        )

        posts_resp = requests.get(
            meta_auth.graph_url(f"{page_id}/posts"),
            params={
                "fields": (
                    "id,message,created_time,permalink_url,"
                    "shares,comments.summary(true),reactions.summary(true)"
                ),
                "limit": post_limit,
                **auth,
            },
            timeout=15,
        )
        recent_posts: List[Dict[str, Any]] = []
        if posts_resp.ok:
            for post in posts_resp.json().get("data", []):
                pid = post.get("id")
                reactions = ((post.get("reactions") or {}).get("summary") or {}).get("total_count", 0)
                comments = ((post.get("comments") or {}).get("summary") or {}).get("total_count", 0)
                shares = (post.get("shares") or {}).get("count", 0)

                post_views: Optional[int] = None
                if pid:
                    p_ins = requests.get(
                        meta_auth.graph_url(f"{pid}/insights"),
                        params={"metric": "post_media_view", **auth},
                        timeout=10,
                    )
                    if p_ins.ok:
                        items = p_ins.json().get("data", [])
                        if items:
                            post_views = _extract_insight_sum(items[0])

                recent_posts.append({
                    "post_id": pid,
                    "created_time": post.get("created_time"),
                    "permalink_url": post.get("permalink_url"),
                    "message_preview": (post.get("message") or "")[:120],
                    "reactions": int(reactions),
                    "comments": int(comments),
                    "shares": int(shares),
                    "media_views": post_views,
                })

        return {
            "available": True,
            "page": {
                "id": prof.get("id"),
                "name": prof.get("name"),
                "username": prof.get("username"),
                "followers": prof.get("followers_count") or prof.get("fan_count") or 0,
                "link": prof.get("link"),
            },
            "period": {
                "days": days,
                "start_date": start_dt.date().isoformat(),
                "end_date": end_dt.date().isoformat(),
                "media_views": insights.get("page_media_view"),
                "post_engagements": insights.get("page_post_engagements"),
                "page_views": insights.get("page_views_total"),
                "page_follows": insights.get("page_follows"),
            },
            "recent_posts": recent_posts,
        }
    except Exception as e:
        logger.warning("Failed to fetch Facebook Page analytics: %s", type(e).__name__)
        return {"available": False, "error": type(e).__name__}


def fetch_instagram_analytics(days: int = 28, media_limit: int = 10) -> Dict[str, Any]:
    """Fetches Instagram Business/Creator profile, period insights, and recent media metrics."""
    creds = meta_auth.get_page_credentials()
    ig_user_id = creds.get("ig_user_id")
    token = creds.get("page_access_token")
    if not ig_user_id or not token:
        return {"available": False, "error": "not_configured"}

    auth = meta_auth.auth_params(token)
    end_dt = datetime.now(timezone.utc)
    start_dt = end_dt - timedelta(days=days)

    try:
        prof_resp = requests.get(
            meta_auth.graph_url(ig_user_id),
            params={"fields": "id,username,name,followers_count,follows_count,media_count", **auth},
            timeout=15,
        )
        if not prof_resp.ok:
            return {"available": False, "error": f"ig_http_{prof_resp.status_code}"}
        prof = prof_resp.json()

        insights = _fetch_insights_with_fallback(
            meta_auth.graph_url(f"{ig_user_id}/insights"),
            IG_ACCOUNT_METRICS,
            {
                "period": "day",
                "metric_type": "total_value",
                "since": int(start_dt.timestamp()),
                "until": int(end_dt.timestamp()),
            },
        )

        media_resp = requests.get(
            meta_auth.graph_url(f"{ig_user_id}/media"),
            params={
                "fields": "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count",
                "limit": media_limit,
                **auth,
            },
            timeout=15,
        )
        recent_media: List[Dict[str, Any]] = []
        if media_resp.ok:
            for item in media_resp.json().get("data", []):
                mid = item.get("id")
                m_metrics: Dict[str, int] = {}
                if mid:
                    m_metrics = _fetch_insights_with_fallback(
                        meta_auth.graph_url(f"{mid}/insights"),
                        ["views", "reach", "saved", "shares", "total_interactions"],
                        {},
                    )

                recent_media.append({
                    "media_id": mid,
                    "media_type": item.get("media_type"),
                    "product_type": item.get("media_product_type"),
                    "permalink": item.get("permalink"),
                    "timestamp": item.get("timestamp"),
                    "caption_preview": (item.get("caption") or "")[:120],
                    "likes": int(item.get("like_count") or 0),
                    "comments": int(item.get("comments_count") or 0),
                    "views": m_metrics.get("views"),
                    "reach": m_metrics.get("reach"),
                    "saved": m_metrics.get("saved"),
                    "shares": m_metrics.get("shares"),
                    "total_interactions": m_metrics.get("total_interactions"),
                })

        return {
            "available": True,
            "account": {
                "id": prof.get("id"),
                "username": prof.get("username"),
                "name": prof.get("name"),
                "followers": prof.get("followers_count") or 0,
                "following": prof.get("follows_count") or 0,
                "media_count": prof.get("media_count") or 0,
            },
            "period": {
                "days": days,
                "start_date": start_dt.date().isoformat(),
                "end_date": end_dt.date().isoformat(),
                "views": insights.get("views"),
                "reach": insights.get("reach"),
                "accounts_engaged": insights.get("accounts_engaged"),
                "total_interactions": insights.get("total_interactions"),
            },
            "recent_media": recent_media,
        }
    except Exception as e:
        logger.warning("Failed to fetch Instagram analytics: %s", type(e).__name__)
        return {"available": False, "error": type(e).__name__}


def get_full_meta_analytics(days: int = 28) -> Dict[str, Any]:
    """Combines Facebook Page and Instagram analytics; short-circuits when unconfigured."""
    if not meta_auth.is_configured():
        return {
            "available": False,
            "error": "not_configured",
            "facebook": {"available": False, "error": "not_configured"},
            "instagram": {"available": False, "error": "not_configured"},
        }

    fb_data = fetch_facebook_page_analytics(days=days)
    ig_data = fetch_instagram_analytics(days=days)
    any_available = bool(fb_data.get("available") or ig_data.get("available"))

    return {
        "available": any_available,
        "error": None if any_available else (fb_data.get("error") or ig_data.get("error")),
        "facebook": fb_data,
        "instagram": ig_data,
    }
