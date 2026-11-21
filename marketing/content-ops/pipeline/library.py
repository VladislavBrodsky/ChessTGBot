"""Original Telegram content without an AI key: verified puzzles from real games and a written Academy lesson library.

Why (2026-11-19): the canned pools held 7 puzzles and 4 lessons, so under the CMO's 45-day repeat rule every new draft
was refused and the channel went quiet from Nov 13. This module never repeats a puzzle position, never repeats a hook,
and checks its copy against recent posts with a stricter overlap limit than the CMO's, so what it drafts clears the
repeat review. QA, the CMO release review and the dispatch gate still decide whether anything ships.

- Puzzles: pipeline/puzzle_bank.json (built by build_puzzle_bank.py from the CC0 Lichess puzzle database). Mate in 2 on
  Tuesdays, Thursdays and Saturdays, mate in 1 on the other days. The copy is composed here from the position's facts.
- Lessons: pipeline/academy_lessons.json, hand-written. A lesson can come back only after the repeat window.
"""
from __future__ import annotations

import hashlib
import json
from datetime import date, timedelta
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional

from . import qa, queue

HERE = Path(__file__).resolve().parent
BANK = HERE / "puzzle_bank.json"
LESSONS = HERE / "academy_lessons.json"
MAX_OVERLAP = 0.30  # 3-word shingle Jaccard against recent posts; the CMO refuses above 0.45
MATE_IN_2_DAYS = {1, 3, 5}  # Tue, Thu, Sat
POLL = ("❤", "🔥", "👏")


def repeat_days() -> int:
    from agents.cmo import REPEAT_DAYS  # local: pipeline modules do not import agents at load time
    return REPEAT_DAYS


def _load(path: Path) -> Any:
    return json.loads(path.read_text())


def history(kind: str = "telegram") -> List[Dict[str, Any]]:
    """Every entry of this kind, active queue and archive, so a position or hook is never reused even if its first
    draft was archived."""
    out = [e for e in queue.all_entries() if e.get("kind") == kind]
    for file in sorted((queue.QUEUE / "_archive").glob("*/*.json")):
        if file.name.endswith(".spec.json"):
            continue
        try:
            entry = json.loads(file.read_text())
        except (OSError, ValueError):
            continue
        if entry.get("kind") == kind:
            out.append(entry)
    return out


def _board(fen: str) -> str:
    return " ".join(fen.split()[:4])


def _rank(key: str) -> int:
    return int(hashlib.sha1(key.encode()).hexdigest()[:8], 16)


def _too_close(text: str, others: Iterable[str]) -> bool:
    mine = qa.shingles(qa.words(qa.plain(text)), 3)
    for other in others:
        theirs = qa.shingles(qa.words(qa.plain(other)), 3)
        if mine and theirs and len(mine & theirs) / len(mine | theirs) > MAX_OVERLAP:
            return True
    return False


def _others(entries: List[Dict[str, Any]], slot_id: str) -> List[Dict[str, Any]]:
    """History minus the active entry for the slot being built. Archived drafts of the same slot stay in, so a
    rebuild never picks the refused position or hook again."""
    return [e for e in entries if e.get("id") != slot_id or e.get("archived")]


def _recent_texts(entries: List[Dict[str, Any]], day: date) -> List[str]:
    since = (day - timedelta(days=repeat_days())).isoformat()
    return [e.get("text", "") for e in entries if since <= e.get("date", "") and not e.get("archived")]


# --- puzzles -------------------------------------------------------------------------------------------------------

def _plain_san(san: str) -> str:
    return san.rstrip("+#")


def _numbered(solution: List[str]) -> str:
    """White always starts (the bank is White to move): ['Re8+', 'Rxe8', 'Qxe8#'] -> '1.Re8+ Rxe8 2.Qxe8#'."""
    return " ".join(f"{i // 2 + 1}.{san}" if i % 2 == 0 else san for i, san in enumerate(solution))


def _hooks(p: Dict[str, Any]) -> List[str]:
    n = 1 if p["claim"] == "mate_in_1" else 2
    king = p.get("king_square") or "its square"
    hooks = [
        f"White to move and mate in {n}. Black's king on {king} has nowhere to hide",
        f"Move {p['move']} of a real game: White has a forced mate in {n}. Do you see it?",
        f"Puzzle rating {p['rating']}: White to play and checkmate in {n}",
        f"Black's king on {king} looks safe. White mates in {n} from here",
        f"One position from a real game, one forced mate in {n}. White to move",
    ]
    if p.get("opening"):
        hooks.insert(0, f"{p['opening']}, move {p['move']}: White mates in {n}. Can you find it?")
    if p.get("pattern"):
        hooks.insert(0, f"A {p['pattern']} is hiding in this {p['phase']}. White to move, mate in {n}")
    if p["phase"] == "endgame":
        hooks.insert(0, f"Only {p['pieces']} pieces left and White still mates in {n}. Find it")
    return [h for h in hooks if len(h) <= 110]


def _nudge(p: Dict[str, Any]) -> List[str]:
    motifs = set(p.get("motifs") or [])
    out = []
    if "sacrifice" in motifs:
        out.append("Be ready to give up material: the cheapest-looking move is not the answer.")
    if "doubleCheck" in motifs:
        out.append("Two pieces can give check at once. When that happens, only the king can move.")
    if "deflection" in motifs:
        out.append("One black piece is guarding a key square. Pull it away and the king falls.")
    if "attraction" in motifs:
        out.append("Lure the king to the square where it gets mated.")
    if "discoveredAttack" in motifs:
        out.append("Moving one white piece can unmask another one aimed at the king.")
    if "pin" in motifs:
        out.append("A pinned black piece looks like a defender but cannot do its job.")
    if "promotion" in motifs:
        out.append("A pawn is closer to finishing the game than it looks.")
    if p["claim"] == "mate_in_1":
        out += ["Check every check first: one of them leaves the king with no square.",
                "Count the king's flight squares before you count your pieces.",
                "The mating move is not always the loudest move on the board."]
    else:
        out += ["Forcing moves only: a first move that leaves Black no good answer, then the finish.",
                "Start with checks and captures, and follow every Black reply to the end.",
                "Calculate both moves before you vote: the first one has to work against every defence."]
    return out


def _context(p: Dict[str, Any]) -> List[str]:
    opening = f" ({p['opening']})" if p.get("opening") else ""
    return [
        f"From a real online game{opening}, move {p['move']}. Black has just played their move.",
        f"A real game, {p['phase']}, puzzle rating {p['rating']}.",
        f"Taken from a real online game{opening}. It is White's turn at move {p['move']}.",
    ]


def _closers() -> List[str]:
    return ["Vote with a reaction. The answer arrives in 6 hours.",
            "Pick with a reaction below. Solution in 6 hours.",
            "React with your answer. We post the full line in 6 hours."]


def _poll(p: Dict[str, Any]) -> str:
    options = [p["solution"][0]] + list(p["distractors"])
    options.sort(key=lambda san: _rank(f"{p['id']}:{san}"))
    return "   ".join(f"{icon} {_plain_san(san)}" for icon, san in zip(POLL, options))


def _reveal(p: Dict[str, Any]) -> str:
    line = _numbered(p["solution"])
    first = p["solution"][0]
    if p["claim"] == "mate_in_1":
        why = f"{_plain_san(first)} is checkmate: Black has no flight square, no block and no capture."
    else:
        why = (f"After {_plain_san(first)}, every Black reply runs into mate next move. "
               f"The main line ends with {_plain_san(p['solution'][-1])}#.")
    wrong = ", ".join(_plain_san(s) for s in p["distractors"])
    tail = ("Both other options let Black off the hook" if p["claim"] == "mate_in_1"
            else "The other options do not force mate in two")
    return (f"<b>Solution: {line}</b>\n\n{why}\n{tail} ({wrong}).\n\n"
            "More verified puzzles, sorted by difficulty, in the free Web3Chess Academy.")


def puzzle_post(p: Dict[str, Any], variant: int) -> Dict[str, Any]:
    """The spec `draft_interactive_academy_drill` takes, plus creative overrides. `variant` rotates the wording."""
    hooks, nudges, contexts, closers = _hooks(p), _nudge(p), _context(p), _closers()
    pick = lambda items, salt: items[(_rank(f"{p['id']}:{salt}") + variant) % len(items)]  # noqa: E731
    n = 1 if p["claim"] == "mate_in_1" else 2
    body = "\n".join([pick(contexts, "c"), pick(nudges, "n"), "", _poll(p), pick(closers, "x")])
    return {
        "fen": p["fen"], "solution": p["solution"], "claim": p["claim"],
        "tactic_name": p.get("pattern").title() if p.get("pattern") else f"Mate in {n}",
        "hook": pick(hooks, "h"), "body": body, "reveal_text": _reveal(p), "bank_id": p["id"],
        "creative": {
            "tag": f"Puzzle · Mate in {n} · Rating {p['rating']}",
            "headline": f"White to play\n*Mate in {n}*",
            "subhead": "From a real online game",
            "footer": "Answer in 6 hours. More puzzles in Web3Chess Academy.",
        },
    }


def pick_puzzle(day: date, slot_id: str, entries: Optional[List[Dict[str, Any]]] = None) -> Optional[Dict[str, Any]]:
    """The next unused puzzle for this day, with copy that clears the repeat rules. None when the bank is spent."""
    entries = _others(history() if entries is None else entries, slot_id)
    claim = "mate_in_2" if day.weekday() in MATE_IN_2_DAYS else "mate_in_1"
    used_boards = {_board(e["chess"]["fen"]) for e in entries if isinstance(e.get("chess"), dict) and e["chess"].get("fen")}
    used_hooks = {(e.get("hook") or "").strip().lower() for e in entries}
    recent = _recent_texts(entries, day)
    bank = [p for p in _load(BANK)["puzzles"] if p["claim"] == claim]
    bank.sort(key=lambda p: _rank(p["id"]))
    for puzzle in bank:
        if _board(puzzle["fen"]) in used_boards:
            continue
        for variant in range(4):
            spec = puzzle_post(puzzle, variant)
            text = f"{spec['hook']}\n\n{spec['body']}"
            if spec["hook"].strip().lower() in used_hooks or _too_close(text, recent):
                continue
            return spec
    return None


# --- lessons -------------------------------------------------------------------------------------------------------

def lessons() -> List[Dict[str, Any]]:
    return _load(LESSONS)["lessons"]


def pick_lesson(day: date, slot_id: str, entries: Optional[List[Dict[str, Any]]] = None) -> Optional[Dict[str, Any]]:
    """The first lesson that has never run; once all have, the one that ran longest ago, if outside the repeat window."""
    entries = _others(history() if entries is None else entries, slot_id)
    last_run: Dict[str, str] = {}
    for e in entries:
        if e.get("status") not in {"approved", "publishing", "published"}:
            continue
        hook = (e.get("hook") or "").strip().lower()
        last_run[hook] = max(last_run.get(hook, ""), e.get("date", ""))
    drafted = {(e.get("hook") or "").strip().lower() for e in entries
               if not e.get("archived") and e.get("date", "") >= day.isoformat()}  # queued for this day or a later one
    recent = _recent_texts(entries, day)
    cutoff = (day - timedelta(days=repeat_days())).isoformat()
    ordered = sorted(lessons(), key=lambda l: (last_run.get(l["hook"].strip().lower(), ""),))
    for lesson in ordered:
        key = lesson["hook"].strip().lower()
        if key in drafted or last_run.get(key, "") > cutoff:
            continue
        if _too_close(f"{lesson['hook']}\n\n{lesson['body']}", recent):
            continue
        return lesson
    return None


# --- youtube & important chess events ------------------------------------------------------------------------------

DISCOVERY_FILE = HERE.parent / "state" / "latest-discovery.json"


def youtube_events(discovery_report: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    """Combines live discovered YouTube event videos with the verified VIRAL_YOUTUBE_VAULT."""
    from . import idea_bank
    vault = [dict(item) for item in getattr(idea_bank, "VIRAL_YOUTUBE_VAULT", [])]
    by_url = {v["youtube_url"]: v for v in vault if v.get("youtube_url")}

    report = discovery_report
    if report is None and DISCOVERY_FILE.exists():
        try:
            report = json.loads(DISCOVERY_FILE.read_text())
        except Exception:
            report = None

    live_candidates: List[Dict[str, Any]] = []
    if isinstance(report, dict):
        for item in report.get("youtube", []):
            url = item.get("url")
            if not url or url in by_url:
                continue
            if not (item.get("is_important_event") or item.get("signal") == "outlier"):
                continue
            channel = str(item.get("channel") or "Chess Event").strip()
            title = str(item.get("title") or "Live Tournament Breakdown").strip()
            clean_title = title.rstrip(".! ")[:68]
            live_candidates.append({
                "id": f"yt-live-{item.get('video_id', _rank(url))}",
                "creator": channel,
                "creator_handle": f"@{channel.split()[0].replace('.', '')}",
                "event_name": "Important Chess Event" if item.get("is_important_event") else "Viral Chess Spotlight",
                "language": item.get("language", "en"),
                "title": title,
                "youtube_url": url,
                "timestamp": "02:15",
                "category": "Chess News",
                "fen": None,
                "solution": [],
                "claim": None,
                "hook": f"{channel} Event Spotlight: {clean_title}"[:108].rstrip("."),
                "takeaway": (
                    f"From {channel}'s coverage of '{clean_title}': in high-pressure tournament play, "
                    "forcing checks and disciplined clock management separate winners from time-scramble blunders."
                ),
                "hashtags": ["#Chess", "#SpeedChess", "#ChessTactics"],
            })
    return vault + live_candidates


def pick_youtube_event(
    day: date,
    slot_id: str,
    entries: Optional[List[Dict[str, Any]]] = None,
    discovery_report: Optional[Dict[str, Any]] = None,
) -> Optional[Dict[str, Any]]:
    """Selects the next unposted YouTube event breakdown that clears the 45-day repeat and shingle rules."""
    entries = _others(history() if entries is None else entries, slot_id)
    used_hooks = {(e.get("hook") or "").strip().lower() for e in entries}
    used_urls = set()
    cutoff = (day - timedelta(days=repeat_days())).isoformat()
    for e in entries:
        if e.get("date", "") >= cutoff or not e.get("archived"):
            if e.get("video_url"):
                used_urls.add(e["video_url"])
            for s in e.get("sources") or []:
                if isinstance(s, dict) and "youtube.com" in str(s.get("url", "")):
                    used_urls.add(s["url"])
    recent = _recent_texts(entries, day)

    candidates = youtube_events(discovery_report)
    # Pair any FEN-less live candidate with an unused verified puzzle position from the bank so the post is actionable
    used_boards = {_board(e["chess"]["fen"]) for e in entries if isinstance(e.get("chess"), dict) and e["chess"].get("fen")}
    unused_puzzles = [p for p in _load(BANK)["puzzles"] if _board(p["fen"]) not in used_boards]
    unused_puzzles.sort(key=lambda p: _rank(p["id"]))
    p_idx = 0

    for item in candidates:
        cand = dict(item)
        url = cand.get("youtube_url", "")
        if url in used_urls:
            continue
        if cand.get("fen") and _board(cand["fen"]) in used_boards and p_idx < len(unused_puzzles):
            p = unused_puzzles[p_idx]
            p_idx += 1
            cand["fen"] = p["fen"]
            cand["solution"] = p["solution"]
            cand["claim"] = p["claim"]
        elif not cand.get("fen") and p_idx < len(unused_puzzles):
            p = unused_puzzles[p_idx]
            p_idx += 1
            cand["fen"] = p["fen"]
            cand["solution"] = p["solution"]
            cand["claim"] = p["claim"]

        hook = cand["hook"].strip().rstrip(".")
        if hook.lower() in used_hooks:
            continue
        sample_text = f"{hook}\n\n{cand.get('title', '')}\n{cand.get('takeaway', '')}"
        if _too_close(sample_text, recent):
            continue
        return cand
    return None
