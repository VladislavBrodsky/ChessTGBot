"""Video picks: real, currently viral chess videos, posted with Telegram's inline YouTube player.

Why (2026-11-27): the old `youtube_event` posts paired each real video with a random bank puzzle, an invented
timestamp ("Key tactical lesson at [01:10]") and an invented lesson. A handshake clip went out as a bishop tactic.
That is misleading, and it also wasted the strongest engagement asset a chess channel has: the video itself.

What this module does instead:
- Ranks the videos the daemon already discovers every 6 hours (state/latest-discovery.json: real titles, channels,
  view counts and velocity) and falls back to a small evergreen vault (pipeline/video_vault.json).
- Confirms each video still exists through YouTube's public oEmbed endpoint before drafting, and again right before
  sending (telegram_publisher), and credits the channel name oEmbed reports.
- States only what the data shows: the view count and age at capture time, the event named in the real title. Our own
  words are framing and one question for the comments, never claims about what happens inside the video.
- The post is a text message whose link preview (large, above the text) is the YouTube player, so people watch
  without leaving Telegram. Buttons: watch on YouTube, then play a game in the Mini App.
- Never repeats a video, never posts two videos about the same game, avoids the same channel twice in a row.
"""
from __future__ import annotations

import hashlib
import html
import json
import math
import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, Optional
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, quote, urlsplit
from urllib.request import Request, urlopen

from . import queue

HERE = Path(__file__).resolve().parent
VAULT = HERE / "video_vault.json"
DISCOVERY_FILE = HERE.parent / "state" / "latest-discovery.json"
OEMBED = "https://www.youtube.com/oembed?format=json&url="
UA = "Mozilla/5.0 (compatible; Web3ChessContentResearch/1.0)"

# Titles we never put next to a product that offers optional adult USDT matches, or that would turn a person's loss,
# health or reputation into engagement bait.
BLOCKED_TITLE = re.compile(
    r"\b(gambl\w*|casino|betting|bet\b|crypto\w*|bitcoin|died|death|dead\b|rip\b|passed away|funeral|tragic|tragedy|"
    r"suicide|cheat\w*|scandal|banned|arrest\w*|lawsuit|sex\w*|nsfw|drunk)\b",
    re.I,
)
STAR = re.compile(r"\b(magnus|carlsen|hikaru|nakamura|gukesh|sindarov|firouzja|alireza|caruana|nepo\w*|pragg\w*|"
                  r"erigaisi|arjun|giri|ding|dubov|nodirbek|abdusattorov|so\b|wesley|vachier|mvl|anand)\b", re.I)
WORLD_CHAMPIONSHIP = re.compile(r"world\s+champion", re.I)
GAME_NUMBER = re.compile(r"\bgame\s*(\d{1,2})\b", re.I)
SPEED = re.compile(r"\b(speed chess|blitz|bullet|armageddon|scc|titled tuesday|rapid)\b", re.I)
OPENING = re.compile(r"\b(gambit|opening|trap|defen[cs]e|attack|london system|sicilian|caro|jobava|stafford)\b", re.I)
FUNNY = re.compile(r"(😂|🤣|😭|\b(funny|forgot|spilled|roast\w*|rage\w*|aura|prank|meme|lol|bro)\b)", re.I)
STOPWORDS = {"the", "a", "an", "of", "and", "vs", "v", "in", "on", "at", "to", "is", "for", "with", "chess", "2026",
             "game", "fide", "world", "championship"}


# --- data ----------------------------------------------------------------------------------------------------------------

def _rank(key: str) -> int:
    return int(hashlib.sha1(key.encode()).hexdigest()[:8], 16)


def video_id(url: str) -> Optional[str]:
    """The 11-character id of a youtube.com/watch, /shorts or youtu.be link."""
    parts = urlsplit(str(url or ""))
    host = (parts.hostname or "").lower()
    if host == "youtu.be":
        vid = parts.path.strip("/").split("/")[0]
    elif host in {"youtube.com", "www.youtube.com", "m.youtube.com"}:
        if parts.path.startswith("/shorts/"):
            vid = parts.path.split("/")[2] if len(parts.path.split("/")) > 2 else ""
        else:
            vid = (parse_qs(parts.query).get("v") or [""])[0]
    else:
        return None
    return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid or "") else None


def watch_url(vid: str) -> str:
    return f"https://www.youtube.com/watch?v={vid}"


def config() -> Dict[str, Any]:
    cfg = {"languages": ["en"], "max_age_hours": 120, "min_views": 5000, "same_game_days": 10, "refresh_lead_hours": 5}
    cfg.update(queue.CONFIG.get("videos") or {})
    return cfg


def vault() -> List[Dict[str, Any]]:
    """Evergreen videos checked by hand (oEmbed title and channel recorded); used when discovery has nothing new."""
    try:
        return json.loads(VAULT.read_text())["videos"]
    except (OSError, ValueError, KeyError):
        return []


def _utc(value: str) -> Optional[datetime]:
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).astimezone(timezone.utc)
    except (TypeError, ValueError):
        return None


def candidates(report: Optional[Dict[str, Any]] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """Discovery videos (fresh) followed by the evergreen vault, normalised to one shape."""
    now = now or queue.utcnow()
    if report is None and DISCOVERY_FILE.exists():
        try:
            report = json.loads(DISCOVERY_FILE.read_text())
        except (OSError, ValueError):
            report = None
    captured = _utc((report or {}).get("captured_at")) or now
    out: List[Dict[str, Any]] = []
    for item in (report or {}).get("youtube", []) or []:
        vid = item.get("video_id") or video_id(item.get("url", ""))
        published = _utc(item.get("published_at"))
        if not vid or not published:
            continue
        out.append({
            "video_id": vid, "url": watch_url(vid), "title": str(item.get("title") or "").strip(),
            "channel": str(item.get("channel") or "").strip(), "language": str(item.get("language") or "en"),
            "views": int(item.get("views") or 0), "published_at": published.isoformat(),
            "captured_at": captured.isoformat(), "signal": item.get("signal"),
            "velocity_lift": item.get("velocity_lift"), "important_event": bool(item.get("is_important_event")),
            "source": "discovery",
        })
    for item in vault():
        vid = item.get("video_id") or video_id(item.get("url", ""))
        if not vid:
            continue
        out.append({**item, "video_id": vid, "url": watch_url(vid), "views": int(item.get("views") or 0),
                    "source": "vault"})
    return out


# --- verification ----------------------------------------------------------------------------------------------------------

def _oembed_fetch(url: str) -> Dict[str, Any]:
    request = Request(OEMBED + quote(url, safe=""), headers={"User-Agent": UA})
    with urlopen(request, timeout=10) as response:
        return json.loads(response.read(200_000))


def verify(url: str, fetch: Callable[[str], Dict[str, Any]] = _oembed_fetch) -> Dict[str, Any]:
    """{ok, title, channel} from YouTube oEmbed. `ok` is None when YouTube could not be reached (unknown, not missing):
    callers treat None as "do not draft it now" and False as "the video is gone or not embeddable"."""
    vid = video_id(url)
    if not vid:
        return {"ok": False, "error": "not a YouTube video link"}
    try:
        data = fetch(watch_url(vid))
    except HTTPError as exc:
        if exc.code in (400, 401, 403, 404):
            return {"ok": False, "error": f"oEmbed HTTP {exc.code} (removed, private or not embeddable)"}
        return {"ok": None, "error": f"oEmbed HTTP {exc.code}"}
    except (URLError, TimeoutError, OSError, ValueError) as exc:
        return {"ok": None, "error": f"oEmbed unreachable: {type(exc).__name__}"}
    title, channel = str(data.get("title") or "").strip(), str(data.get("author_name") or "").strip()
    if not title or not channel:
        return {"ok": False, "error": "oEmbed returned no title or channel"}
    return {"ok": True, "title": title, "channel": channel, "checked_at": queue.iso(queue.utcnow())}


# --- selection -------------------------------------------------------------------------------------------------------------

def _tokens(text: str) -> set:
    return {w for w in re.findall(r"[^\W_]+", str(text).lower()) if w not in STOPWORDS and len(w) > 1}


def game_key(title: str) -> Optional[str]:
    """'wc-3' for any World Championship Game 3 video, so two recaps of one game never both go out."""
    match = GAME_NUMBER.search(title or "")
    if match and WORLD_CHAMPIONSHIP.search(title or ""):
        return f"wc-{int(match.group(1))}"
    return None


def kind_of(title: str) -> str:
    if WORLD_CHAMPIONSHIP.search(title):
        return "world_championship"
    if FUNNY.search(title):
        return "funny"
    if SPEED.search(title):
        return "speed"
    if OPENING.search(title):
        return "opening"
    if STAR.search(title):
        return "star"
    return "general"


def _posted_videos(entries: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Video facts of every video post in history (any status but planned), newest last."""
    out = []
    for e in entries:
        if e.get("status") == "planned":
            continue
        meta = e.get("video") if isinstance(e.get("video"), dict) else {}
        vid = meta.get("id") or video_id(e.get("video_url", ""))
        if not vid:
            continue
        out.append({"id": vid, "title": meta.get("title", ""), "channel": meta.get("channel", ""),
                    "date": e.get("date", ""), "slot": e.get("id", "")})
    return sorted(out, key=lambda v: v["slot"])


def score(item: Dict[str, Any], now: datetime) -> float:
    """Higher is better. Reach (views), momentum (views per hour, channel outlier lift), event weight, freshness."""
    views = max(0, int(item.get("views") or 0))
    published = _utc(item.get("published_at"))
    captured = _utc(item.get("captured_at")) or now
    age_h = max(0.5, (captured - published).total_seconds() / 3600) if published else 24 * 30
    vph = views / age_h
    s = 10 * math.log10(views + 10) + 8 * math.log10(vph + 1)
    if item.get("signal") == "outlier":
        s += 12
    if item.get("important_event"):
        s += 10
    if STAR.search(item.get("title", "")):
        s += 5
    if item.get("source") == "vault":
        s -= 25  # evergreen fallback only
    elif published:
        s -= max(0.0, (now - published).total_seconds() / 3600) / 8  # one point per 8 hours of age at send time
    return round(s, 2)


def eligible(item: Dict[str, Any], now: datetime, posted: List[Dict[str, Any]], cfg: Dict[str, Any]) -> Optional[str]:
    """None if the video may be posted, else the reason it may not."""
    title = item.get("title", "")
    if str(item.get("language", "en")).split(",")[0].strip() not in cfg["languages"]:
        return "language"
    if not title or BLOCKED_TITLE.search(title):
        return "blocked title"
    if item.get("source") == "discovery":
        published = _utc(item.get("published_at"))
        if not published or (now - published) > timedelta(hours=cfg["max_age_hours"]):
            return "too old"
        if int(item.get("views") or 0) < cfg["min_views"]:
            return "too few views"
    if any(p["id"] == item["video_id"] for p in posted):
        return "already posted"
    key = game_key(title)
    cutoff = (now.date() - timedelta(days=cfg["same_game_days"])).isoformat()
    if key and any(game_key(p["title"]) == key and p["date"] >= cutoff for p in posted):
        return "same game already covered"
    mine = _tokens(title)
    for p in posted[-6:]:
        theirs = _tokens(p["title"])
        if mine and theirs and len(mine & theirs) / len(mine | theirs) >= 0.5:
            return "too close to a recent video"
    return None


def pick(day: date, slot_id: str, entries: List[Dict[str, Any]], report: Optional[Dict[str, Any]] = None,
         now: Optional[datetime] = None, check: Optional[Callable[[str], Dict[str, Any]]] = None,
         max_checks: int = 6) -> Optional[Dict[str, Any]]:
    """The best eligible video for this slot, confirmed live through oEmbed, or None."""
    now = now or queue.utcnow()
    check = check or verify  # looked up at call time so a patched verify() applies everywhere
    send_at = datetime(day.year, day.month, day.day, 12, tzinfo=timezone.utc)
    when = max(now, send_at - timedelta(hours=12))  # rank freshness for roughly when the slot goes out
    cfg = config()
    posted = _posted_videos(e for e in entries if e.get("id") != slot_id)
    recent_channels = [p["channel"].lower() for p in posted[-2:]]
    ranked = []
    for item in candidates(report, now):
        if eligible(item, when, posted, cfg):
            continue
        s = score(item, when)
        if item.get("channel", "").lower() in recent_channels:
            s -= 15
        ranked.append((s, -_rank(f"{slot_id}:{item['video_id']}"), item))
    ranked.sort(key=lambda row: (row[0], row[1]), reverse=True)
    seen = set()
    for s, _, item in ranked:
        if item["video_id"] in seen:
            continue
        seen.add(item["video_id"])
        if max_checks <= 0:
            break
        max_checks -= 1
        live = check(item["url"])
        if not live.get("ok"):
            continue
        return {**item, "channel": live["channel"], "oembed_title": live["title"], "score": s,
                "verified_at": live.get("checked_at") or queue.iso(now)}
    return None


# --- copy ------------------------------------------------------------------------------------------------------------------

def views_label(views: int) -> str:
    if views >= 1_000_000:
        return f"{views / 1_000_000:.1f}".rstrip("0").rstrip(".") + "M"
    if views >= 1_000:
        return f"{views // 1_000}K"
    return str(views)


def _age_phrase(hours: float) -> Optional[str]:
    if hours < 1:
        return None
    if hours < 20:
        return f"{int(hours)} hours" if int(hours) > 1 else "one hour"
    days = math.ceil(hours / 24)
    if days > 6:
        return None
    return {1: "one day", 2: "two days", 3: "three days", 4: "four days", 5: "five days", 6: "six days"}[days]


def _player_pair(title: str) -> Optional[str]:
    names = []
    for match in STAR.finditer(title):
        name = match.group(0).strip().title()
        name = {"Nepo": "Nepomniachtchi", "Mvl": "Vachier-Lagrave", "So": "Wesley So", "Wesley": "Wesley So",
                "Carlsen": "Magnus", "Nakamura": "Hikaru", "Alireza": "Firouzja"}.get(name, name)
        if name not in names:
            names.append(name)
    return " vs ".join(names[:2]) if len(names) >= 2 else (names[0] if names else None)


HOOKS = {
    "world_championship": [
        "World Championship{game}: the recap in one video",
        "{pair}{game_at}, explained in one video",
        "Missed the World Championship{game}? Start here",
        "World Championship{game}: {views_age_lower}",
    ],
    "funny": [
        "Not every chess moment is serious. {views_age}",
        "Not every chess video has to be serious",
        "{views_age}. Chess, but make it funny",
    ],
    "speed": [
        "Top players, almost no time on the clock",
        "Speed chess at the highest level, {channel}'s latest",
        "Could you keep up at this speed?",
    ],
    "opening": [
        "One opening idea, explained by {channel}",
        "An opening to try in your next blitz game",
        "Would you dare play this opening?",
    ],
    "star": [
        "{star} at the board, {views_age_lower}",
        "{views_age}: {star} is the reason",
        "{star} at the board, and {channel} has the video",
    ],
    "general": [
        "{channel} posted this and it is moving fast",
        "{views_age}. Chess players are watching this one",
        "Today's watch for chess players, from {channel}",
    ],
}
ANGLES = {
    "world_championship": "The title match is the one game everybody argues about. Watch the recap, then make your call.",
    "funny": "A short break from serious chess. Watch it first, then tell us below.",
    "speed": "At this speed, pattern recognition beats calculation. Watch how fast the decisions come.",
    "opening": "Watch the idea once, then try it in a casual game before you trust it with anything that matters.",
    "star": "Top-level chess from one of the channels chess players follow most.",
    "general": "Picked from this week's fastest-moving uploads on the chess channels we follow.",
}
QUESTIONS = {
    "world_championship": ["Who is playing the better chess so far?", "Who takes the title? Write your pick below.",
                           "What would you have played in that position?"],
    "funny": ["What is the funniest thing you have seen at a chess board?", "Has this ever happened to you?",
              "Rate it from 1 to 10 below."],
    "speed": ["What is your favourite time control: bullet, blitz or rapid?", "Do you play better fast or slow?",
              "How many seconds would you need for that move?"],
    "opening": ["Would you play this with White or Black?", "What is your go-to opening right now?",
                "Trap or solid chess? Tell us below."],
    "star": ["Who is your favourite top player right now?", "Agree with this take? Tell us below.",
             "Which top player would you most like to play once?"],
    "general": ["What did you think? Tell us below.", "Worth the watch? Tell us below.",
                "What should we share next?"],
}


def _fill(template: str, facts: Dict[str, str]) -> str:
    text = template.format(**facts)
    text = re.sub(r"\s{2,}", " ", text).strip()
    return text[0].upper() + text[1:] if text else text


def _usable(template: str, facts: Dict[str, str]) -> bool:
    needed = re.findall(r"{(\w+)}", template)
    return all(facts.get(name) for name in needed if name not in {"game", "game_at"})


def build_post(slot_id: str, video: Dict[str, Any], variant: int = 0) -> Dict[str, Any]:
    """A Telegram text post whose large link preview is the YouTube player. Facts come only from `video`."""
    title = video.get("oembed_title") or video.get("title", "")
    kind = kind_of(title)
    channel = video.get("channel") or "YouTube"
    views = int(video.get("views") or 0)
    published, captured = _utc(video.get("published_at")), _utc(video.get("captured_at"))
    age = _age_phrase((captured - published).total_seconds() / 3600) if published and captured else None
    game = GAME_NUMBER.search(title) if kind == "world_championship" else None
    pair = _player_pair(title)
    star = pair.split(" vs ")[0] if pair else None
    views_age = (f"{views_label(views)} views in {age}" if views >= 10_000 and age else
                 (f"{views_label(views)} views and counting" if views >= 10_000 else ""))
    facts = {
        "channel": channel, "game": f", Game {game.group(1)}" if game else "", "game_at": f", Game {game.group(1)}" if game else "",
        "pair": pair or "", "star": star or "", "views_age": views_age, "views_age_lower": views_age[:1].lower() + views_age[1:],
    }
    salt = _rank(f"{slot_id}:{video['video_id']}") + variant
    options = [t for t in HOOKS[kind] if _usable(t, facts)] or [t for t in HOOKS["general"] if _usable(t, facts)]
    reach = [t for t in options if "{views_age" in t]
    if views >= 200_000 and reach and salt % 3:  # big numbers are the hook two times in three
        options = reach
    hook = _fill(options[salt % len(options)], facts).rstrip(".")[:108].rstrip(" .,:")
    question = QUESTIONS[kind][salt % len(QUESTIONS[kind])]
    url = watch_url(video["video_id"])
    stats = f" · {views_label(views)} views" if views >= 1_000 else ""
    text = (
        f"<b>{html.escape(hook)}</b>\n\n"
        f"{html.escape(ANGLES[kind])}\n\n"
        f"💬 {html.escape(question)}\n\n"
        f"▶️ <a href=\"{html.escape(url, quote=True)}\">{html.escape(channel)} on YouTube</a>{stats}"
    )
    category = "Chess Culture" if kind in {"funny", "star"} else "Chess News"
    return {
        "id": slot_id, "kind": "telegram", "date": slot_id[:10], "category": category, "format": "video",
        "hook": hook, "cta": "play", "text": text, "status": "draft",
        "video_url": url, "video_button_label": "▶ Watch on YouTube",
        "link_preview": {"url": url, "prefer_large_media": True, "show_above_text": True},
        "video": {"id": video["video_id"], "title": title, "channel": channel, "views": views,
                  "views_at": video.get("captured_at"), "published_at": video.get("published_at"), "kind": kind,
                  "source": video.get("source"), "score": video.get("score"), "verified_at": video.get("verified_at")},
        "sources": [{"kind": "primary", "url": url}],
    }


# --- queue integration -----------------------------------------------------------------------------------------------------

def draft(day: date, slot_id: str, entries: List[Dict[str, Any]], report: Optional[Dict[str, Any]] = None,
          now: Optional[datetime] = None, check: Optional[Callable[[str], Dict[str, Any]]] = None) -> Optional[Dict[str, Any]]:
    chosen = pick(day, slot_id, entries, report, now, check)
    if not chosen:
        return None
    post = build_post(slot_id, chosen)
    post["video"]["picked_at"] = queue.iso(now or queue.utcnow())
    return post


def refresh_due(now: Optional[datetime] = None, entries: Optional[List[Dict[str, Any]]] = None,
                check: Optional[Callable[[str], Dict[str, Any]]] = None, qa_check: Optional[Callable] = None) -> List[str]:
    """Swap a video slot that goes out within `refresh_lead_hours` for a fresher, clearly better pick (once per slot).

    Batches are built a day or two ahead, so the video picked then can be stale by send time. The swapped draft drops
    its approval; the CMO review and the dispatch gate decide on it again like any other draft. Returns swapped ids."""
    from . import library  # local: library imports this module's neighbours
    now = now or queue.utcnow()
    lead = timedelta(hours=config()["refresh_lead_hours"])
    history = entries if entries is not None else library.history()
    swapped = []
    for entry in queue.all_entries("telegram", day=now.date().isoformat()):
        if entry.get("format") != "video" or entry.get("status") not in {"draft", "approved"}:
            continue
        meta = entry.get("video") or {}
        due = _utc(entry.get("scheduled_at"))
        if meta.get("refreshed") or not due or not (now < due <= now + lead):
            continue
        fresh = pick(now.date(), entry["id"], history, now=now, check=check)
        if not fresh or fresh["video_id"] == meta.get("id"):
            entry.setdefault("video", {})["refreshed"] = queue.iso(now)
            queue.save(entry)
            continue
        current_score = meta.get("score")
        if current_score is not None and fresh["score"] < float(current_score) + 8:
            entry["video"]["refreshed"] = queue.iso(now)
            queue.save(entry)
            continue
        post = build_post(entry["id"], fresh)
        post["video"].update(picked_at=queue.iso(now), refreshed=queue.iso(now), replaced=meta.get("id"))
        if qa_check:
            result = qa_check(post)
            if not result["passed"]:
                entry["video"]["refreshed"] = queue.iso(now)
                queue.save(entry)
                continue
            post["qa"] = {**result, "checked_at": queue.iso(now)}
        for key in ("scheduled_at",):
            post[key] = entry[key]
        queue.save(post)
        swapped.append(entry["id"])
    return swapped
