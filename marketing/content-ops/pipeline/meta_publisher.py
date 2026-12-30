"""Live Meta Graph API Publisher for Facebook Pages and Instagram Business/Creator Accounts.

Supports:
- Facebook Page: text/link posts, single photos (URL or local file), multi-photo carousels,
  videos (URL or local file), and native scheduled publishing (10 min to 30 days ahead).
- Instagram Business/Creator: two-step container creation + status polling + publishing for
  feed images (HTTPS URL), carousels (2-10 items), Reels (public URL or local resumable upload),
  and Stories.
- Unified cross-posting helper across Facebook, Instagram, or both.
"""
from __future__ import annotations

import json
import logging
import mimetypes
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Union
import requests

from . import meta_auth

logger = logging.getLogger("meta_publisher")

ROOT = Path(__file__).resolve().parents[3]
FB_CAPTION_LIMIT = 63206
IG_CAPTION_LIMIT = 2200
MIN_SCHEDULE_SECONDS = 10 * 60
MAX_SCHEDULE_SECONDS = 30 * 24 * 60 * 60


def _is_http_url(value: str) -> bool:
    lower = value.strip().lower()
    return lower.startswith("https://") or lower.startswith("http://")


def _resolve_local_file(file_path: Union[str, Path]) -> Path:
    path = Path(file_path)
    if not path.is_absolute():
        path = ROOT / path
    if not path.exists():
        raise FileNotFoundError(f"Media file not found: {path}")
    return path


def _truncate_caption(text: str, limit: int) -> str:
    clean = (text or "").strip()
    if len(clean) <= limit:
        return clean
    return clean[: max(0, limit - 3)].rstrip() + "..."


def _validate_schedule_time(publish_at: Union[str, int, float]) -> int:
    """Parses ISO 8601 UTC or Unix timestamp and validates FB's 10-min to 30-day window."""
    if isinstance(publish_at, (int, float)):
        ts = int(publish_at)
    else:
        raw = str(publish_at).strip()
        if raw.isdigit():
            ts = int(raw)
        else:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            ts = int(dt.timestamp())

    now_ts = int(time.time())
    delta = ts - now_ts
    if delta < MIN_SCHEDULE_SECONDS:
        raise ValueError(
            "Facebook scheduled_publish_time must be at least 10 minutes in the future."
        )
    if delta > MAX_SCHEDULE_SECONDS:
        raise ValueError(
            "Facebook scheduled_publish_time cannot be more than 30 days in the future."
        )
    return ts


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


def _require_fb_credentials() -> tuple[str, str]:
    creds = meta_auth.get_page_credentials()
    page_id = creds.get("page_id")
    token = creds.get("page_access_token")
    if not page_id or not token:
        raise ValueError(
            "Facebook Page credentials not configured (META_PAGE_ID and META_PAGE_ACCESS_TOKEN required)."
        )
    return page_id, token


def _require_ig_credentials() -> tuple[str, str]:
    creds = meta_auth.get_page_credentials()
    ig_id = creds.get("ig_user_id")
    token = creds.get("page_access_token")
    if not ig_id or not token:
        raise ValueError(
            "Instagram Business credentials not configured (META_IG_USER_ID and META_PAGE_ACCESS_TOKEN required)."
        )
    return ig_id, token


def _fb_schedule_fields(publish_at: Optional[Union[str, int]]) -> Dict[str, Any]:
    if not publish_at:
        return {}
    ts = _validate_schedule_time(publish_at)
    return {
        "published": "false",
        "scheduled_publish_time": ts,
    }


# ---------------------------------------------------------------------------
# Facebook Page Publishing
# ---------------------------------------------------------------------------

def publish_facebook_text(
    message: str,
    link: Optional[str] = None,
    publish_at: Optional[Union[str, int]] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes or schedules a text/link post on the configured Facebook Page."""
    clean_message = _truncate_caption(message, FB_CAPTION_LIMIT)
    if not clean_message and not link:
        raise ValueError("Facebook text post requires non-empty message or link.")

    payload: Dict[str, Any] = {}
    if clean_message:
        payload["message"] = clean_message
    if link:
        payload["link"] = link.strip()
    payload.update(_fb_schedule_fields(publish_at))

    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "kind": "text",
            "payload": payload,
            "status": "validated",
        }

    page_id, token = _require_fb_credentials()
    payload.update(meta_auth.auth_params(token))

    resp = requests.post(meta_auth.graph_url(f"{page_id}/feed"), data=payload, timeout=20)
    data = _check_graph_response(resp, "Facebook feed post")
    post_id = data.get("id")
    return {
        "platform": "facebook",
        "kind": "text",
        "post_id": post_id,
        "url": f"https://www.facebook.com/{post_id}" if post_id else None,
        "status": "scheduled" if publish_at else "published",
    }


def publish_facebook_photo(
    image: str,
    caption: str = "",
    publish_at: Optional[Union[str, int]] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes or schedules a single photo (public URL or local file) to the Facebook Page."""
    clean_caption = _truncate_caption(caption, FB_CAPTION_LIMIT)
    is_url = _is_http_url(image)
    local_path = None if is_url else _resolve_local_file(image)

    payload: Dict[str, Any] = {}
    if clean_caption:
        payload["caption"] = clean_caption
    if is_url:
        payload["url"] = image.strip()
    payload.update(_fb_schedule_fields(publish_at))

    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "kind": "photo",
            "source": image if is_url else str(local_path),
            "is_url": is_url,
            "payload": payload,
            "status": "validated",
        }

    page_id, token = _require_fb_credentials()
    payload.update(meta_auth.auth_params(token))
    endpoint = meta_auth.graph_url(f"{page_id}/photos")

    if is_url:
        resp = requests.post(endpoint, data=payload, timeout=30)
    else:
        mime_type, _ = mimetypes.guess_type(str(local_path))
        with open(local_path, "rb") as fh:
            files = {"source": (local_path.name, fh, mime_type or "image/png")}
            resp = requests.post(endpoint, data=payload, files=files, timeout=45)

    data = _check_graph_response(resp, "Facebook photo post")
    post_id = data.get("post_id") or data.get("id")
    return {
        "platform": "facebook",
        "kind": "photo",
        "photo_id": data.get("id"),
        "post_id": post_id,
        "url": f"https://www.facebook.com/{post_id}" if post_id else None,
        "status": "scheduled" if publish_at else "published",
    }


def publish_facebook_carousel(
    images: Sequence[str],
    message: str = "",
    publish_at: Optional[Union[str, int]] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes a multi-photo post on Facebook Page (uploads unpublished photos, then attaches)."""
    if len(images) < 2:
        raise ValueError("Facebook multi-photo post requires at least 2 images.")

    clean_message = _truncate_caption(message, FB_CAPTION_LIMIT)
    resolved: List[tuple[bool, str]] = []
    for img in images:
        if _is_http_url(img):
            resolved.append((True, img.strip()))
        else:
            resolved.append((False, str(_resolve_local_file(img))))

    sched = _fb_schedule_fields(publish_at)

    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "kind": "carousel",
            "images": [item[1] for item in resolved],
            "message": clean_message,
            "scheduled": bool(publish_at),
            "status": "validated",
        }

    page_id, token = _require_fb_credentials()
    auth = meta_auth.auth_params(token)
    photo_endpoint = meta_auth.graph_url(f"{page_id}/photos")

    media_ids: List[str] = []
    for is_url, src in resolved:
        photo_payload: Dict[str, Any] = {"published": "false", **auth}
        if is_url:
            photo_payload["url"] = src
            resp = requests.post(photo_endpoint, data=photo_payload, timeout=30)
        else:
            p = Path(src)
            mime_type, _ = mimetypes.guess_type(src)
            with open(p, "rb") as fh:
                resp = requests.post(
                    photo_endpoint,
                    data=photo_payload,
                    files={"source": (p.name, fh, mime_type or "image/png")},
                    timeout=45,
                )
        res = _check_graph_response(resp, "Facebook unpublished photo upload")
        media_ids.append(str(res["id"]))

    feed_payload: Dict[str, Any] = {**auth, **sched}
    if clean_message:
        feed_payload["message"] = clean_message
    for idx, mid in enumerate(media_ids):
        feed_payload[f"attached_media[{idx}]"] = json.dumps({"media_fbid": mid})

    resp = requests.post(meta_auth.graph_url(f"{page_id}/feed"), data=feed_payload, timeout=30)
    data = _check_graph_response(resp, "Facebook multi-photo feed post")
    post_id = data.get("id")
    return {
        "platform": "facebook",
        "kind": "carousel",
        "media_ids": media_ids,
        "post_id": post_id,
        "url": f"https://www.facebook.com/{post_id}" if post_id else None,
        "status": "scheduled" if publish_at else "published",
    }


def publish_facebook_video(
    video: str,
    description: str = "",
    title: Optional[str] = None,
    publish_at: Optional[Union[str, int]] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes or schedules a video (URL or local .mp4/.mov) to the Facebook Page."""
    clean_desc = _truncate_caption(description, FB_CAPTION_LIMIT)
    is_url = _is_http_url(video)
    local_path = None if is_url else _resolve_local_file(video)

    payload: Dict[str, Any] = {}
    if clean_desc:
        payload["description"] = clean_desc
    if title:
        payload["title"] = title.strip()[:255]
    if is_url:
        payload["file_url"] = video.strip()
    payload.update(_fb_schedule_fields(publish_at))

    if dry_run:
        return {
            "dry_run": True,
            "platform": "facebook",
            "kind": "video",
            "source": video if is_url else str(local_path),
            "is_url": is_url,
            "payload": payload,
            "status": "validated",
        }

    page_id, token = _require_fb_credentials()
    payload.update(meta_auth.auth_params(token))
    endpoint = meta_auth.graph_url(f"{page_id}/videos")

    resp = None
    for attempt in range(3):
        try:
            if is_url:
                resp = requests.post(endpoint, data=payload, timeout=(30, 120))
            else:
                mime_type, _ = mimetypes.guess_type(str(local_path))
                with open(local_path, "rb") as fh:
                    files = {"source": (local_path.name, fh, mime_type or "video/mp4")}
                    resp = requests.post(endpoint, data=payload, files=files, timeout=300)
            if resp.status_code >= 500 and attempt < 2:
                time.sleep(2 * (attempt + 1))
                continue
            break
        except requests.RequestException:
            if attempt >= 2:
                raise
            time.sleep(3 * (attempt + 1))
    assert resp is not None

    data = _check_graph_response(resp, "Facebook video post")
    vid_id = data.get("id")
    return {
        "platform": "facebook",
        "kind": "video",
        "video_id": vid_id,
        "url": f"https://www.facebook.com/{vid_id}" if vid_id else None,
        "status": "scheduled" if publish_at else "published",
    }


def build_meta_reel_caption(entry: Dict[str, Any], platform: str = "facebook") -> str:
    """Adapts a YouTube Short description into a high-converting Facebook Reel (clickable URL) or IG Reel caption."""
    raw = (entry.get("description") or entry.get("title") or entry.get("hook") or "").strip()
    cat = str(entry.get("category") or "").lower()
    title_low = f"{entry.get('title') or ''} {entry.get('hook') or ''} {entry.get('idea_id') or ''}".lower()
    is_academy = (
        cat in {"academy", "tactics", "openings", "endgame", "history"}
        and not ("guess" in title_low and "elo" in title_low)
        and "scramble" not in title_low
    )

    adapted = re.sub(r"#Shorts\b", "#Reels", raw, flags=re.IGNORECASE)
    if platform == "facebook":
        cta_url = (
            "https://web3chess.online/academy?utm_source=facebook"
            if is_academy
            else "https://web3chess.online/fb"
        )
        cta_line = (
            f"🎓 Train 100 tactical levels & today's free +75 XP puzzle: {cta_url}"
            if is_academy
            else f"▶ Play instant 3-min blitz & Free Coach on Telegram: {cta_url}"
        )
        if re.search(r"—?\s*link in (?:the )?channel bio", adapted, flags=re.IGNORECASE):
            adapted = re.sub(
                r"—?\s*link in (?:the )?channel bio",
                f"\n{cta_line}",
                adapted,
                flags=re.IGNORECASE,
            )
        elif "https://" not in adapted:
            adapted = f"{adapted}\n\n{cta_line}"
    else:
        ig_slug = "web3chess.online/ig-academy" if is_academy else "web3chess.online/ig"
        adapted = re.sub(
            r"—?\s*link in (?:the )?channel bio",
            f"— link in bio ({ig_slug})",
            adapted,
            flags=re.IGNORECASE,
        )
    return _truncate_caption(
        adapted,
        FB_CAPTION_LIMIT if platform == "facebook" else IG_CAPTION_LIMIT,
    )


def update_facebook_page_profile(
    about: str,
    website: str = "https://web3chess.online/fb",
) -> Dict[str, Any]:
    """Updates the Facebook Page's About blurb and Website link via Meta Graph API."""
    page_id, token = _require_fb_credentials()
    endpoint = meta_auth.graph_url(page_id)
    auth = meta_auth.auth_params(token)
    updated_fields: List[str] = []
    errors: Dict[str, str] = {}

    for field_name, value in (("about", about.strip()[:255]), ("website", website.strip())):
        if not value:
            continue
        resp = requests.post(endpoint, data={**auth, field_name: value}, timeout=20)
        if resp.ok:
            updated_fields.append(field_name)
        else:
            errors[field_name] = f"http_{resp.status_code}"
    return {
        "ok": len(updated_fields) > 0,
        "page_id": page_id,
        "updated_fields": updated_fields,
        "errors": errors,
    }


# ---------------------------------------------------------------------------
# Instagram Business / Creator Publishing
# ---------------------------------------------------------------------------

def wait_for_ig_container(
    container_id: str,
    poll_interval: float = 5.0,
    timeout: float = 300.0,
) -> str:
    """Polls an IG media container until FINISHED/PUBLISHED or raises on ERROR/EXPIRED."""
    deadline = time.monotonic() + timeout
    while True:
        params = {
            "fields": "status_code,status",
            **meta_auth.auth_params(),
        }
        resp = requests.get(meta_auth.graph_url(container_id), params=params, timeout=15)
        data = _check_graph_response(resp, f"IG container status ({container_id})")
        status_code = str(data.get("status_code") or "").upper()
        if status_code in ("FINISHED", "PUBLISHED"):
            return status_code
        if status_code in ("ERROR", "EXPIRED"):
            raise RuntimeError(
                f"Instagram media container {container_id} failed with {status_code}: {data.get('status')}"
            )
        if time.monotonic() >= deadline:
            raise TimeoutError(
                f"Timed out waiting for Instagram container {container_id} (last status={status_code or 'UNKNOWN'})."
            )
        time.sleep(poll_interval)


def _publish_ig_container(ig_user_id: str, creation_id: str) -> str:
    payload = {
        "creation_id": creation_id,
        **meta_auth.auth_params(),
    }
    resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media_publish"), data=payload, timeout=30)
    data = _check_graph_response(resp, "Instagram media_publish")
    media_id = data.get("id")
    if not media_id:
        raise RuntimeError(f"Instagram media_publish missing id: {data}")
    return str(media_id)


def publish_instagram_image(
    image_url: str,
    caption: str = "",
    alt_text: Optional[str] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes a single feed image to Instagram via public HTTPS URL."""
    if not image_url.strip().lower().startswith("https://"):
        raise ValueError(
            "Instagram Graph API image publishing requires a public HTTPS image_url."
        )

    clean_caption = _truncate_caption(caption, IG_CAPTION_LIMIT)
    payload: Dict[str, Any] = {
        "image_url": image_url.strip(),
        "caption": clean_caption,
    }
    if alt_text:
        payload["alt_text"] = alt_text.strip()[:1000]

    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "kind": "image",
            "payload": payload,
            "status": "validated",
        }

    ig_user_id, _ = _require_ig_credentials()
    payload.update(meta_auth.auth_params())
    resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media"), data=payload, timeout=30)
    creation_id = str(_check_graph_response(resp, "Instagram image container")["id"])
    wait_for_ig_container(creation_id)
    media_id = _publish_ig_container(ig_user_id, creation_id)

    return {
        "platform": "instagram",
        "kind": "image",
        "container_id": creation_id,
        "media_id": media_id,
        "status": "published",
    }


def publish_instagram_carousel(
    media_items: Sequence[Union[str, Dict[str, Any]]],
    caption: str = "",
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes a 2-10 item carousel to Instagram (each item must have a public HTTPS URL)."""
    if not (2 <= len(media_items) <= 10):
        raise ValueError("Instagram carousel requires between 2 and 10 media items.")

    normalized: List[Dict[str, Any]] = []
    for item in media_items:
        if isinstance(item, str):
            url = item.strip()
            is_video = url.lower().endswith((".mp4", ".mov"))
            entry = {"url": url, "is_video": is_video}
        else:
            url = str(item.get("url") or item.get("image_url") or item.get("video_url") or "").strip()
            is_video = bool(item.get("is_video") or item.get("video_url") or url.lower().endswith((".mp4", ".mov")))
            entry = {"url": url, "is_video": is_video}
        if not entry["url"].lower().startswith("https://"):
            raise ValueError(f"Instagram carousel item requires a public HTTPS URL: {entry['url']}")
        normalized.append(entry)

    clean_caption = _truncate_caption(caption, IG_CAPTION_LIMIT)
    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "kind": "carousel",
            "items": normalized,
            "caption": clean_caption,
            "status": "validated",
        }

    ig_user_id, _ = _require_ig_credentials()
    auth = meta_auth.auth_params()
    child_ids: List[str] = []

    for item in normalized:
        child_payload: Dict[str, Any] = {"is_carousel_item": "true", **auth}
        if item["is_video"]:
            child_payload["media_type"] = "VIDEO"
            child_payload["video_url"] = item["url"]
        else:
            child_payload["image_url"] = item["url"]

        resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media"), data=child_payload, timeout=30)
        child_id = str(_check_graph_response(resp, "Instagram carousel child container")["id"])
        wait_for_ig_container(child_id)
        child_ids.append(child_id)

    parent_payload = {
        "media_type": "CAROUSEL",
        "children": ",".join(child_ids),
        "caption": clean_caption,
        **auth,
    }
    resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media"), data=parent_payload, timeout=30)
    parent_id = str(_check_graph_response(resp, "Instagram carousel parent container")["id"])
    wait_for_ig_container(parent_id)
    media_id = _publish_ig_container(ig_user_id, parent_id)

    return {
        "platform": "instagram",
        "kind": "carousel",
        "child_container_ids": child_ids,
        "container_id": parent_id,
        "media_id": media_id,
        "status": "published",
    }


def publish_instagram_reel(
    video: str,
    caption: str = "",
    cover_url: Optional[str] = None,
    share_to_feed: bool = True,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes an Instagram Reel from a public HTTPS video_url or local file via rupload."""
    clean_caption = _truncate_caption(caption, IG_CAPTION_LIMIT)
    is_url = _is_http_url(video)
    if is_url and not video.strip().lower().startswith("https://"):
        raise ValueError("Instagram video_url must use HTTPS.")
    local_path = None if is_url else _resolve_local_file(video)

    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "kind": "reel",
            "source": video if is_url else str(local_path),
            "upload_mode": "video_url" if is_url else "resumable",
            "caption": clean_caption,
            "share_to_feed": share_to_feed,
            "status": "validated",
        }

    ig_user_id, token = _require_ig_credentials()
    auth = meta_auth.auth_params(token)

    container_payload: Dict[str, Any] = {
        "media_type": "REELS",
        "caption": clean_caption,
        "share_to_feed": "true" if share_to_feed else "false",
        **auth,
    }
    if cover_url:
        container_payload["cover_url"] = cover_url.strip()

    if is_url:
        container_payload["video_url"] = video.strip()
        resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media"), data=container_payload, timeout=30)
        container_id = str(_check_graph_response(resp, "Instagram Reel container")["id"])
    else:
        container_payload["upload_type"] = "resumable"
        resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media"), data=container_payload, timeout=30)
        init_data = _check_graph_response(resp, "Instagram Reel resumable init")
        container_id = str(init_data["id"])
        rupload_url = init_data.get("uri") or (
            f"https://rupload.facebook.com/ig-api-upload/{meta_auth.get_graph_version()}/{container_id}"
        )
        file_size = local_path.stat().st_size
        with open(local_path, "rb") as fh:
            upload_headers = {
                "Authorization": f"OAuth {token}",
                "offset": "0",
                "file_size": str(file_size),
                "Content-Type": "application/octet-stream",
            }
            up_resp = requests.post(rupload_url, headers=upload_headers, data=fh, timeout=180)
        _check_graph_response(up_resp, "Instagram Reel binary upload")

    wait_for_ig_container(container_id)
    media_id = _publish_ig_container(ig_user_id, container_id)

    return {
        "platform": "instagram",
        "kind": "reel",
        "container_id": container_id,
        "media_id": media_id,
        "status": "published",
    }


def publish_instagram_story(
    media_url: str,
    is_video: bool = False,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes an Instagram Story from a public HTTPS image or video URL."""
    if not media_url.strip().lower().startswith("https://"):
        raise ValueError("Instagram Story publishing requires a public HTTPS media_url.")

    payload: Dict[str, Any] = {
        "media_type": "STORIES",
        "video_url" if is_video else "image_url": media_url.strip(),
    }

    if dry_run:
        return {
            "dry_run": True,
            "platform": "instagram",
            "kind": "story",
            "payload": payload,
            "status": "validated",
        }

    ig_user_id, _ = _require_ig_credentials()
    payload.update(meta_auth.auth_params())
    resp = requests.post(meta_auth.graph_url(f"{ig_user_id}/media"), data=payload, timeout=30)
    container_id = str(_check_graph_response(resp, "Instagram Story container")["id"])
    wait_for_ig_container(container_id)
    media_id = _publish_ig_container(ig_user_id, container_id)

    return {
        "platform": "instagram",
        "kind": "story",
        "container_id": container_id,
        "media_id": media_id,
        "status": "published",
    }


# ---------------------------------------------------------------------------
# Unified Cross-Post Helper
# ---------------------------------------------------------------------------

def publish_crosspost(
    platform: str = "both",
    text: str = "",
    image: Optional[str] = None,
    video: Optional[str] = None,
    carousel: Optional[Sequence[str]] = None,
    is_reel: bool = False,
    is_story: bool = False,
    link: Optional[str] = None,
    publish_at: Optional[Union[str, int]] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Publishes content to Facebook Page, Instagram, or both in one call."""
    target = platform.strip().lower()
    if target not in {"facebook", "instagram", "both"}:
        raise ValueError("platform must be 'facebook', 'instagram', or 'both'.")

    results: Dict[str, Any] = {"platform": target, "dry_run": dry_run, "results": {}}

    if target in {"facebook", "both"}:
        if carousel:
            results["results"]["facebook"] = publish_facebook_carousel(
                images=carousel, message=text, publish_at=publish_at, dry_run=dry_run
            )
        elif video:
            results["results"]["facebook"] = publish_facebook_video(
                video=video, description=text, publish_at=publish_at, dry_run=dry_run
            )
        elif image:
            results["results"]["facebook"] = publish_facebook_photo(
                image=image, caption=text, publish_at=publish_at, dry_run=dry_run
            )
        else:
            results["results"]["facebook"] = publish_facebook_text(
                message=text, link=link, publish_at=publish_at, dry_run=dry_run
            )

    if target in {"instagram", "both"}:
        if is_story:
            src = video or image
            if not src:
                raise ValueError("Instagram Story requires --image or --video.")
            results["results"]["instagram"] = publish_instagram_story(
                media_url=src, is_video=bool(video), dry_run=dry_run
            )
        elif carousel:
            results["results"]["instagram"] = publish_instagram_carousel(
                media_items=carousel, caption=text, dry_run=dry_run
            )
        elif video:
            results["results"]["instagram"] = publish_instagram_reel(
                video=video, caption=text, share_to_feed=True, dry_run=dry_run
            )
        elif image:
            results["results"]["instagram"] = publish_instagram_image(
                image_url=image, caption=text, dry_run=dry_run
            )
        else:
            results["results"]["instagram"] = {
                "skipped": True,
                "reason": "Instagram does not support text-only posts without media.",
            }

    return results
