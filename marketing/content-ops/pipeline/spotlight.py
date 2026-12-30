"""Weekly brand spotlight: one true fact about Web3Chess, drawn with the Studio's big-number or phone layout.

Every fact restates a verifiable claim from knowledge/project_and_industry_canon.json (architecture, Free Coach and
Academy, puzzle checks). Nothing here mentions stakes or payouts, so the channel stays skill-first; the wager facts
belong to the match-rules posts, which carry the 18+ disclosure. Seven facts on a weekly slot make a 49-day cycle,
longer than the CMO's 45-day repeat window. Added 2026-11-27.
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any, Dict, List, Optional

FACTS: List[Dict[str, Any]] = [
    {
        "key": "zero-downloads",
        "hook": "Zero downloads between you and your next game",
        "body": "Web3Chess opens inside Telegram, or in any browser at web3chess.online. No app store and no install.\n\n"
                "Tap Play, pick a time control and make your first move.",
        "cta": "play",
        "creative": {"tag": "Play in Telegram", "headline": "OPEN THE CHAT\n*MAKE YOUR MOVE*",
                     "subhead": "Web3Chess runs inside Telegram and on the web", "stat": "0",
                     "stat_label": "app store downloads to start a game", "art": "clock",
                     "steps": ["Open the Mini App", "Choose how to play", "Make your first move"],
                     "footer": "Free Coach practice included"},
        "canon": "canon_web3chess_architecture",
    },
    {
        "key": "chat-is-a-board",
        "hook": "Your Telegram chat is already a chessboard",
        "body": "Open Web3Chess from any chat. Send a friend a challenge link, or warm up against the Free Coach first.\n\n"
                "Every move is validated and every clock is kept on our server, not in the app.",
        "cta": "play",
        "creative": {"tag": "Telegram Mini App", "headline": "YOUR CHAT\n*YOUR CHESS*",
                     "subhead": "Open the board without leaving Telegram", "art": "sculpture",
                     "steps": ["Open it from any chat", "Challenge a friend in one tap", "Server-checked moves and clocks"],
                     "footer": "No app store download · Free Coach practice"},
        "canon": "canon_web3chess_architecture",
    },
    {
        "key": "three-games-box",
        "hook": "Three practice games open a free Mystery Box",
        "body": "Play three qualifying games against the Free Coach and the Home challenge meter fills. The box holds XP, "
                "a 24-hour XP boost or a gold profile border.\n\nIt costs nothing. Just chess.",
        "cta": "mystery_box",
        "creative": {"tag": "Free practice", "headline": "PLAY THREE\n*OPEN THE BOX*",
                     "subhead": "Free Coach games count toward it", "stat": "3",
                     "stat_label": "practice games open a free Mystery Box", "art": "sculpture",
                     "steps": ["Play the Free Coach", "Fill the Home meter", "Open your box"],
                     "footer": "XP, a 24h XP boost or a gold profile border"},
        "canon": "canon_web3chess_free_coach_academy",
    },
    {
        "key": "free-coach",
        "hook": "Practise against the Free Coach before you play anyone",
        "body": "The Free Coach plays at the level you choose, and the Academy adds puzzles, opening traps and endgames. "
                "All of it is free.\n\nWarm up, then challenge a friend when you feel ready.",
        "cta": "play",
        "creative": {"tag": "Free Coach", "headline": "WARM UP\n*WITH THE COACH*",
                     "subhead": "Pick a level and play a free game", "art": "academy",
                     "steps": ["Choose a difficulty", "Play a full game", "Then try an Academy drill"],
                     "footer": "Free practice for every player"},
        "canon": "canon_web3chess_free_coach_academy",
    },
    {
        "key": "one-tap-challenge",
        "hook": "One tap sends a friend a chess challenge",
        "body": "Share a challenge link into any Telegram chat or DM. Your friend taps it and joins the game inside "
                "Telegram.\n\nNo app to install on either side.",
        "cta": "play",
        "creative": {"tag": "Friend duels", "headline": "SEND THE LINK\n*PLAY YOUR FRIEND*",
                     "subhead": "Works in any Telegram chat or DM", "stat": "1",
                     "stat_label": "tap to send a friend a challenge link", "art": "fair-play",
                     "steps": ["Open the Mini App", "Share a challenge link", "Play on one board"],
                     "footer": "Free to play · Works in any chat"},
        "canon": "canon_web3chess_architecture",
    },
    {
        "key": "server-clocks",
        "hook": "The clock runs on our server, not on your phone",
        "body": "Web3Chess keeps every game clock on the server and checks every move there too. Pausing the app or "
                "reconnecting cannot stretch your time.\n\nFair blitz, decided on the board.",
        "cta": "play",
        "creative": {"tag": "Fair play", "headline": "FAIR CLOCKS\n*EVERY GAME*",
                     "subhead": "Moves and time are checked on the server", "art": "clock",
                     "steps": ["Clocks kept on the server", "Every move validated", "Reconnects cannot add time"],
                     "footer": "Server-authoritative games"},
        "canon": "canon_web3chess_architecture",
    },
    {
        "key": "checked-puzzles",
        "hook": "Every puzzle we post is checked by two chess libraries first",
        "body": "Before a position reaches this channel, python-chess and chess.js both confirm it is legal and that the "
                "solution works.\n\nSolve the next one here, then play a free game.",
        "cta": "play",
        "creative": {"tag": "Daily puzzles", "headline": "EVERY PUZZLE\n*CHECKED TWICE*",
                     "subhead": "Legal position, working solution", "stat": "2",
                     "stat_label": "chess libraries check every puzzle we post", "art": "academy",
                     "steps": ["Legal position confirmed", "Solution verified", "Then it is posted"],
                     "footer": "Every position verified before it is posted"},
        "canon": "canon_web3chess_free_coach_academy",
    },
]


def pick(day: date, slot_id: str, entries: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """The fact that ran longest ago (never-run first), if it is outside the repeat window; otherwise None."""
    from . import library  # local: library imports this module's neighbours
    others = [e for e in entries if e.get("id") != slot_id or e.get("archived")]
    last_run: Dict[str, str] = {}
    for e in others:
        key = (e.get("spotlight") or {}).get("key")
        if key and e.get("status") in {"approved", "publishing", "published"}:
            last_run[key] = max(last_run.get(key, ""), e.get("date", ""))
    drafted = {(e.get("spotlight") or {}).get("key") for e in others
               if not e.get("archived") and e.get("date", "") >= day.isoformat()}
    cutoff = (day - timedelta(days=library.repeat_days())).isoformat()
    for fact in sorted(FACTS, key=lambda f: last_run.get(f["key"], "")):
        if fact["key"] in drafted or last_run.get(fact["key"], "") > cutoff:
            continue
        return fact
    return None


def build_post(slot_id: str, fact: Dict[str, Any]) -> Dict[str, Any]:
    creative = {"template": "product", "size": "square", "cta_label": _cta_label(fact["cta"]), **fact["creative"]}
    return {
        "id": slot_id,
        "kind": "telegram",
        "date": slot_id[:10],
        "category": "Product",
        "format": "product",
        "hook": fact["hook"],
        "cta": fact["cta"],
        "text": f"<b>{fact['hook']}</b>\n\n{fact['body']}",
        "status": "draft",
        "sources": [{"kind": "own", "url": "https://web3chess.online", "canon": fact["canon"]}],
        "spotlight": {"key": fact["key"], "canon": fact["canon"]},
        "creative": creative,
    }


def _cta_label(cta: str) -> str:
    from . import brand
    return brand.CTAS[cta][0]
