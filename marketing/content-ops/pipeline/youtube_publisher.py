"""Live YouTube API Publisher for Shorts and Long Videos.

Implements Google's official resumable upload protocol for reliable video uploads
without memory spikes or timeouts, supporting both YouTube Shorts and standard
horizontal long-form videos with custom thumbnails, tags, and scheduling.
"""
from __future__ import annotations

import json
import logging
import math
import mimetypes
import os
import re
import time
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Union
import requests

from . import gate, queue, youtube_auth

logger = logging.getLogger("youtube_publisher")

ROOT = Path(__file__).resolve().parents[3]
UPLOAD_INIT_ENDPOINT = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status"
THUMBNAIL_ENDPOINT = "https://www.googleapis.com/upload/youtube/v3/thumbnails/set"
CHANNELS_ENDPOINT = "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true"
CHANNELS_BRANDING_ENDPOINT = "https://www.googleapis.com/youtube/v3/channels?part=brandingSettings"
COMMENT_THREADS_ENDPOINT = "https://www.googleapis.com/youtube/v3/commentThreads?part=snippet"

# Standard chunk size must be a multiple of 256KB (262,144 bytes).
# 1 MB chunks complete reliably even on slow/congested Wi-Fi links without hitting write timeouts.
DEFAULT_CHUNK_SIZE = 1 * 1024 * 1024  # 1 MB
MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024  # 2 MB YouTube limit
MAX_DESCRIPTION_CHARS = 5000
MAX_TAGS_TOTAL_CHARS = 500
TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}


def _request_with_retry(
    method: str,
    url: str,
    *,
    max_retries: int = 3,
    backoff: float = 2.0,
    **kwargs,
) -> requests.Response:
    """Executes an HTTP request with exponential backoff on transient 5xx/429/network errors."""
    last_exc: Optional[Exception] = None
    for attempt in range(max_retries + 1):
        try:
            resp = requests.request(method, url, **kwargs)
            if resp.status_code not in TRANSIENT_STATUS_CODES or attempt == max_retries:
                return resp
            wait = backoff * (2 ** attempt)
            logger.warning("Transient HTTP %s from %s; retrying in %.1fs", resp.status_code, url.split("?")[0], wait)
            time.sleep(wait)
        except requests.RequestException as exc:
            last_exc = exc
            if attempt == max_retries:
                raise
            wait = backoff * (2 ** attempt)
            logger.warning("Network error (%s); retrying in %.1fs", type(exc).__name__, wait)
            time.sleep(wait)
    assert last_exc is not None
    raise last_exc


def sanitize_tags(tags: Optional[List[str]]) -> List[str]:
    """Strips invalid characters and enforces YouTube's 500-character total tag budget."""
    raw = tags or ["chess", "web3chess"]
    cleaned: List[str] = []
    total_chars = 0
    for tag in raw:
        t = re.sub(r"[<>]", "", str(tag)).strip()
        if not t or t.lower() in {c.lower() for c in cleaned}:
            continue
        # YouTube counts comma-separated / quoted length roughly as len(t) + quotes/comma
        cost = len(t) + (2 if " " in t else 0) + (1 if cleaned else 0)
        if total_chars + cost > MAX_TAGS_TOTAL_CHARS:
            break
        cleaned.append(t)
        total_chars += cost
    return cleaned or ["chess", "web3chess"]


def get_authenticated_channel() -> Dict[str, Any]:
    """Fetches details of the authenticated YouTube channel."""
    headers = youtube_auth.get_auth_headers()
    resp = requests.get(CHANNELS_ENDPOINT, headers=headers, timeout=10)
    if not resp.ok:
        logger.error("Failed to fetch YouTube channel: status=%s body=%s", resp.status_code, resp.text)
        resp.raise_for_status()

    items = resp.json().get("items", [])
    if not items:
        return {"configured": False, "channel": None, "error": "no_channel_found"}

    ch = items[0]
    return {
        "configured": True,
        "channel_id": ch.get("id"),
        "title": ch.get("snippet", {}).get("title"),
        "custom_url": ch.get("snippet", {}).get("customUrl"),
        "subscribers": int(ch.get("statistics", {}).get("subscriberCount", 0)),
        "video_count": int(ch.get("statistics", {}).get("videoCount", 0)),
        "view_count": int(ch.get("statistics", {}).get("viewCount", 0)),
    }


def strip_description_links(text: str) -> str:
    """Removes all URLs/links from YouTube descriptions (unverified channels cannot post clickable links and links hurt Shorts reach)."""
    cleaned = re.sub(r"https?://\S+", "", text or "")
    cleaned = re.sub(r"\b(?:www\.|t\.me/)\S+", "", cleaned)
    cleaned = re.sub(r"\bweb3chess\.online\S*", "Web3Chess", cleaned, flags=re.I)
    # Collapse extra spaces per line while preserving paragraph breaks
    lines = [re.sub(r"[ \t]{2,}", " ", ln).strip() for ln in cleaned.splitlines()]
    return "\n".join(lines).strip()


def prepare_metadata(
    title: str,
    description: str = "",
    tags: Optional[List[str]] = None,
    category_id: str = "20",  # 20 = Gaming, 17 = Sports
    privacy_status: str = "public",  # public, unlisted, private
    is_short: bool = False,
    publish_at: Optional[str] = None,  # ISO 8601 UTC string if scheduled
    made_for_kids: bool = False,
) -> Dict[str, Any]:
    """Formats and sanitizes the snippet and status for YouTube video insert."""
    clean_title = title.strip()

    if is_short:
        # YouTube Shorts recommendation: include #Shorts in title or description
        if not re.search(r"#shorts\b", clean_title, re.I):
            if len(clean_title) + len(" #Shorts") <= 100:
                clean_title = f"{clean_title} #Shorts"
            elif not re.search(r"#shorts\b", description, re.I):
                description = f"{description.strip()}\n\n#Shorts"

    # Title hard limit: 100 chars
    if len(clean_title) > 100:
        clean_title = clean_title[:97] + "..."

    clean_description = strip_description_links(description)
    if len(clean_description) > MAX_DESCRIPTION_CHARS:
        clean_description = clean_description[: MAX_DESCRIPTION_CHARS - 3] + "..."

    status_dict: Dict[str, Any] = {
        "privacyStatus": privacy_status,
        "selfDeclaredMadeForKids": made_for_kids,
    }

    if publish_at:
        # Scheduled publishing requires privacyStatus to be 'private' at upload time
        status_dict["privacyStatus"] = "private"
        status_dict["publishAt"] = publish_at

    return {
        "snippet": {
            "title": clean_title,
            "description": clean_description,
            "tags": sanitize_tags(tags),
            "categoryId": str(category_id),
        },
        "status": status_dict,
    }


def initiate_resumable_upload(
    video_path: Union[str, Path],
    metadata: Dict[str, Any],
) -> str:
    """Initiates a resumable upload session with YouTube and returns the upload URL."""
    path = Path(video_path)
    if not path.is_absolute():
        path = ROOT / path
    if not path.exists():
        raise FileNotFoundError(f"Video file not found: {path}")

    file_size = path.stat().st_size
    mime_type, _ = mimetypes.guess_type(str(path))
    if not mime_type or not mime_type.startswith("video/"):
        mime_type = "video/mp4"

    headers = youtube_auth.get_auth_headers()
    headers.update({
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": str(file_size),
        "X-Upload-Content-Type": mime_type,
    })

    resp = _request_with_retry("POST", UPLOAD_INIT_ENDPOINT, headers=headers, json=metadata, timeout=30)
    if not resp.ok:
        logger.error(
            "YouTube resumable upload initiation failed: status=%s body=%s",
            resp.status_code,
            resp.text,
        )
        resp.raise_for_status()

    upload_url = resp.headers.get("Location")
    if not upload_url:
        raise ValueError("YouTube did not return a resumable upload Location header.")

    return upload_url


def upload_chunks(
    video_path: Union[str, Path],
    upload_url: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    progress_callback: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, Any]:
    """Uploads video bytes in chunks to the resumable upload URL."""
    path = Path(video_path)
    if not path.is_absolute():
        path = ROOT / path
    file_size = path.stat().st_size

    # Ensure chunk_size is multiple of 256KB
    chunk_size = max(262144, (chunk_size // 262144) * 262144)

    with open(path, "rb") as f:
        start_byte = 0
        while start_byte < file_size:
            end_byte = min(start_byte + chunk_size, file_size) - 1
            content_length = (end_byte - start_byte) + 1
            chunk_data = f.read(content_length)

            headers = {
                "Content-Length": str(content_length),
                "Content-Range": f"bytes {start_byte}-{end_byte}/{file_size}",
            }

            resp = _request_with_retry("PUT", upload_url, headers=headers, data=chunk_data, timeout=120)

            if resp.status_code in (200, 201):
                # Upload complete
                if progress_callback:
                    progress_callback(file_size, file_size)
                return resp.json()
            elif resp.status_code == 308:
                # Resume Incomplete: continue to next chunk
                range_header = resp.headers.get("Range")
                if range_header:
                    # e.g., 'bytes=0-5242879'
                    match = re.search(r"bytes=0-(\d+)", range_header)
                    if match:
                        start_byte = int(match.group(1)) + 1
                        f.seek(start_byte)
                else:
                    start_byte = end_byte + 1

                if progress_callback:
                    progress_callback(start_byte, file_size)
            else:
                logger.error(
                    "Unexpected upload response: status=%s body=%s",
                    resp.status_code,
                    resp.text,
                )
                resp.raise_for_status()

    raise RuntimeError("Upload loop terminated without completion response.")


def set_custom_thumbnail(video_id: str, thumbnail_path: Union[str, Path]) -> bool:
    """Uploads a custom thumbnail image for a video (max 2 MB, JPEG/PNG)."""
    path = Path(thumbnail_path)
    if not path.is_absolute():
        path = ROOT / path
    if not path.exists():
        logger.warning("Thumbnail file does not exist: %s", path)
        return False
    if path.stat().st_size > MAX_THUMBNAIL_BYTES:
        logger.warning("Thumbnail exceeds YouTube 2MB limit (%d bytes): %s", path.stat().st_size, path)
        return False

    mime_type, _ = mimetypes.guess_type(str(path))
    if mime_type not in ("image/jpeg", "image/png"):
        mime_type = "image/jpeg"

    headers = youtube_auth.get_auth_headers()
    headers["Content-Type"] = mime_type

    url = f"{THUMBNAIL_ENDPOINT}?videoId={video_id}"
    img_bytes = path.read_bytes()
    resp = _request_with_retry("POST", url, headers=headers, data=img_bytes, timeout=20)

    if not resp.ok:
        logger.warning(
            "Thumbnail upload failed for video %s: status=%s body=%s",
            video_id,
            resp.status_code,
            resp.text,
        )
        return False

    return True


def publish_video(
    video_path: Union[str, Path],
    title: str,
    description: str = "",
    tags: Optional[List[str]] = None,
    category_id: str = "20",
    privacy_status: str = "public",
    is_short: bool = False,
    thumbnail_path: Optional[Union[str, Path]] = None,
    publish_at: Optional[str] = None,
    dry_run: bool = False,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    progress_callback: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, Any]:
    """Complete workflow for autoposting a YouTube Short or Long video.

    Args:
        video_path: Path to the .mp4 or .mov file.
        title: Video title (Shorts will ensure #Shorts is present).
        description: Description text (can include timestamps/chapters, CTA).
        tags: List of keyword tags.
        category_id: YouTube category ID ('20' for Gaming, '17' for Sports, etc.).
        privacy_status: 'public', 'unlisted', or 'private'.
        is_short: Whether this video is targeted as a YouTube Short.
        thumbnail_path: Optional path to a custom thumbnail (long videos).
        publish_at: Optional scheduled publication time in ISO format (UTC).
        dry_run: If True, validates metadata and files without uploading.
        chunk_size: Chunk size in bytes for resumable upload.
        progress_callback: Optional callback(current_bytes, total_bytes).

    Returns:
        Dict containing video_id, watch_url, shorts_url, and upload metadata.
    """
    path = Path(video_path)
    if not path.is_absolute():
        path = ROOT / path
    if not path.exists():
        raise FileNotFoundError(f"Video file not found: {path}")

    file_size = path.stat().st_size
    metadata = prepare_metadata(
        title=title,
        description=description,
        tags=tags,
        category_id=category_id,
        privacy_status=privacy_status,
        is_short=is_short,
        publish_at=publish_at,
    )

    effective_title = metadata["snippet"]["title"]

    if dry_run:
        return {
            "dry_run": True,
            "kind": "short" if is_short else "long",
            "file": str(path),
            "file_size_bytes": file_size,
            "metadata": metadata,
            "thumbnail": str(thumbnail_path) if thumbnail_path else None,
            "status": "validated",
        }

    # Step 1: Initiate Resumable Upload
    upload_url = initiate_resumable_upload(video_path=path, metadata=metadata)

    # Step 2: Upload Chunks
    upload_result = upload_chunks(
        video_path=path,
        upload_url=upload_url,
        chunk_size=chunk_size,
        progress_callback=progress_callback,
    )

    vid = upload_result.get("id")
    if not vid:
        raise RuntimeError(f"YouTube upload response missing video id: {upload_result}")

    # Step 3: Optional Thumbnail (typically long videos)
    thumbnail_uploaded = False
    if thumbnail_path and not is_short:
        thumbnail_uploaded = set_custom_thumbnail(video_id=vid, thumbnail_path=thumbnail_path)

    return {
        "video_id": vid,
        "kind": "short" if is_short else "long",
        "url": f"https://www.youtube.com/watch?v={vid}",
        "shorts_url": f"https://www.youtube.com/shorts/{vid}",
        "title": effective_title,
        "privacy_status": metadata["status"]["privacyStatus"],
        "publish_at": metadata["status"].get("publishAt"),
        "thumbnail_uploaded": thumbnail_uploaded,
        "status": "published" if not publish_at else "scheduled",
    }


def update_video_metadata(
    video_id: str,
    title: str,
    description: str,
    tags: Optional[List[str]] = None,
    category_id: str = "20",
    is_short: bool = True,
) -> Dict[str, Any]:
    """Updates an existing YouTube video's snippet (title, link-free SEO description, tags)."""
    metadata = prepare_metadata(
        title=title,
        description=description,
        tags=tags,
        category_id=category_id,
        is_short=is_short,
    )
    payload = {"id": video_id, "snippet": metadata["snippet"]}
    headers = youtube_auth.get_auth_headers()
    headers["Content-Type"] = "application/json; charset=UTF-8"
    resp = _request_with_retry(
        "PUT",
        "https://www.googleapis.com/youtube/v3/videos?part=snippet",
        headers=headers,
        json=payload,
        timeout=15,
    )
    if not resp.ok:
        logger.error("Failed to update video %s: status=%s body=%s", video_id, resp.status_code, resp.text)
        resp.raise_for_status()
    data = resp.json()
    return {
        "video_id": data.get("id", video_id),
        "title": (data.get("snippet") or {}).get("title"),
        "description": (data.get("snippet") or {}).get("description"),
        "tags": (data.get("snippet") or {}).get("tags", []),
        "status": "updated",
    }


def build_creator_comment(entry: Dict[str, Any]) -> str:
    """Builds an intent-matched top creator comment to seed Shorts comment velocity and @chess_matbot conversion."""
    title_low = f"{entry.get('title') or ''} {entry.get('hook') or ''} {entry.get('idea_id') or ''}".lower()
    cat_low = str(entry.get("category") or "").lower()

    if "guess" in title_low and "elo" in title_low:
        return (
            "What Elo did you guess before the reveal — 1200 or 2300? Drop your rating call below 👇\n"
            "Play fast 3-min blitz & Free Coach inside @chess_matbot on Telegram (link in channel bio)."
        )
    if "scramble" in title_low or cat_low in {"product", "chess culture"}:
        return (
            "Could you spot the winning continuation with seconds left on the clock? Drop your move below 👇\n"
            "Play instant 3-min blitz & review every game with Stockfish inside @chess_matbot on Telegram."
        )
    return (
        "Did you find the winning move before the timer ran out, or which candidate did you check first? 👇\n"
        "Train 100 tactical levels & today's free +75 XP Daily Challenge inside @chess_matbot on Telegram."
    )


def post_video_comment(video_id: str, text: str) -> Dict[str, Any]:
    """Posts a top-level creator comment on a published YouTube video/Short."""
    clean_text = (text or "").strip()
    if not video_id or not clean_text:
        raise ValueError("video_id and non-empty comment text are required")
    headers = youtube_auth.get_auth_headers()
    headers["Content-Type"] = "application/json; charset=UTF-8"
    payload = {
        "snippet": {
            "videoId": video_id,
            "topLevelComment": {
                "snippet": {
                    "textOriginal": clean_text[:2000],
                }
            },
        }
    }
    resp = _request_with_retry(
        "POST",
        COMMENT_THREADS_ENDPOINT,
        headers=headers,
        json=payload,
        timeout=15,
    )
    if not resp.ok:
        logger.warning("Could not post creator comment on %s: status=%s body=%s", video_id, resp.status_code, resp.text[:240])
        return {"ok": False, "video_id": video_id, "status_code": resp.status_code}
    data = resp.json()
    return {"ok": True, "video_id": video_id, "comment_id": data.get("id")}


def update_channel_description(description: str) -> Dict[str, Any]:
    """Updates the authenticated YouTube channel's public About/Bio description."""
    headers = youtube_auth.get_auth_headers()
    get_resp = requests.get(f"{CHANNELS_BRANDING_ENDPOINT}&mine=true", headers=headers, timeout=15)
    get_resp.raise_for_status()
    items = get_resp.json().get("items") or []
    if not items:
        raise RuntimeError("No authenticated YouTube channel found")
    ch = items[0]
    ch_id = ch["id"]
    branding = dict(ch.get("brandingSettings") or {})
    channel_cfg = dict(branding.get("channel") or {})
    channel_cfg["description"] = description.strip()[:1000]
    branding["channel"] = channel_cfg

    put_headers = {**headers, "Content-Type": "application/json; charset=UTF-8"}
    put_resp = _request_with_retry(
        "PUT",
        CHANNELS_BRANDING_ENDPOINT,
        headers=put_headers,
        json={"id": ch_id, "brandingSettings": branding},
        timeout=15,
    )
    put_resp.raise_for_status()
    return {"ok": True, "channel_id": ch_id}


def publish_entry_by_id(entry_id: str, dry_run: bool = False, due: bool = True) -> Dict[str, Any]:
    """Dispatches a queued YouTube entry through the dispatch gate with a publishing claim lock."""
    entry = queue.load(entry_id)
    blockers = gate.blockers(entry, due=due)
    if blockers:
        return {"id": entry_id, "ok": False, "status": "blocked", "reasons": blockers}

    video_path = entry.get("video_path")
    if not video_path:
        return {"id": entry_id, "ok": False, "status": "blocked", "reasons": ["missing video_path"]}

    yt_cfg = queue.CONFIG.get("youtube") or {}
    is_short = entry.get("format") == "short" or bool(entry.get("is_short"))
    title = entry.get("title") or entry.get("hook") or ""
    description = entry.get("description") or entry.get("text") or ""
    tags = entry.get("tags") or entry.get("hashtags")
    privacy = entry.get("privacy_status") or yt_cfg.get("default_privacy", "public")
    category_id = str(entry.get("category_id") or yt_cfg.get("default_category_id", "20"))
    thumbnail_path = entry.get("thumbnail_path") or entry.get("image")

    if dry_run:
        res = publish_video(
            video_path=video_path,
            title=title,
            description=description,
            tags=tags,
            category_id=category_id,
            privacy_status=privacy,
            is_short=is_short,
            thumbnail_path=thumbnail_path,
            dry_run=True,
        )
        return {"id": entry_id, "ok": True, **res}

    # Verify OAuth token BEFORE claiming "publishing" so an expired/revoked grant never burns queued entries
    youtube_auth.get_access_token()

    # Claim before network call so a crash cannot double-upload
    queue.set_status(entry, "publishing")
    try:
        res = publish_video(
            video_path=video_path,
            title=title,
            description=description,
            tags=tags,
            category_id=category_id,
            privacy_status=privacy,
            is_short=is_short,
            thumbnail_path=thumbnail_path,
            dry_run=False,
        )
        published_meta: Dict[str, Any] = {
            "at": queue.iso(queue.utcnow()),
            "video_id": res["video_id"],
            "url": res["shorts_url"] if is_short else res["url"],
            "kind": res["kind"],
        }
        if (
            yt_cfg.get("auto_comment", True)
            and privacy == "public"
            and (
                youtube_auth.has_scope("https://www.googleapis.com/auth/youtube.force-ssl")
                or youtube_auth.has_scope("https://www.googleapis.com/auth/youtube")
            )
        ):
            try:
                c_res = post_video_comment(res["video_id"], build_creator_comment(entry))
                if c_res.get("comment_id"):
                    published_meta["comment_id"] = c_res["comment_id"]
            except Exception as c_exc:
                logger.warning("Auto-comment skipped for %s: %s", entry_id, type(c_exc).__name__)
        queue.set_status(entry, "published", published=published_meta)
        return {"id": entry_id, "ok": True, **res}
    except requests.RequestException as exc:
        # Incomplete resumable uploads never create a published YouTube video; allow up to 3 tick retries
        # on transient transport/timeout errors before marking the slot permanently failed.
        attempts = int(entry.get("upload_attempts") or 0) + 1
        next_status = "approved" if attempts < 3 else "failed"
        queue.set_status(
            entry,
            next_status,
            upload_attempts=attempts,
            last_error=f"{type(exc).__name__}: {exc}"[:240],
        )
        raise
    except Exception as exc:
        queue.set_status(entry, "failed", error=f"{type(exc).__name__}: {exc}")
        raise
