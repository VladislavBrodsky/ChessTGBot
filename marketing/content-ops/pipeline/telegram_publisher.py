"""Publish queued posts to the Telegram channel through the Bot API. Dry run unless credentials are set."""
from __future__ import annotations
import html, json, mimetypes, os, socket, time, uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from . import brand, gate, queue

API = "https://api.telegram.org"


class TransientDeliveryError(RuntimeError):
    """Raised when a send failed strictly before reaching Telegram (e.g. local DNS outage).

    Unlike post-connect timeouts, the broadcast could not have been delivered, so the queue
    entry may safely stay `approved` and retry on the next tick within its slot window.
    """


# Load local marketing .env if present
ROOT_DIR = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT_DIR / "marketing/.env"
if ENV_FILE.exists():
    for line in ENV_FILE.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())


def _credentials():
    cfg = queue.CONFIG["telegram"]
    token = os.environ.get(cfg["token_env"]) or os.environ.get("TELEGRAM_BOT_TOKEN") or os.environ.get("W3_TG_BOT_TOKEN")
    channel = os.environ.get(cfg["channel_env"]) or os.environ.get("TELEGRAM_CHANNEL") or os.environ.get("W3_TG_CHANNEL") or "@chess_hub"
    return token, channel


def min_gap_hours() -> float:
    return float((queue.CONFIG.get("telegram") or {}).get("min_gap_hours", 2))


def build_keyboard(post: dict) -> dict:
    rows = []
    video_url = str(post.get("video_url") or "").strip()
    if video_url and (urlsplit(video_url).hostname or "") in brand.ALLOWED_LINK_HOSTS:
        label = str(post.get("video_button_label") or "▶ Watch on YouTube").strip()
        rows.append([{"text": label, "url": video_url}])
    ids = [c for c in [post.get("cta"), *post.get("extra_buttons", [])] if c]
    remaining = max(0, 2 - len(rows))
    for cta_id in ids[:remaining]:
        label, url, _ = brand.CTAS[cta_id]
        if "t.me" in url:
            tracked_url = brand.with_startapp(url, "tg", post["id"])
        else:
            tracked_url = brand.with_utm(
                url,
                post.get("category", "content").lower().replace(" ", "-"),
                post["id"],
                source="telegram",
            )
        rows.append([{"text": label, "url": tracked_url}])
    return {"inline_keyboard": rows}


def link_preview_options(post: dict) -> dict:
    """Enable Telegram's inline player above the text when a curated video post supplies an allowed preview URL."""
    preview = post.get("link_preview")
    if isinstance(preview, dict) and preview.get("url"):
        host = urlsplit(str(preview["url"])).hostname or ""
        if host in brand.ALLOWED_LINK_HOSTS:
            return {
                "url": preview["url"],
                "prefer_large_media": bool(preview.get("prefer_large_media", True)),
                "show_above_text": bool(preview.get("show_above_text", True)),
            }
    return {"is_disabled": True}


def _content_type_for(path: Path, field: str) -> str:
    guessed, _ = mimetypes.guess_type(str(path))
    if guessed:
        return guessed
    if field == "video" or path.suffix.lower() in {".mp4", ".mov", ".m4v"}:
        return "video/mp4"
    if path.suffix.lower() in {".jpg", ".jpeg"}:
        return "image/jpeg"
    return "image/png"


def _call(token: str, method: str, fields: dict, file: tuple[str, Path] | None = None) -> dict:
    url = f"{API}/bot{token}/{method}"
    timeout_s = 30
    if file:
        boundary = uuid.uuid4().hex
        body = b""
        for key, value in fields.items():
            body += f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()
        field, path = file
        ctype = _content_type_for(path, field)
        body += (
            f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"; filename="{path.name}"\r\n'
            f"Content-Type: {ctype}\r\n\r\n"
        ).encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
        request = Request(url, data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
        timeout_s = 300 if method == "sendVideo" or field == "video" else 90
    else:
        request = Request(url, data=json.dumps(fields).encode(), headers={"Content-Type": "application/json"})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=timeout_s) as response:
                return json.loads(response.read())
        except HTTPError as exc:
            payload = {}
            try:
                payload = json.loads(exc.read())
            except Exception:
                pass
            if exc.code == 429 and attempt < 2:
                time.sleep(min(60, int(payload.get("parameters", {}).get("retry_after", 5))))
                continue
            raise RuntimeError(f"Telegram {method} failed: {exc.code} {payload.get('description', '')}") from None
        except (BrokenPipeError, ConnectionResetError) as exc:
            if file is not None:
                if attempt < 2:
                    time.sleep(3 * (attempt + 1))
                    continue
                raise TransientDeliveryError(f"Telegram {method} upload interrupted: {type(exc).__name__}") from None
            raise RuntimeError(f"Telegram {method} outcome unknown: {type(exc).__name__}") from None
        except URLError as exc:
            # DNS resolution failure happens strictly before any TCP packet reaches Telegram,
            # so no broadcast could have been accepted.
            if isinstance(exc.reason, socket.gaierror):
                raise TransientDeliveryError(f"Telegram {method} pre-connect DNS failure: gaierror") from None
            if file is not None and isinstance(exc.reason, (BrokenPipeError, ConnectionResetError)):
                if attempt < 2:
                    time.sleep(3 * (attempt + 1))
                    continue
                raise TransientDeliveryError(f"Telegram {method} upload interrupted: {type(exc.reason).__name__}") from None
            # A timeout/reset after connect is ambiguous; retrying could duplicate a broadcast.
            raise RuntimeError(f"Telegram {method} outcome unknown: {type(exc.reason).__name__}") from None
    raise RuntimeError("unreachable")


def _deliver(
    token: str,
    channel: str,
    text: str,
    image: Path | None,
    markup: dict,
    reply_to: int | None = None,
    video: Path | None = None,
    preview: dict | None = None,
) -> int:
    """Send one message (video, photo+caption, or text) and return its message_id."""
    reply = {"reply_parameters": {"message_id": reply_to, "allow_sending_without_reply": True}} if reply_to else {}
    if video and video.exists():
        fields = {
            "chat_id": channel,
            "parse_mode": "HTML",
            "caption": text,
            "supports_streaming": "true",
            "width": "1920",
            "height": "1080",
            "reply_markup": json.dumps(markup),
        }
        if reply_to:
            fields["reply_parameters"] = json.dumps(reply["reply_parameters"])
        return _call(token, "sendVideo", fields, ("video", video))["result"]["message_id"]
    if image and image.exists():
        fields = {"chat_id": channel, "parse_mode": "HTML", "caption": text, "reply_markup": json.dumps(markup)}
        if reply_to:
            fields["reply_parameters"] = json.dumps(reply["reply_parameters"])
        return _call(token, "sendPhoto", fields, ("photo", image))["result"]["message_id"]
    return _call(
        token,
        "sendMessage",
        {
            "chat_id": channel,
            "parse_mode": "HTML",
            "text": text,
            "reply_markup": markup,
            "link_preview_options": preview or {"is_disabled": True},
            **reply,
        },
    )["result"]["message_id"]


def quiz_fields(post: dict, channel: str) -> dict | None:
    """sendPoll fields for a puzzle's native quiz, or None. Telegram limits: question 1-300, options 2-10 of 1-100
    characters, explanation up to 200 characters; channel polls must be anonymous."""
    quiz = post.get("quiz")
    if not isinstance(quiz, dict):
        return None
    options = [str(o).strip() for o in quiz.get("options") or []]
    correct = quiz.get("correct")
    if not (
        2 <= len(options) <= 10
        and all(1 <= len(o) <= 100 for o in options)
        and isinstance(correct, int)
        and 0 <= correct < len(options)
        and 1 <= len(str(quiz.get("question", ""))) <= 300
    ):
        return None
    fields = {
        "chat_id": channel,
        "question": str(quiz["question"]),
        "options": [{"text": o} for o in options],
        "type": "quiz",
        "correct_option_id": correct,
        "is_anonymous": True,
    }
    if quiz.get("explanation"):
        fields["explanation"] = str(quiz["explanation"])[:200]
    return fields


def _send_quiz(token: str, channel: str, post: dict) -> None:
    """Best effort, after the puzzle went out: a failed poll is logged on the entry, never retried as a resend."""
    fields = quiz_fields(post, channel)
    if not fields:
        return
    try:
        message_id = _call(token, "sendPoll", fields)["result"]["message_id"]
        post["quiz_sent"] = {"message_id": message_id, "at": queue.iso(queue.utcnow())}
    except Exception as exc:  # the puzzle is already public; never fail or repeat the main send over the poll
        post["quiz_sent"] = {"error": str(exc)[:200], "at": queue.iso(queue.utcnow())}


def _check_video(post: dict) -> None:
    """Refuse to send a curated video post whose YouTube video was removed or made private since drafting."""
    if post.get("format") != "video" or not post.get("video_url"):
        return
    from . import videos

    state = videos.verify(post["video_url"])
    if state.get("ok") is False:
        raise RuntimeError(f"video is no longer available on YouTube ({state.get('error')}); not sending")


def publish(post: dict, dry_run: bool | None = None) -> dict:
    token, channel = _credentials()
    live = bool(token and channel) and dry_run is not True
    markup = build_keyboard(post)
    video = None
    if post.get("video_path"):
        vp = Path(post["video_path"])
        if vp.is_absolute() and vp.exists():
            video = vp
        elif (queue.ROOT / vp).exists():
            video = queue.ROOT / vp
        elif (queue.HERE / vp).exists():
            video = queue.HERE / vp
        else:
            video = vp
    if post.get("format") == "video_16x9" and not (video and video.exists()):
        raise RuntimeError("16:9 video file missing: run `daily.py youtube-render` or CMO planner first")

    image = None
    if post.get("image"):
        p = Path(post["image"])
        if p.is_absolute() and p.exists():
            image = p
        elif (queue.ROOT / p).exists():
            image = queue.ROOT / p
        elif (queue.HERE / p).exists():
            image = queue.HERE / p
        else:
            image = queue.ROOT / p
    elif post.get("creative"):
        cand = queue.QUEUE / post.get("date", post["id"][:10]) / f"{post['id']}.png"
        if cand.exists():
            image = cand

    if post.get("creative") and not (image and image.exists()):
        raise RuntimeError("creative image missing: run `daily.py render` (never falling back to a text-only post)")
    preview = None if (video or image) else link_preview_options(post)
    if not live:
        kind = "video" if video else ("photo" if image else "message")
        return {
            "dry_run": True,
            "would_send": kind,
            "chars": len(post["text"]),
            "buttons": markup,
            "link_preview": preview,
            "quiz": bool(quiz_fields(post, channel or "@dry_run")),
        }
    from .engagement import assert_live_offer

    assert_live_offer(post)
    _check_video(post)
    message_id = _deliver(token, channel, post["text"], image, markup, video=video, preview=preview)
    _send_quiz(token, channel, post)
    return {"dry_run": False, "message_id": message_id}


def daily_cap() -> int:
    base = len(queue.CONFIG["telegram"]["slots_utc"])
    extra = 1 if (queue.CONFIG.get("telegram_video") or {}).get("enabled") else 0
    return base + extra


def publish_post_by_id(post_id: str, dry_run: bool | None = None) -> dict:
    post = queue.load(post_id)
    now = queue.utcnow()
    blocked = gate.blockers(post, now)
    if blocked:
        raise ValueError("Telegram post is not cleared for dispatch (only approved posts may be): " + "; ".join(blocked))
    if len(queue.all_entries("telegram", "published", day=post["date"])) >= daily_cap():
        raise ValueError("Telegram daily post cap reached")
    gap_h = min_gap_hours()
    last_sent = max(((e.get("published") or {}).get("at", "") for e in queue.all_entries("telegram", "published")), default="")
    if last_sent and last_sent > queue.iso(now - timedelta(hours=gap_h)):
        raise ValueError(f"Telegram {gap_h:g}-hour spacing is active")
    token, channel = _credentials()
    live = bool(token and channel) and dry_run is not True
    if live:
        queue.set_status(post, "publishing")
    try:
        outcome = publish(post, dry_run)
    except TransientDeliveryError as exc:
        # Pre-connect DNS failure: broadcast never reached Telegram; restore `approved` to retry cleanly.
        if live:
            queue.set_status(post, "approved", last_error=str(exc)[:200])
        raise
    except Exception as exc:
        if live:
            queue.set_status(post, "failed", last_error=str(exc)[:200])
        raise
    if not outcome.get("dry_run"):
        queue.set_status(post, "published", published={"message_id": outcome["message_id"], "at": queue.iso(queue.utcnow())})
        try:
            from . import cleanup
            cleanup.cleanup_post_media(post, delete_reveal=False)
        except Exception:
            pass
    return {"id": post_id, **outcome}


def publish_reveals(now=None, dry_run: bool | None = None) -> list[dict]:
    """Send each published puzzle's answer as a threaded reply once `reveal.after_hours` have passed (once only)."""
    now = now or queue.utcnow()
    token, channel = _credentials()
    live = bool(token and channel) and dry_run is not True
    report = []
    for post in queue.all_entries("telegram", "published"):
        reveal = post.get("reveal")
        if not reveal or reveal.get("sent"):
            continue
        published = datetime.strptime(post["published"]["at"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        if now < published + timedelta(hours=reveal.get("after_hours", 6)):
            continue
        image = None
        if reveal.get("image"):
            p = Path(reveal["image"])
            if p.is_absolute() and p.exists():
                image = p
            elif (queue.ROOT / p).exists():
                image = queue.ROOT / p
            elif (queue.HERE / p).exists():
                image = queue.HERE / p
        elif reveal.get("creative"):
            cand = queue.QUEUE / post.get("date", post["id"][:10]) / f"{post['id']}.reveal.png"
            if cand.exists():
                image = cand
        if reveal.get("creative") and not (image and image.exists()):
            report.append({"id": post["id"], "error": "reveal image missing: run `daily.py render`"})
            continue
        if not live:
            report.append({"id": post["id"], "dry_run": True, "would_reply_to": post["published"]["message_id"]})
            continue
        reveal["sent"] = {"at": queue.iso(queue.utcnow()), "claimed": True}  # at-most-once, like the main post
        queue.save(post)
        try:
            message_id = _deliver(token, channel, reveal["text"], image, {"inline_keyboard": []}, reply_to=post["published"]["message_id"])
        except Exception as exc:
            reveal["sent"]["error"] = str(exc)[:200]
            queue.save(post)
            report.append({"id": post["id"], "error": str(exc)[:200]})
            continue
        reveal["sent"]["message_id"] = message_id
        queue.save(post)
        try:
            from . import cleanup
            cleanup.cleanup_post_media(post, delete_reveal=True)
        except Exception:
            pass
        report.append({"id": post["id"], "revealed": message_id})
    return report


def publish_due(now=None, dry_run: bool | None = None, limit: int = 1, day: str | None = None) -> list[dict]:
    now = now or queue.utcnow()
    day = day or now.date().isoformat()
    already_published = len(queue.all_entries("telegram", "published", day=day))
    limit = min(limit, max(0, daily_cap() - already_published))
    gap_h = min_gap_hours()
    last_sent = max(((e.get("published") or {}).get("at", "") for e in queue.all_entries("telegram", "published")), default="")
    if last_sent and last_sent > queue.iso(now - timedelta(hours=gap_h)):
        return []
    report = []
    for post in queue.all_entries("telegram", "approved", day=day):
        if gate.blockers(post, now):
            continue
        if len(report) >= limit:
            break
        live = all(_credentials()) and dry_run is not True
        if live:
            queue.set_status(post, "publishing")  # at-most-once: a crash mid-send must not double-post
        try:
            outcome = publish(post, dry_run)
        except TransientDeliveryError as exc:
            if live:
                queue.set_status(post, "approved", last_error=str(exc)[:200])
            report.append({"id": post["id"], "error": str(exc)[:200], "transient": True})
            continue
        except Exception as exc:  # outcome may be ambiguous after a network timeout; require manual reconciliation
            if live:
                queue.set_status(post, "failed", last_error=str(exc)[:200])
            report.append({"id": post["id"], "error": str(exc)[:200]})
            continue
        if not outcome["dry_run"]:
            queue.set_status(post, "published", published={"message_id": outcome["message_id"], "at": queue.iso(queue.utcnow())})
            try:
                from . import cleanup
                cleanup.cleanup_post_media(post, delete_reveal=False)
            except Exception:
                pass
        report.append({"id": post["id"], **outcome})
    return report


def notify_x_post_in_channel(
    post_id: str,
    hook: str,
    x_url: str,
    image_path: Path | str | None = None,
    dry_run: bool | None = None,
) -> dict:
    """Sends a curated, beautifully styled community debate spotlight to Telegram channel."""
    token, channel = _credentials()
    live = bool(token and channel) and dry_run is not True
    clean_hook = html.escape(hook.strip())
    if clean_hook.endswith("."):
        clean_hook = clean_hook[:-1]

    text = (
        f"♟️ <b>COMMUNITY TACTICAL DEBATE</b>\n\n"
        f"<blockquote>\"{clean_hook}\"</blockquote>\n\n"
        f"Where does your tactical instinct stand under 3 seconds? Join the discussion with the grandmasters on X or test your intuition live."
    )
    markup = {
        "inline_keyboard": [
            [
                {"text": "💬 Join Debate on X ↗", "url": x_url},
                {"text": "⚡️ Play in Telegram", "url": brand.TG_APP},
            ]
        ]
    }
    img = None
    if image_path:
        p = Path(image_path)
        if p.exists():
            img = p

    if not live:
        return {"dry_run": True, "post_id": post_id, "hook": clean_hook, "x_url": x_url}

    msg_id = _deliver(token, channel, text, img, markup)
    return {"dry_run": False, "post_id": post_id, "message_id": msg_id, "x_url": x_url}
