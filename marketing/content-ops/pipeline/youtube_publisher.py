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
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Union
import requests

from . import youtube_auth

logger = logging.getLogger("youtube_publisher")

ROOT = Path(__file__).resolve().parents[3]
UPLOAD_INIT_ENDPOINT = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status"
THUMBNAIL_ENDPOINT = "https://www.googleapis.com/upload/youtube/v3/thumbnails/set"
CHANNELS_ENDPOINT = "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true"

# Standard chunk size must be a multiple of 256KB (262,144 bytes).
DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024  # 5 MB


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
            "description": description.strip(),
            "tags": tags or ["chess", "web3chess"],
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

    resp = requests.post(UPLOAD_INIT_ENDPOINT, headers=headers, json=metadata, timeout=15)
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

            resp = requests.put(upload_url, headers=headers, data=chunk_data, timeout=60)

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
    """Uploads a custom thumbnail image for a video."""
    path = Path(thumbnail_path)
    if not path.is_absolute():
        path = ROOT / path
    if not path.exists():
        logger.warning("Thumbnail file does not exist: %s", path)
        return False

    mime_type, _ = mimetypes.guess_type(str(path))
    if mime_type not in ("image/jpeg", "image/png"):
        mime_type = "image/jpeg"

    headers = youtube_auth.get_auth_headers()
    headers["Content-Type"] = mime_type

    url = f"{THUMBNAIL_ENDPOINT}?videoId={video_id}"
    with open(path, "rb") as img_file:
        resp = requests.post(url, headers=headers, data=img_file, timeout=20)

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
