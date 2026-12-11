"""Meta Graph API Community Handling for Facebook Page and Instagram.

Provides:
- Fetching comments across recent Facebook Page posts and Instagram media
- Filtering unanswered comments (skipping brand's own comments and previously handled IDs)
- Deterministic comment classification (spam, question, chess_discussion, positive, general)
- Replying to, hiding/unhiding, and deleting Facebook and Instagram comments
- Automated spam moderation (defaults to dry_run=True)
- Optional Messenger & Instagram DM conversation listing and replies (gracefully
  reporting missing messaging permissions when not granted)
"""
from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import requests

from . import meta_auth

logger = logging.getLogger("meta_community")

STATE_DIR = Path(__file__).resolve().parents[1] / "state"
COMMUNITY_STATE_FILE = STATE_DIR / "meta_community_state.json"

_SPAM_PATTERNS = [
    re.compile(r"\b(airdrop|seed\s*phrase|free\s*(crypto|usdt|btc|ton)|guaranteed\s*profit|dm\s*for\s*promo|whatsapp\s*\+)\b", re.I),
    re.compile(r"https?://\S+\s+https?://\S+", re.I),  # multiple external links in one comment
    re.compile(r"\b(earn\s*\$?\d{3,}\s*(daily|weekly)|telegram\s*signal|forex\s*mentor)\b", re.I),
]

_CHESS_KEYWORDS = re.compile(
    r"\b(chess|opening|gambit|sicilian|french|caro|queen|king|rook|bishop|knight|pawn|"
    r"checkmate|mate|tactic|pin|fork|skewer|zugzwang|blitz|bullet|elo|fide|endgame|blunder|sacrifice)\b",
    re.I,
)

_POSITIVE_KEYWORDS = re.compile(
    r"\b(love|great|nice|awesome|brilliant|clean|amazing|cool|fire|gg|well\s*played|thanks|thank\s*you)\b",
    re.I,
)


def _load_state() -> Dict[str, Any]:
    if COMMUNITY_STATE_FILE.exists():
        try:
            data = json.loads(COMMUNITY_STATE_FILE.read_text())
            if isinstance(data, dict):
                return {
                    "replied_ids": list(data.get("replied_ids") or []),
                    "hidden_ids": list(data.get("hidden_ids") or []),
                    "deleted_ids": list(data.get("deleted_ids") or []),
                    "actions": list(data.get("actions") or []),
                }
        except Exception:
            pass
    return {"replied_ids": [], "hidden_ids": [], "deleted_ids": [], "actions": []}


def _save_state(state: Dict[str, Any]) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    state["actions"] = state.get("actions", [])[-500:]
    state["replied_ids"] = state.get("replied_ids", [])[-1000:]
    state["hidden_ids"] = state.get("hidden_ids", [])[-1000:]
    state["deleted_ids"] = state.get("deleted_ids", [])[-1000:]
    COMMUNITY_STATE_FILE.write_text(json.dumps(state, indent=2) + "\n")


def _record_action(
    action: str,
    platform: str,
    target_id: str,
    detail: Optional[str] = None,
) -> None:
    state = _load_state()
    if action == "reply" and target_id not in state["replied_ids"]:
        state["replied_ids"].append(target_id)
    elif action == "hide" and target_id not in state["hidden_ids"]:
        state["hidden_ids"].append(target_id)
    elif action == "unhide" and target_id in state["hidden_ids"]:
        state["hidden_ids"].remove(target_id)
    elif action == "delete" and target_id not in state["deleted_ids"]:
        state["deleted_ids"].append(target_id)

    state["actions"].append({
        "at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "action": action,
        "platform": platform,
        "target_id": target_id,
        "detail": (detail or "")[:160],
    })
    _save_state(state)


def _check_graph_response(resp: requests.Response, action: str) -> Dict[str, Any]:
    if not resp.ok:
        err_msg = f"{action} failed: status={resp.status_code}"
        try:
            err = resp.json().get("error") or {}
            if err:
                err_msg += (
                    f" code={err.get('code')} subcode={err.get('error_subcode')}"
                    f" message={err.get('message')}"
                )
        except Exception:
            pass
        logger.error(err_msg)
        raise RuntimeError(err_msg)
    return resp.json()


def classify_comment(text: str) -> Dict[str, Any]:
    """Classifies an incoming comment to prioritize replies and spam moderation."""
    clean = (text or "").strip()
    reasons: List[str] = []

    for pat in _SPAM_PATTERNS:
        if pat.search(clean):
            reasons.append("matched_spam_pattern")
            break

    if reasons:
        return {
            "category": "spam",
            "is_spam": True,
            "reasons": reasons,
            "suggested_action": "hide",
        }

    is_question = "?" in clean or bool(
        re.match(r"^(how|what|why|when|where|which|can|does|is|are|do)\b", clean, re.I)
    )
    if is_question:
        return {
            "category": "question",
            "is_spam": False,
            "reasons": ["question_intent"],
            "suggested_action": "reply",
        }

    if _CHESS_KEYWORDS.search(clean):
        return {
            "category": "chess_discussion",
            "is_spam": False,
            "reasons": ["chess_keywords"],
            "suggested_action": "reply",
        }

    if _POSITIVE_KEYWORDS.search(clean):
        return {
            "category": "positive",
            "is_spam": False,
            "reasons": ["positive_sentiment"],
            "suggested_action": "reply",
        }

    return {
        "category": "general",
        "is_spam": False,
        "reasons": [],
        "suggested_action": "review",
    }


# ---------------------------------------------------------------------------
# Facebook Page Comments
# ---------------------------------------------------------------------------

def fetch_facebook_comments(
    post_limit: int = 10,
    comment_limit: int = 25,
    include_replied: bool = False,
) -> Dict[str, Any]:
    """Fetches comments from recent Facebook Page posts."""
    creds = meta_auth.get_page_credentials()
    page_id = creds.get("page_id")
    token = creds.get("page_access_token")
    if not page_id or not token:
        return {"available": False, "error": "not_configured", "comments": []}

    auth = meta_auth.auth_params(token)
    state = _load_state()
    handled_replied = set(state.get("replied_ids") or [])

    try:
        posts_resp = requests.get(
            meta_auth.graph_url(f"{page_id}/posts"),
            params={"fields": "id,message,permalink_url,created_time", "limit": post_limit, **auth},
            timeout=15,
        )
        if not posts_resp.ok:
            return {"available": False, "error": f"fb_posts_http_{posts_resp.status_code}", "comments": []}

        items: List[Dict[str, Any]] = []
        for post in posts_resp.json().get("data", []):
            pid = post.get("id")
            if not pid:
                continue
            c_resp = requests.get(
                meta_auth.graph_url(f"{pid}/comments"),
                params={
                    "fields": "id,message,from,created_time,is_hidden,comment_count,comments{id,from}",
                    "limit": comment_limit,
                    **auth,
                },
                timeout=15,
            )
            if not c_resp.ok:
                continue

            for c in c_resp.json().get("data", []):
                cid = str(c.get("id") or "")
                author_id = str((c.get("from") or {}).get("id") or "")
                if author_id == str(page_id):
                    continue

                replies = (c.get("comments") or {}).get("data", [])
                has_brand_reply = any(
                    str((r.get("from") or {}).get("id") or "") == str(page_id)
                    for r in replies
                )
                already_replied = has_brand_reply or (cid in handled_replied)
                if already_replied and not include_replied:
                    continue

                text = c.get("message") or ""
                classification = classify_comment(text)
                items.append({
                    "platform": "facebook",
                    "comment_id": cid,
                    "post_id": pid,
                    "post_permalink": post.get("permalink_url"),
                    "author": (c.get("from") or {}).get("name"),
                    "author_id": author_id or None,
                    "text": text,
                    "created_time": c.get("created_time"),
                    "is_hidden": bool(c.get("is_hidden")),
                    "already_replied": already_replied,
                    "classification": classification,
                })

        return {"available": True, "count": len(items), "comments": items}
    except Exception as e:
        logger.warning("Failed to fetch Facebook comments: %s", type(e).__name__)
        return {"available": False, "error": type(e).__name__, "comments": []}


def reply_facebook_comment(
    comment_id: str,
    message: str,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Replies directly to a Facebook Page comment or post."""
    clean = (message or "").strip()
    if not clean:
        raise ValueError("Reply message cannot be empty.")
    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "action": "reply",
            "target_id": comment_id,
            "message": clean,
        }

    resp = requests.post(
        meta_auth.graph_url(f"{comment_id}/comments"),
        data={"message": clean, **meta_auth.auth_params()},
        timeout=15,
    )
    data = _check_graph_response(resp, "Facebook comment reply")
    _record_action("reply", "facebook", comment_id, detail=clean)
    return {
        "platform": "facebook",
        "action": "reply",
        "target_id": comment_id,
        "reply_id": data.get("id"),
        "status": "replied",
    }


def hide_facebook_comment(
    comment_id: str,
    hidden: bool = True,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Hides or unhides a Facebook Page comment."""
    action = "hide" if hidden else "unhide"
    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "action": action,
            "target_id": comment_id,
        }

    resp = requests.post(
        meta_auth.graph_url(comment_id),
        data={"is_hidden": "true" if hidden else "false", **meta_auth.auth_params()},
        timeout=15,
    )
    data = _check_graph_response(resp, f"Facebook comment {action}")
    _record_action(action, "facebook", comment_id)
    return {
        "platform": "facebook",
        "action": action,
        "target_id": comment_id,
        "success": bool(data.get("success", True)),
    }


def delete_facebook_comment(comment_id: str, dry_run: bool = False) -> Dict[str, Any]:
    """Deletes a Facebook Page comment."""
    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "action": "delete",
            "target_id": comment_id,
        }

    resp = requests.delete(
        meta_auth.graph_url(comment_id),
        params=meta_auth.auth_params(),
        timeout=15,
    )
    data = _check_graph_response(resp, "Facebook comment delete")
    _record_action("delete", "facebook", comment_id)
    return {
        "platform": "facebook",
        "action": "delete",
        "target_id": comment_id,
        "success": bool(data.get("success", True)),
    }


# ---------------------------------------------------------------------------
# Instagram Comments
# ---------------------------------------------------------------------------

def fetch_instagram_comments(
    media_limit: int = 10,
    comment_limit: int = 25,
    include_replied: bool = False,
) -> Dict[str, Any]:
    """Fetches comments across recent Instagram media posts/Reels."""
    creds = meta_auth.get_page_credentials()
    ig_user_id = creds.get("ig_user_id")
    token = creds.get("page_access_token")
    ig_username = (creds.get("ig_username") or "").lstrip("@").lower()
    if not ig_user_id or not token:
        return {"available": False, "error": "not_configured", "comments": []}

    auth = meta_auth.auth_params(token)
    state = _load_state()
    handled_replied = set(state.get("replied_ids") or [])

    try:
        media_resp = requests.get(
            meta_auth.graph_url(f"{ig_user_id}/media"),
            params={"fields": "id,caption,permalink,timestamp,media_type", "limit": media_limit, **auth},
            timeout=15,
        )
        if not media_resp.ok:
            return {"available": False, "error": f"ig_media_http_{media_resp.status_code}", "comments": []}

        items: List[Dict[str, Any]] = []
        for media in media_resp.json().get("data", []):
            mid = media.get("id")
            if not mid:
                continue
            c_resp = requests.get(
                meta_auth.graph_url(f"{mid}/comments"),
                params={
                    "fields": "id,text,username,timestamp,hidden,replies{id,username,text,timestamp}",
                    "limit": comment_limit,
                    **auth,
                },
                timeout=15,
            )
            if not c_resp.ok:
                continue

            for c in c_resp.json().get("data", []):
                cid = str(c.get("id") or "")
                author = str(c.get("username") or "")
                if ig_username and author.lstrip("@").lower() == ig_username:
                    continue

                replies = (c.get("replies") or {}).get("data", [])
                has_brand_reply = bool(
                    ig_username
                    and any(str(r.get("username") or "").lstrip("@").lower() == ig_username for r in replies)
                )
                already_replied = has_brand_reply or (cid in handled_replied)
                if already_replied and not include_replied:
                    continue

                text = c.get("text") or ""
                classification = classify_comment(text)
                items.append({
                    "platform": "instagram",
                    "comment_id": cid,
                    "media_id": mid,
                    "media_permalink": media.get("permalink"),
                    "author": author,
                    "text": text,
                    "created_time": c.get("timestamp"),
                    "is_hidden": bool(c.get("hidden")),
                    "already_replied": already_replied,
                    "classification": classification,
                })

        return {"available": True, "count": len(items), "comments": items}
    except Exception as e:
        logger.warning("Failed to fetch Instagram comments: %s", type(e).__name__)
        return {"available": False, "error": type(e).__name__, "comments": []}


def reply_instagram_comment(
    comment_id: str,
    message: str,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Replies to an Instagram comment via POST /{ig-comment-id}/replies."""
    clean = (message or "").strip()
    if not clean:
        raise ValueError("Reply message cannot be empty.")
    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "action": "reply",
            "target_id": comment_id,
            "message": clean,
        }

    resp = requests.post(
        meta_auth.graph_url(f"{comment_id}/replies"),
        data={"message": clean, **meta_auth.auth_params()},
        timeout=15,
    )
    data = _check_graph_response(resp, "Instagram comment reply")
    _record_action("reply", "instagram", comment_id, detail=clean)
    return {
        "platform": "instagram",
        "action": "reply",
        "target_id": comment_id,
        "reply_id": data.get("id"),
        "status": "replied",
    }


def hide_instagram_comment(
    comment_id: str,
    hidden: bool = True,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Hides or unhides an Instagram comment via POST /{ig-comment-id}?hide=true|false."""
    action = "hide" if hidden else "unhide"
    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "action": action,
            "target_id": comment_id,
        }

    resp = requests.post(
        meta_auth.graph_url(comment_id),
        data={"hide": "true" if hidden else "false", **meta_auth.auth_params()},
        timeout=15,
    )
    data = _check_graph_response(resp, f"Instagram comment {action}")
    _record_action(action, "instagram", comment_id)
    return {
        "platform": "instagram",
        "action": action,
        "target_id": comment_id,
        "success": bool(data.get("success", True)),
    }


def delete_instagram_comment(comment_id: str, dry_run: bool = False) -> Dict[str, Any]:
    """Deletes an Instagram comment via DELETE /{ig-comment-id}."""
    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "action": "delete",
            "target_id": comment_id,
        }

    resp = requests.delete(
        meta_auth.graph_url(comment_id),
        params=meta_auth.auth_params(),
        timeout=15,
    )
    data = _check_graph_response(resp, "Instagram comment delete")
    _record_action("delete", "instagram", comment_id)
    return {
        "platform": "instagram",
        "action": "delete",
        "target_id": comment_id,
        "success": bool(data.get("success", True)),
    }


# ---------------------------------------------------------------------------
# Unified Community Inbox, Spam Moderation & Messaging
# ---------------------------------------------------------------------------

def fetch_unanswered_inbox(
    platform: str = "both",
    limit: int = 10,
    include_replied: bool = False,
) -> Dict[str, Any]:
    """Aggregates unanswered comments across Facebook Page and Instagram."""
    target = platform.strip().lower()
    fb = (
        fetch_facebook_comments(post_limit=limit, include_replied=include_replied)
        if target in {"facebook", "both"}
        else {"available": False, "skipped": True, "comments": []}
    )
    ig = (
        fetch_instagram_comments(media_limit=limit, include_replied=include_replied)
        if target in {"instagram", "both"}
        else {"available": False, "skipped": True, "comments": []}
    )

    combined = list(fb.get("comments") or []) + list(ig.get("comments") or [])
    combined.sort(key=lambda c: c.get("created_time") or "", reverse=True)
    return {
        "platform": target,
        "total_comments": len(combined),
        "facebook": {k: v for k, v in fb.items() if k != "comments"},
        "instagram": {k: v for k, v in ig.items() if k != "comments"},
        "comments": combined,
    }


def auto_moderate_spam(platform: str = "both", dry_run: bool = True) -> Dict[str, Any]:
    """Scans recent comments and hides obvious spam (defaults to dry_run=True)."""
    inbox = fetch_unanswered_inbox(platform=platform, include_replied=True)
    candidates = [
        c for c in inbox["comments"]
        if (c.get("classification") or {}).get("is_spam") and not c.get("is_hidden")
    ]

    actions: List[Dict[str, Any]] = []
    for item in candidates:
        cid = item["comment_id"]
        plat = item["platform"]
        if plat == "facebook":
            res = hide_facebook_comment(cid, hidden=True, dry_run=dry_run)
        else:
            res = hide_instagram_comment(cid, hidden=True, dry_run=dry_run)
        actions.append({**res, "text_preview": (item.get("text") or "")[:100]})

    return {
        "dry_run": dry_run,
        "platform": platform,
        "scanned": inbox["total_comments"],
        "spam_detected": len(candidates),
        "actions": actions,
    }


def fetch_conversations(
    platform: str = "messenger",
    limit: int = 10,
) -> Dict[str, Any]:
    """Lists Messenger or Instagram DM conversations on the Page (requires messaging scopes)."""
    creds = meta_auth.get_page_credentials()
    page_id = creds.get("page_id")
    token = creds.get("page_access_token")
    if not page_id or not token:
        return {"available": False, "error": "not_configured", "conversations": []}

    plat = platform.strip().lower()
    if plat not in {"messenger", "instagram"}:
        raise ValueError("Conversation platform must be 'messenger' or 'instagram'.")

    params = {
        "platform": plat,
        "fields": "id,updated_time,participants,messages.limit(3){id,message,from,created_time}",
        "limit": limit,
        **meta_auth.auth_params(token),
    }
    try:
        resp = requests.get(meta_auth.graph_url(f"{page_id}/conversations"), params=params, timeout=15)
        if not resp.ok:
            err = {}
            try:
                err = resp.json().get("error") or {}
            except Exception:
                pass
            code = err.get("code")
            if resp.status_code in (400, 403) and code in (10, 200, 230):
                return {
                    "available": False,
                    "error": "missing_messaging_permission",
                    "message": err.get("message"),
                    "conversations": [],
                }
            return {
                "available": False,
                "error": f"http_{resp.status_code}",
                "message": err.get("message"),
                "conversations": [],
            }

        convs = resp.json().get("data", [])
        return {
            "available": True,
            "platform": plat,
            "count": len(convs),
            "conversations": convs,
        }
    except Exception as e:
        logger.warning("Failed to fetch %s conversations: %s", plat, type(e).__name__)
        return {"available": False, "error": type(e).__name__, "conversations": []}


def send_direct_message(
    recipient_id: str,
    message: str,
    platform: str = "messenger",
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Sends a Messenger or Instagram DM reply via POST /{page-id}/messages."""
    clean = (message or "").strip()
    if not clean:
        raise ValueError("DM message cannot be empty.")
    plat = platform.strip().lower()
    if plat not in {"messenger", "instagram"}:
        raise ValueError("DM platform must be 'messenger' or 'instagram'.")

    if dry_run:
        return {
            "dry_run": True,
            "platform": plat,
            "recipient_id": recipient_id,
            "message": clean,
        }

    creds = meta_auth.get_page_credentials()
    page_id = creds.get("page_id")
    token = creds.get("page_access_token")
    if not page_id or not token:
        raise ValueError("Facebook Page credentials not configured.")

    body = {
        "recipient": {"id": recipient_id},
        "messaging_type": "RESPONSE",
        "message": {"text": clean},
    }
    resp = requests.post(
        meta_auth.graph_url(f"{page_id}/messages"),
        params=meta_auth.auth_params(token),
        json=body,
        timeout=15,
    )
    data = _check_graph_response(resp, f"Send {plat} DM")
    _record_action("send_dm", plat, recipient_id, detail=clean)
    return {
        "platform": plat,
        "recipient_id": data.get("recipient_id", recipient_id),
        "message_id": data.get("message_id"),
        "status": "sent",
    }
