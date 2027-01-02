"""Web3Chess YouTube Shorts & Reels Generator (1080x1920, 30 fps, neural voice-over, synced subtitles, beat).

Follows Web3Chess Obsidian / Ink Brand System (`BRAND_DESIGN_SYSTEM.md`, `CANVAS_STYLE_GUIDE.md`):
- Pure #000000 void canvas with subtle tactile grain and restrained #D1FFCA mint accent
- Official CHESS — Play-to-Earn inverse vector wordmark (`website/public/brand/w3chess-logo-inverse.svg`)
- Barlow Condensed Bold 700 display headlines + Onest variable body typography
- Cburnett Staunton vector pieces (`marketing/templates/tg/pieces.json`) with smooth piece-slide animations
- Dual-Action CTA bar (`#121212` container + `#D1FFCA` URL pill) + single-line compliance note
- Edge Neural TTS (`en-US-AndrewMultilingualNeural`) with millisecond WordBoundary subtitles & -14 LUFS mastering
"""
from __future__ import annotations

import base64
import json
import logging
import math
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote

import chess
from playwright.sync_api import sync_playwright

from . import audio_studio, chesscheck, idea_bank

logger = logging.getLogger("shorts_renderer")

WIDTH = 1080
HEIGHT = 1920
FPS = 30
CRF = 16
JPEG_QUALITY = 92

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PIECES_FILE = ROOT / "marketing" / "templates" / "tg" / "pieces.json"
BRAND_DIR = ROOT / "website" / "public" / "brand"
FONTS_DIR = ROOT / "website" / "public" / "fonts"
STATE_SHORTS = HERE.parent / "state" / "shorts"
AUDIO_CACHE = HERE.parent / "state" / "audio-cache"

NOISE_SVG = quote(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">'
    '<filter id="n" x="0" y="0" width="100%" height="100%">'
    '<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/>'
    '<feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 0"/>'
    '</filter><rect width="240" height="240" filter="url(#n)"/></svg>'
)

_PIECE_SPOKEN = {
    "K": "King",
    "Q": "Queen",
    "R": "Rook",
    "B": "Bishop",
    "N": "Knight",
}


def san_to_spoken(san: str) -> str:
    """Converts algebraic notation (e.g. 'Qxe8+', 'exf8=R#', 'O-O-O') into natural spoken English for TTS."""
    raw = re.sub(r"[!?]+$", "", (san or "").strip())
    suffix = ""
    if raw.endswith("#"):
        suffix = ", checkmate"
        raw = raw[:-1]
    elif raw.endswith("+"):
        suffix = ", check"
        raw = raw[:-1]

    if raw in ("O-O", "0-0"):
        return f"castles kingside{suffix}"
    if raw in ("O-O-O", "0-0-0"):
        return f"castles queenside{suffix}"

    promo = ""
    if "=" in raw:
        raw, p_char = raw.split("=", 1)
        promo = f", promoting to a {_PIECE_SPOKEN.get(p_char[:1].upper(), 'Queen')}"

    m = re.match(r"^([KQRBN])?([a-h]?[1-8]?)(x?)([a-h][1-8])$", raw)
    if not m:
        return f"{raw}{promo}{suffix}"

    piece_ch, disamb, cap, target = m.groups()
    if piece_ch:
        p_name = _PIECE_SPOKEN[piece_ch]
        origin = f" from {disamb}" if disamb else ""
        action = "takes" if cap else "to"
        return f"{p_name}{origin} {action} {target}{promo}{suffix}"
    if cap:
        origin = disamb or "pawn"
        return f"{origin} takes {target}{promo}{suffix}"
    return f"pawn to {target}{promo}{suffix}"


def _truncate_words(text: str, limit: int = 68) -> str:
    """Truncates text cleanly on a word boundary without cutting words in half."""
    clean = re.sub(r"\s+", " ", (text or "")).strip()
    if len(clean) <= limit:
        return clean
    cut = clean[:limit].rsplit(" ", 1)[0].rstrip(" ,;:-—")
    return f"{cut}…" if cut else clean[:limit]


def _clean_tts_prose(text: str) -> str:
    """Normalizes chess shorthand inside lesson prose so neural TTS speaks cleanly."""
    out = re.sub(r"(\d+)\.\.\.\s*", "move \\1, ", text or "")
    out = re.sub(r"\.\.\.", "", out)
    out = out.replace("!!", "").replace("?!", "").replace("!?", "")
    out = re.sub(r"\b([a-h][1-8])-(king|queen|rook|bishop|knight|pawn)\b", r"\1 \2", out, flags=re.I)
    def _sub_san(m: re.Match) -> str:
        tok = m.group(0)
        if tok in ("In", "Be", "No", "Ng", "Na"):
            return tok
        return san_to_spoken(tok)
    out = re.sub(
        r"\b(?:O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h]x[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][1-8]=[QRBN][+#]?|[a-h][1-8][+#])(?=\s|$|[.,;:!?)])",
        _sub_san,
        out,
    )
    return re.sub(r"\s+", " ", out).strip()


def build_seo_description_and_tags(
    hook_summary: str,
    move_line: str,
    theme: str,
    extra_tags: Optional[List[str]] = None,
    intent: str = "play",
    comment_prompt: Optional[str] = None,
) -> Tuple[str, List[str]]:
    """Builds a link-free, VidIQ-aligned SEO viral YouTube Shorts description & tags using keywords-150.json."""
    kw_file = HERE.parent / "keywords-150.json"
    organic_terms: List[str] = []
    if kw_file.exists():
        try:
            clusters = json.loads(kw_file.read_text(encoding="utf-8")).get("clusters", [])
            for cl in clusters:
                if cl.get("name") in ("Telegram chess", "Blitz improvement"):
                    organic_terms.extend(cl.get("queries", [])[:4])
        except Exception:
            pass

    if not organic_terms:
        organic_terms = [
            "play chess on Telegram",
            "Telegram chess game",
            "how to get better at blitz chess",
            "how to think faster in chess",
        ]

    default_prompts = {
        "guess_elo": "Drop your Elo guess in the comments BEFORE the reveal!",
        "trap": "Did you spot this trap before the reveal? Comment below!",
        "free_coach": "Would you find this against Free Coach? Comment your first move!",
        "academy_stages": "Which move did you calculate first? Comment below!",
        "friend_duel": "Tag a friend who would fall for this in 8 moves!",
        "stockfish_review": "Did you catch the winning sacrifice before Stockfish? Comment below!",
        "academy": "Comment your move 1 before watching the reveal!",
        "play": "Could you spot this under 3-minute blitz pressure? Comment move 1!",
    }
    cta_lines = {
        "free_coach": "Warm up unlimited free games vs Free Coach (Easy, Medium, Hard) in @chess_matbot on Telegram — link in the channel bio",
        "academy_stages": "Train 100 structured tactical levels (Levels 1-10 free) in @chess_matbot on Telegram — link in the channel bio",
        "friend_duel": "Send a 1-tap friend duel inside Telegram via @chess_matbot with zero install — link in the channel bio",
        "stockfish_review": "Review every game free with Stockfish post-game analysis in @chess_matbot on Telegram — link in the channel bio",
        "academy": "Train 100 tactical levels (first 10 free) inside @chess_matbot on Telegram — link in the channel bio",
        "play": "Challenge real players in fast 60s bullet & 3+2 blitz inside @chess_matbot on Telegram — link in the channel bio",
    }
    prompt_line = comment_prompt or default_prompts.get(intent, default_prompts["play"])
    cta_line = cta_lines.get(intent, cta_lines["play"])

    description = (
        f"{hook_summary}\n\n"
        f"{prompt_line}\n"
        f"Winning line: {move_line}\n\n"
        f"{cta_line}\n"
        "Subscribe for daily chess traps, tactics & Guess the ELO Shorts.\n\n"
        f"Pattern: {theme} · Practice calculation, avoid blunders in blitz chess, and learn how to think faster in chess.\n\n"
        "#Shorts #Chess #ChessTactics #BlitzChess #Checkmate #Web3Chess #TelegramChess"
    )

    base_tags = [
        "chess",
        "shorts",
        "chess moves",
        "chess tricks",
        "chess strategy",
        "chess shorts",
        "chess blitz",
        "chess traps",
        "chess tactics",
        "chess puzzle",
        "checkmate",
        theme.lower(),
        "play chess on telegram",
        "web3chess",
    ]
    seen = set()
    tags: List[str] = []
    try:
        from . import vidiq_brain
        brain_terms = vidiq_brain.query_vidiq_keywords(theme, limit=5)
    except Exception:
        brain_terms = []
    for t in [*(extra_tags or []), *base_tags, *brain_terms, *organic_terms]:
        clean = str(t).strip()
        if clean and clean.lower() not in seen:
            seen.add(clean.lower())
            tags.append(clean)
    return description, tags


def _load_brand_assets() -> Dict[str, Any]:
    """Loads official Web3Chess fonts, wordmark SVG, and Staunton piece SVGs."""
    pieces: Dict[str, str] = {}
    if PIECES_FILE.exists():
        pieces = json.loads(PIECES_FILE.read_text(encoding="utf-8"))

    logo_svg = ""
    logo_file = BRAND_DIR / "w3chess-logo-inverse.svg"
    if logo_file.exists():
        logo_svg = logo_file.read_text(encoding="utf-8").replace(
            "<svg ", '<svg class="brand-logo" role="img" aria-label="Web3Chess" '
        )

    font_css = ""
    barlow = FONTS_DIR / "barlow-condensed-bold.woff2"
    onest = FONTS_DIR / "onest-variable.woff2"
    if barlow.exists():
        b64_b = base64.b64encode(barlow.read_bytes()).decode("ascii")
        font_css += f'@font-face{{font-family:"W3 Display";font-weight:700;font-style:normal;src:url(data:font/woff2;base64,{b64_b}) format("woff2");}}\n'
    if onest.exists():
        b64_o = base64.b64encode(onest.read_bytes()).decode("ascii")
        font_css += f'@font-face{{font-family:"W3 Body";font-weight:400 700;font-style:normal;src:url(data:font/woff2;base64,{b64_o}) format("woff2");}}\n'

    return {"pieces": pieces, "logo_svg": logo_svg, "font_css": font_css}


def _load_ugc_avatars() -> Dict[str, str]:
    """Loads UGC streamer webcam portraits as base64 data URIs if present."""
    avatar_dir = HERE.parent / "assets" / "ugc-avatars"
    out: Dict[str, str] = {"white": "", "black": ""}
    for key in ("white", "black"):
        for ext, mime in (("jpg", "image/jpeg"), ("jpeg", "image/jpeg"), ("png", "image/png")):
            p = avatar_dir / f"streamer_{key}.{ext}"
            if p.exists():
                b64 = base64.b64encode(p.read_bytes()).decode("ascii")
                out[key] = f"data:{mime};base64,{b64}"
                break
    return out


def _board_pieces_payload(fen: str, flip: bool = False) -> List[Dict[str, Any]]:
    """Extracts piece list [{key, sq, file, rank}] from a FEN string."""
    board = chess.Board(fen)
    out: List[Dict[str, Any]] = []
    for sq in chess.SQUARES:
        piece = board.piece_at(sq)
        if not piece:
            continue
        color_prefix = "w" if piece.color == chess.WHITE else "b"
        key = f"{color_prefix}{piece.symbol().upper()}"
        file_idx = chess.square_file(sq)
        rank_idx = 7 - chess.square_rank(sq)
        if flip:
            file_idx = 7 - file_idx
            rank_idx = 7 - rank_idx
        out.append({
            "key": key,
            "sq": chess.square_name(sq),
            "file": file_idx,
            "rank": rank_idx,
        })
    return out


def build_morphy_opera_script() -> Dict[str, Any]:
    """Builds a verified, high-retention script for Morphy's 1858 Opera Game Queen Sacrifice."""
    idea = next(i for i in idea_bank.IDEAS if i["id"] == "morphy-opera-finish")
    fen0 = idea_bank.position(idea)
    errs = chesscheck.verify_puzzle(fen0, idea["solution"], idea["claim"])
    if errs:
        raise ValueError(f"Chess verification failed: {errs}")

    board = chess.Board(fen0)
    steps = []
    for san in idea["solution"]:
        move = board.parse_san(san)
        from_sq = chess.square_name(move.from_square)
        to_sq = chess.square_name(move.to_square)
        board.push(move)
        steps.append({
            "san": san,
            "from": from_sq,
            "to": to_sq,
            "fen": board.fen(),
            "is_check": board.is_check(),
            "is_mate": board.is_checkmate(),
        })

    scenes = [
        {
            "id": "hook",
            "kind": "hook",
            "badge": "PARIS OPERA HOUSE · 1858",
            "headline": "MORPHY'S QUEEN",
            "accent": "SACRIFICE",
            "sub": "White to move · Mate in 3",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:47",
            "fen": fen0,
            "arrow": None,
            "highlight": [],
            "eval_pct": 68,
            "eval_label": "+3.4",
            "move_badge": "WHITE TO MOVE",
            "narration": "In 1858 at the Paris Opera, Paul Morphy found a mate in three that stunned the world.",
            "min_duration": 4.2,
        },
        {
            "id": "bishop_sac",
            "kind": "move",
            "badge": "STEP 1 · REMOVE THE DEFENDER",
            "headline": "SACRIFICE THE BISHOP",
            "accent": "14. Bxd7+",
            "sub": "Check! Forces the Knight to recapture on d7",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:41",
            "fen": steps[0]["fen"],
            "arrow": [steps[0]["from"], steps[0]["to"]],
            "move_anim": [steps[0]["from"], steps[0]["to"]],
            "highlight": [steps[0]["from"], steps[0]["to"]],
            "check_sq": "e8",
            "eval_pct": 84,
            "eval_label": "M3",
            "move_badge": "14. Bxd7+",
            "narration": "First, Bishop takes d7, check!",
            "min_duration": 2.4,
        },
        {
            "id": "knight_recapture",
            "kind": "move",
            "badge": "FORCED REPLY",
            "headline": "PIN THE KNIGHT",
            "accent": "14...Nxd7",
            "sub": "Knight pinned to the King on e8",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:40",
            "fen": steps[1]["fen"],
            "arrow": [steps[1]["from"], steps[1]["to"]],
            "move_anim": [steps[1]["from"], steps[1]["to"]],
            "highlight": [steps[1]["from"], steps[1]["to"]],
            "eval_pct": 86,
            "eval_label": "M2",
            "move_badge": "14...Nxd7",
            "narration": "Black is forced to recapture with the Knight, keeping it pinned to the King.",
            "min_duration": 2.6,
        },
        {
            "id": "queen_sac",
            "kind": "move",
            "badge": "STEP 2 · THE BRILLIANCY",
            "headline": "GIVE AWAY THE QUEEN",
            "accent": "16. Qb8+!!",
            "sub": "Forced capture · Opens the d-file for Rook mate",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:36",
            "fen": steps[2]["fen"],
            "arrow": [steps[2]["from"], steps[2]["to"]],
            "move_anim": [steps[2]["from"], steps[2]["to"]],
            "highlight": [steps[2]["from"], steps[2]["to"]],
            "check_sq": "e8",
            "eval_pct": 95,
            "eval_label": "M2",
            "move_badge": "16. Qb8+!!",
            "narration": "Now the shock move: Queen to b8, check! Black is forced to capture.",
            "min_duration": 3.8,
        },
        {
            "id": "knight_takes",
            "kind": "move",
            "badge": "FORCED REPLY",
            "headline": "BLACK TAKES THE BAIT",
            "accent": "16...Nxb8",
            "sub": "The d7 defender is lured off the open d-file",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:35",
            "fen": steps[3]["fen"],
            "arrow": [steps[3]["from"], steps[3]["to"]],
            "move_anim": [steps[3]["from"], steps[3]["to"]],
            "highlight": [steps[3]["from"], steps[3]["to"]],
            "eval_pct": 98,
            "eval_label": "M1",
            "move_badge": "16...Nxb8",
            "narration": "Black plays Knight takes b8, leaving the d-file wide open.",
            "min_duration": 2.4,
        },
        {
            "id": "checkmate",
            "kind": "mate",
            "badge": "STEP 3 · CHECKMATE",
            "headline": "BACK-RANK FINISH",
            "accent": "17. Rd8#",
            "sub": "Total piece coordination · Game over",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:34",
            "fen": steps[4]["fen"],
            "arrow": [steps[4]["from"], steps[4]["to"]],
            "move_anim": [steps[4]["from"], steps[4]["to"]],
            "highlight": [steps[4]["from"], steps[4]["to"]],
            "check_sq": "e8",
            "eval_pct": 100,
            "eval_label": "#",
            "move_badge": "17. Rd8# · CHECKMATE",
            "narration": "And Rook to d8 delivers an unstoppable back-rank checkmate.",
            "min_duration": 4.0,
        },
        {
            "id": "cta",
            "kind": "cta",
            "badge": "SUBSCRIBE · WEB3CHESS ACADEMY",
            "headline": "TRAIN 100 LEVELS",
            "accent": "FREE IN ACADEMY",
            "sub": "web3chess.online/academy · @chess_matbot",
            "top_player": "Duke of Brunswick",
            "bottom_player": "Paul Morphy",
            "clock": "02:34",
            "fen": steps[4]["fen"],
            "arrow": [steps[4]["from"], steps[4]["to"]],
            "highlight": [steps[4]["from"], steps[4]["to"]],
            "check_sq": "e8",
            "eval_pct": 100,
            "eval_label": "#",
            "move_badge": "@CHESS_MATBOT",
            "narration": "Subscribe for daily tactics, and master one hundred tactical levels with levels one through ten free. Visit web3chess dot online slash academy, or search chess underscore matbot on Telegram.",
            "min_duration": 4.2,
        },
    ]

    desc, tags = build_seo_description_and_tags(
        hook_summary="Paul Morphy's 1858 Paris Opera Queen Sacrifice — one of the cleanest mate-in-3 patterns in chess history.",
        move_line="14.Bxd7+ Nxd7 16.Qb8+!! Nxb8 17.Rd8#",
        theme="Queen Sacrifice",
        extra_tags=["paul morphy", "opera game", "queen sacrifice", "chess brilliancy"],
        intent="academy",
    )

    return {
        "id": "morphy-opera-queen-sac",
        "title": "The 1858 Queen Sacrifice Every Chess Player Should Know",
        "description": desc,
        "tags": tags,
        "canvas_style": select_canvas_style(idea),
        "scenes": scenes,
    }


CANVAS_ARCHETYPES: Dict[str, Dict[str, str]] = {
    "tactical-clash": {
        "category": "Tactics",
        "accent": "#D1FFCA",
        "glow": "rgba(209, 255, 202, 0.08)",
        "border": "rgba(209, 255, 202, 0.28)",
        "orator_style": "High-energy tactical breakdown",
    },
    "trap-alert": {
        "category": "Openings",
        "accent": "#F59E0B",
        "glow": "rgba(245, 158, 11, 0.08)",
        "border": "rgba(245, 158, 11, 0.30)",
        "orator_style": "Urgent trap warning & punishment",
    },
    "immortal-cinema": {
        "category": "History",
        "accent": "#FBBF24",
        "glow": "rgba(251, 191, 36, 0.08)",
        "border": "rgba(251, 191, 36, 0.28)",
        "orator_style": "Documentary chess storytelling",
    },
    "psych-clock": {
        "category": "Psychology",
        "accent": "#FB7185",
        "glow": "rgba(251, 113, 133, 0.09)",
        "border": "rgba(251, 113, 133, 0.32)",
        "orator_style": "High-pressure blitz psychology",
    },
    "endgame-master": {
        "category": "Endgame",
        "accent": "#38BDF8",
        "glow": "rgba(56, 189, 248, 0.08)",
        "border": "rgba(56, 189, 248, 0.28)",
        "orator_style": "Surgical endgame precision",
    },
    "ugc-live-arena": {
        "category": "Product",
        "accent": "#D1FFCA",
        "glow": "rgba(209, 255, 202, 0.11)",
        "border": "rgba(209, 255, 202, 0.36)",
        "orator_style": "Live streamer arena hype",
    },
    "debate-poll": {
        "category": "Chess Debate",
        "accent": "#A78BFA",
        "glow": "rgba(167, 139, 250, 0.09)",
        "border": "rgba(167, 139, 250, 0.30)",
        "orator_style": "Provocative comment-bait debate",
    },
}

_SPOTLIGHT_MODES = (
    "50% 18%",   # top-center spotlight
    "50% 52%",   # board-halo spotlight
    "24% 32%",   # split-diagonal spotlight
)
_FRAME_MODES = ("glass-sharp", "mint-rim", "cinema-depth")
_HEADER_MODES = ("impact-stack", "editorial-tight")


def list_canvas_catalog() -> List[Dict[str, Any]]:
    """Returns all 7 archetypes x 18 variants = 126 styled canvas presets."""
    catalog: List[Dict[str, Any]] = []
    for arch_id, meta in CANVAS_ARCHETYPES.items():
        v_num = 1
        for spot in _SPOTLIGHT_MODES:
            for frame in _FRAME_MODES:
                for hdr in _HEADER_MODES:
                    catalog.append({
                        "archetype": arch_id,
                        "variant_id": f"{arch_id}-v{v_num:02d}",
                        "category": meta["category"],
                        "accent": meta["accent"],
                        "glow": meta["glow"],
                        "border": meta["border"],
                        "spotlight": spot,
                        "frame": frame,
                        "header_mode": hdr,
                    })
                    v_num += 1
    return catalog


def select_canvas_style(idea: Dict[str, Any], variant_idx: Optional[int] = None) -> Dict[str, Any]:
    """Selects the matching canvas archetype & variant (1..18) for any idea."""
    cat = str(idea.get("category") or ("Openings" if idea.get("kind") == "trap" else "Tactics"))
    arch_id = next((k for k, v in CANVAS_ARCHETYPES.items() if v["category"] == cat), "tactical-clash")
    variants = [c for c in list_canvas_catalog() if c["archetype"] == arch_id]
    if variant_idx is None:
        idx = sum(ord(ch) for ch in str(idea.get("id") or "x")) % len(variants)
    else:
        idx = int(variant_idx) % len(variants)
    return variants[idx]


def next_unposted_idea_id(
    exclude_ids: Optional[set] = None,
    recent_ids: Optional[List[str]] = None,
    model: Optional[Dict[str, Any]] = None,
) -> str:
    """Picks the next verified idea: unrendered first, ranked by analytics-learned theme performance.

    `recent_ids` (oldest to newest) drives the diversity penalty; `model` overrides the live analytics model
    (tests pass one explicitly). With no usable analytics the ranking reduces to the curated priority order.
    """
    from . import theme_weights

    excluded = set(exclude_ids or set())
    priority = [
        "product-free-coach-drill",
        "product-academy-5-stages",
        "product-friend-duel-1tap",
        "product-stockfish-review",
        "guess-elo-philidor-m3",
        "italian-kiddie-f7-trap",
        "guess-elo-black-smother-m3",
        "petroff-queen-loss-trap",
        "french-milner-barry-trap",
        "scramble-5s-black-anastasia",
        "morphy-opera-finish",
        "double-check-smother",
        "history-anderssen-1851",
        "legals-mate",
        "anastasia-mate",
        "kasparov-immortal-rxd4",
        "smothered-queen-sac-mate2",
        "history-capablanca-1914",
        "back-rank-deflection",
        "story-opening-stafford-full",
    ]
    available = {
        i["id"]: i
        for i in idea_bank.IDEAS
        if (
            (i.get("kind") == "puzzle" and i.get("claim") != "line_legal" and idea_bank.is_publishable_puzzle(i))
            or (i.get("kind") == "puzzle" and i.get("claim") == "line_legal")
            or (i.get("kind") == "time_scramble" and i.get("claim") != "mate_in_1" and len(i.get("solution") or []) >= 3)
            or (i.get("kind") in ("trap", "guess_elo") and (i.get("solution") or i.get("setup")))
        )
    }
    # Curated priority order first, then the rest of the bank; this order is the tiebreak for equal scores.
    ordered = [pid for pid in priority if pid in available] + [pid for pid in available if pid not in priority]
    eligible = [pid for pid in ordered if pid not in excluded]
    fresh = [pid for pid in eligible if not (STATE_SHORTS / pid / "manifest.json").exists()]
    pool = fresh or eligible
    if pool:
        live_model = model if model is not None else theme_weights.current_model()
        return theme_weights.rank_candidates(pool, live_model, recent_ids)[0]
    for pid in available:
        return pid
    return "morphy-opera-finish"


VIRAL_HOOKS: Dict[str, Dict[str, str]] = {
    "legals-mate": {
        "title": "The Deadliest Queen Sacrifice Trap in Chess",
        "eyebrow": "OPENING TRAP · LEGAL'S MATE",
        "headline": "NEVER TAKE THE",
        "accent": "FREE QUEEN",
        "narration_hook": "Black just grabbed a free Queen, and walked straight into a forced mate in two.",
    },
    "anastasia-mate": {
        "title": "The Rook Sacrifice That Traps the King in 2 Moves",
        "eyebrow": "TACTICAL PATTERN · ANASTASIA'S MATE",
        "headline": "SACRIFICE THE ROOK",
        "accent": "SEAL THE KING",
        "narration_hook": "White to move. One Knight seals the escape squares, setting up a brutal Rook sacrifice.",
    },
    "kasparov-immortal-rxd4": {
        "title": "Garry Kasparov's Most Insane Rook Sacrifice (1999)",
        "eyebrow": "WIJK AAN ZEE · 1999",
        "headline": "KASPAROV'S IMMORTAL",
        "accent": "24. Rxd4!!",
        "narration_hook": "In 1999, Garry Kasparov played a Rook sacrifice that launched the greatest king hunt in chess history.",
    },
    "kramnik-blunder-mate": {
        "title": "A World Champion Missed THIS Mate in 1",
        "eyebrow": "WORLD CHAMPIONSHIP · 2006",
        "headline": "A WORLD CHAMPION",
        "accent": "MISSED MATE IN 1",
        "narration_hook": "In 2006, World Champion Vladimir Kramnik missed this mate in one. Can you spot it in three seconds?",
    },
    "smothered-mate": {
        "title": "GENIUS Smothered Mate Every Chess Player Misses",
        "eyebrow": "CLASSIC TACTIC · SMOTHERED MATE",
        "headline": "GENIUS",
        "accent": "SMOTHERED MATE",
        "narration_hook": "The Black King is trapped by its own Rook and pawns. Spot the winning Knight check.",
    },
    "epaulette-mate": {
        "title": "When Your Own Rooks Trap Your King",
        "eyebrow": "CHECKMATE PATTERN · EPAULETTE MATE",
        "headline": "TRAPPED BY",
        "accent": "HIS OWN ROOKS",
        "narration_hook": "Two Rooks stand beside the King like shoulder pads, blocking every escape square.",
    },
    "arabian-mate": {
        "title": "The 1,000-Year-Old Rook and Knight Checkmate",
        "eyebrow": "ANCIENT PATTERN · ARABIAN MATE",
        "headline": "THE OLDEST MATE",
        "accent": "IN CHESS HISTORY",
        "narration_hook": "The Knight and Rook team up in the corner for one of the oldest checkmates in chess.",
    },
    "back-rank-ra8": {
        "title": "Why 3 Pawns Can Cost You the Entire Game",
        "eyebrow": "BLITZ ESSENTIAL · BACK RANK",
        "headline": "THREE PAWNS",
        "accent": "ONE FATAL WEAKNESS",
        "narration_hook": "Three unmoved pawns look safe, until a single Rook hits the eighth rank.",
    },
    "ladder-mate": {
        "title": "How Two Rooks Finish Any Endgame Fast",
        "eyebrow": "ENDGAME FUNDAMENTAL · LADDER MATE",
        "headline": "TWO ROOKS",
        "accent": "ZERO ESCAPE",
        "narration_hook": "One Rook cuts off the seventh rank, and the second Rook climbs the ladder for checkmate.",
    },
    "englund-gambit-mate": {
        "title": "The Sneakiest Queen Trap Against 1.d4",
        "eyebrow": "OPENING TRAP · ENGLUND GAMBIT",
        "headline": "GREEDY PAWN GRAB",
        "accent": "INSTANT MATE",
        "narration_hook": "White got greedy on b2, and walked straight into a back-rank checkmate on c1.",
    },
    "halosar-trap": {
        "title": "Never Pin the Knight in This Gambit",
        "eyebrow": "OPENING TRAP · HALOSAR TRAP",
        "headline": "THE QUEEN BAIT",
        "accent": "SMOTHERED FINISH",
        "narration_hook": "Black thought the pin won a piece, but walked into a brutal knight checkmate on c7.",
    },
    "tennison-icbm-trap": {
        "title": "Why the ICBM Gambit Is So Underrated #Shorts",
        "eyebrow": "BLITZ TRAP · TENNISON GAMBIT",
        "headline": "THE ICBM",
        "accent": "QUEEN TRAP",
        "narration_hook": "Give up the Knight on f7 to drag the King out, then launch the Bishop to win the Queen.",
    },
    "halloween-gambit-trap": {
        "title": "The Most Ruthless Gambit in Chess History #Shorts",
        "eyebrow": "BLITZ GAMBIT · HALLOWEEN",
        "headline": "MOST RUTHLESS",
        "accent": "CHESS GAMBIT",
        "narration_hook": "Sacrifice a full Knight on move four to unleash an unstoppable pawn roller in blitz.",
    },
    "fried-liver-setup": {
        "title": "Is This the Easiest Trap as White? #Shorts",
        "eyebrow": "OPENING TRAP · FRIED LIVER",
        "headline": "THE EASIEST",
        "accent": "TRAP AS WHITE",
        "narration_hook": "One Knight leap to f7 forks the Queen and Rook while dragging Black's King into the open.",
    },
    "budapest-smothered": {
        "title": "Why You Never Kick This Bishop in Blitz",
        "eyebrow": "OPENING TRAP · BUDAPEST GAMBIT",
        "headline": "ONE PAWN MOVE",
        "accent": "LIGHTS OUT",
        "narration_hook": "White tried to kick the Bishop with a3, forgetting the e2-pawn was pinned to the King.",
    },
    "byrne-fischer-1956": {
        "title": "13-Year-Old Bobby Fischer's Greatest Combination",
        "eyebrow": "GAME OF THE CENTURY · 1956",
        "headline": "FISCHER'S WINDMILL",
        "accent": "18...Bxc4+!!",
        "narration_hook": "At age thirteen, Bobby Fischer sacrificed his Queen and unleashed an unstoppable windmill.",
    },
    "back-rank-deflection": {
        "title": "The Queen Sacrifice That Overloads the Back Rank",
        "eyebrow": "TACTICAL MOTIF · DEFLECTION",
        "headline": "DEFLECT THE ROOK",
        "accent": "1. Qe8+!!",
        "narration_hook": "White to move. One Queen sacrifice removes the only defender on the eighth rank.",
    },
    "smothered-queen-sac-mate2": {
        "title": "Reset the Counter: The Classic Queen Sac Smothered Mate",
        "eyebrow": "CLASSIC TACTIC · SMOTHERED MATE",
        "headline": "SAC THE QUEEN",
        "accent": "KNIGHT FINISH",
        "narration_hook": "Sacrifice the Queen on g8 to trap the King behind its own Rook, then finish with the Knight.",
    },
    "nakhmanson-gambit-trap": {
        "title": "The Craziest Double Sacrifice in 1.e4 Chess",
        "eyebrow": "BLITZ GAMBIT · NAKHMANSON",
        "headline": "SACRIFICE TWO",
        "accent": "PIECES BY MOVE 7",
        "narration_hook": "In the Nakhmanson Gambit, White sacrifices both a Knight and a Bishop to hunt the King.",
    },
    "jerome-gambit-trap": {
        "title": "Why Blitz Players Love This Banned-Looking Gambit",
        "eyebrow": "SPEED CHESS · JEROME GAMBIT",
        "headline": "THE CRAZIEST",
        "accent": "BLITZ GAMBIT",
        "narration_hook": "Two sacrifices on f7 and e5 drag Black's King straight into a Queen fork.",
    },
    "evans-gambit-brilliancy": {
        "title": "The 200-Year-Old Gambit That Still Crushes Blitz",
        "eyebrow": "OPENING TRAP · EVANS GAMBIT",
        "headline": "GIVE UP THE B-PAWN",
        "accent": "OWN THE CENTER",
        "narration_hook": "Sacrifice the b-pawn on move four to unleash unstoppable speed against f7.",
    },
    "underpromotion-rook-mate1": {
        "title": "Why Grandmasters Underpromote to a Rook Here",
        "eyebrow": "STYLE POINTS · UNDERPROMOTION",
        "headline": "WHY NOT A QUEEN?",
        "accent": "ROOK PROMOTION!",
        "narration_hook": "You could promote to a Queen, but underpromoting to a Rook delivers the exact same mate.",
    },
    "story-tal-smyslov-1959": {
        "title": "Mikhail Tal's 1959 Queen-Hunt Sacrifice Against Smyslov",
        "eyebrow": "CHESS HISTORY · BLED 1959",
        "headline": "MIKHAIL TAL'S",
        "accent": "1959 KING HUNT",
        "narration_hook": "In 1959, Mikhail Tal sacrificed straight into Smyslov's castled King to prove initiative beats material.",
    },
    "story-morphy-opera-full": {
        "title": "Paul Morphy's 1858 Paris Opera Game: The Full Story",
        "eyebrow": "CHESS HISTORY · PARIS 1858",
        "headline": "MORPHY AT THE",
        "accent": "PARIS OPERA",
        "narration_hook": "In 1858 at the Paris Opera, Paul Morphy turned an opening lead into the most famous Queen sacrifice ever played.",
    },
    "story-psychology-tunnel-vision": {
        "title": "How Time-Trouble Tunnel Vision Costs Games",
        "eyebrow": "CHESS PSYCHOLOGY · BLITZ",
        "headline": "TUNNEL VISION",
        "accent": "COSTS THE GAME",
        "narration_hook": "Under blitz time pressure, defenders stare at one threat and walk straight into a back-rank deflection.",
    },
    "story-endgame-lucena-bridge": {
        "title": "The Endgame Technique Every Blitz Player Must Know",
        "eyebrow": "ENDGAME MASTERY · ROOKS",
        "headline": "SHIELD YOUR KING",
        "accent": "WIN THE ENDGAME",
        "narration_hook": "Most blitz players draw won rook endgames. Here is how walking toward the checking rook forces promotion.",
    },
    "story-arena-blitz-king-hunt": {
        "title": "How to Punish Premature Pawn Storms in 3+2 Blitz",
        "eyebrow": "WEB3CHESS ARENA · 3+2 BLITZ",
        "headline": "PUNISH THE",
        "accent": "GREEDY KING STORM",
        "narration_hook": "When your opponent over-pushes pawns in three-minute blitz, sacrifice on g5 to rip open the King.",
    },
    # Wave 2A: 4 Dedicated Product-Benefit Shorts
    "product-free-coach-drill": {
        "title": "Stop Blundering in Blitz: Warm Up Free with Free Coach #Shorts",
        "eyebrow": "FREE COACH DRILL · MATE IN 2",
        "headline": "STOP BLUNDERING",
        "accent": "TRAIN FREE FIRST",
        "narration_hook": "Stop dropping games in three-minute blitz. Pause and spot this forced mate in two, then drill free with Free Coach.",
    },
    "product-academy-5-stages": {
        "title": "100 Tactical Chess Levels — First 10 Free in Telegram #Shorts",
        "eyebrow": "5-STAGE ACADEMY · MATE IN 3",
        "headline": "100 TACTICAL LEVELS",
        "accent": "FIRST 10 FREE",
        "narration_hook": "Can you solve a Master-stage mate in three? Spot the sequence that opens our five-stage Chess Academy.",
    },
    "product-friend-duel-1tap": {
        "title": "Spring This Queen-Sac Mate on Your Friend in Telegram #Shorts",
        "eyebrow": "1-TAP FRIEND DUEL · OWEN'S DEFENSE",
        "headline": "CHECKMATE YOUR",
        "accent": "FRIEND IN 8 MOVES",
        "narration_hook": "Want to checkmate your friend with a shock queen sacrifice inside Telegram? Watch this brutal eight-move Owen's Defense trap.",
    },
    "product-stockfish-review": {
        "title": "The Mate in 3 Most Players Miss — Caught by Stockfish Review #Shorts",
        "eyebrow": "STOCKFISH REVIEW · MATE IN 3",
        "headline": "MISSED MATE",
        "accent": "IN THREE MOVES",
        "narration_hook": "Most blitz players miss this forced mate in three. See how free Stockfish post-game review catches the winning sacrifice.",
    },
    # Wave 2A: 7 Opening Traps
    "petroff-queen-loss-trap": {
        "title": "The 5-Move Petroff Trap That Wins the Queen #Shorts",
        "eyebrow": "OPENING TRAP · PETROFF",
        "headline": "NEVER COPY",
        "accent": "IN THE PETROFF",
        "narration_hook": "Copy White's knight capture in the Petroff and watch your Queen disappear on move five.",
    },
    "vienna-copycat-trap": {
        "title": "Why Copying Moves in the Vienna Crushes You #Shorts",
        "eyebrow": "OPENING TRAP · VIENNA",
        "headline": "GREEDY CAPTURE",
        "accent": "LOSES THE ROOK",
        "narration_hook": "Black grabs the e4 pawn in the Vienna and walks straight into a Queen fork on c7.",
    },
    "italian-kiddie-f7-trap": {
        "title": "Free Queen? The Deadly 7-Move Italian Pin Trap #Shorts",
        "eyebrow": "OPENING TRAP · ITALIAN GAME",
        "headline": "NEVER GRAB",
        "accent": "THE FREE QUEEN",
        "narration_hook": "Black takes the free Queen in the Italian Game and gets checkmated two moves later.",
    },
    "sicilian-alapin-queen-trap": {
        "title": "How One Greedy Pawn Traps Black's Queen in the Sicilian #Shorts",
        "eyebrow": "OPENING TRAP · SICILIAN ALAPIN",
        "headline": "POISONED PAWN",
        "accent": "TRAPS THE QUEEN",
        "narration_hook": "One greedy capture on c3 leaves Black's Queen completely hunted in the Sicilian Alapin.",
    },
    "french-milner-barry-trap": {
        "title": "The French Defense Trap That Wins the Queen with Check #Shorts",
        "eyebrow": "OPENING TRAP · FRENCH ADVANCE",
        "headline": "DISCOVERED CHECK",
        "accent": "WINS THE QUEEN",
        "narration_hook": "Take the d4 pawn twice in the French Advance and Bishop b5 check wins the Queen on the spot.",
    },
    "london-bishop-trap": {
        "title": "Punish the London System with This Clean Counter-Trap #Shorts",
        "eyebrow": "OPENING TRAP · LONDON SYSTEM",
        "headline": "PUNISH 8. E4",
        "accent": "VS THE LONDON",
        "narration_hook": "White pushes e4 too fast against the London counter-setup and walks straight into a brutal pin.",
    },
    "scandinavian-trap-b5": {
        "title": "Trap Black's Bishop Inside the Scandinavian Defense #Shorts",
        "eyebrow": "OPENING TRAP · SCANDINAVIAN",
        "headline": "NOWHERE TO RUN",
        "accent": "TRAPPED BISHOP",
        "narration_hook": "Watch h4 and h5 slowly lock Black's light-squared Bishop inside the Scandinavian Defense.",
    },
    # Wave 2A: 4 Interactive Multi-Move Guess the Elo Shorts
    "guess-elo-philidor-m3": {
        "title": "Guess the Elo: 1200 or 2300? Double Check Queen Sac #Shorts",
        "eyebrow": "GUESS THE ELO · 1200 OR 2300",
        "headline": "1200 OR 2300?",
        "accent": "GUESS THE ELO",
        "narration_hook": "White to move. Is this twelve hundred or twenty-three hundred Elo? Watch the double check sacrifice.",
    },
    "guess-elo-black-smother-m3": {
        "title": "Guess the Elo: 1100 or 2250? Black's Smothered Mate #Shorts",
        "eyebrow": "GUESS THE ELO · 1100 OR 2250",
        "headline": "1100 OR 2250?",
        "accent": "GUESS THE ELO",
        "narration_hook": "Black to move. Is this eleven hundred or twenty-two fifty Elo? Lock in your rating guess.",
    },
    "guess-elo-backrank-decoy-m2": {
        "title": "Guess the Elo: 950 or 2050? Ignore the Attack on Your Queen #Shorts",
        "eyebrow": "GUESS THE ELO · 950 OR 2050",
        "headline": "950 OR 2050?",
        "accent": "GUESS THE ELO",
        "narration_hook": "White's Queen is attacked by a Bishop. Is this nine fifty or twenty fifty Elo? Watch this cold-blooded reply.",
    },
    "guess-elo-arabian-sac-m2": {
        "title": "Guess the Elo: 1050 or 2150? Arabian Queen Sacrifice #Shorts",
        "eyebrow": "GUESS THE ELO · 1050 OR 2150",
        "headline": "1050 OR 2150?",
        "accent": "GUESS THE ELO",
        "narration_hook": "White to move. Sacrifice the Queen into a defended square — ten fifty or twenty-one fifty Elo?",
    },
    # Wave 2A: 2 Multi-Move Time Scrambles
    "scramble-5s-black-anastasia": {
        "title": "5 Seconds Left: Black Pulls Off Anastasia's Mate #Shorts",
        "eyebrow": "00:05 CLOCK SCRAMBLE",
        "headline": "5 SECONDS LEFT",
        "accent": "QUEEN SAC MATE",
        "narration_hook": "Five seconds left on the clock. Black to move. Spot the Queen sacrifice that seals Anastasia's mate.",
    },
    "scramble-8s-black-bishop-sac": {
        "title": "8 Seconds Left: Rip Open the Corner in 3 Moves #Shorts",
        "eyebrow": "00:08 CLOCK SCRAMBLE",
        "headline": "8 SECONDS LEFT",
        "accent": "MATE IN THREE",
        "narration_hook": "Eight seconds left in bullet. Black to move. Sacrifice on f2 and hunt the King in three moves.",
    },
}


def build_script_from_idea(idea_id: Optional[str] = None) -> Dict[str, Any]:
    """Builds a verified 9:16 Short/Reel script from any entry in idea_bank.IDEAS."""
    if not idea_id or idea_id in ("morphy-opera-finish", "morphy-opera-queen-sac"):
        return build_morphy_opera_script()
    if idea_id == "ugc-500-match-stream":
        return build_ugc_500_match_script()

    idea = next((i for i in idea_bank.IDEAS if i["id"] == idea_id), None)
    if not idea:
        raise ValueError(f"Unknown idea_id: {idea_id}")

    errs = idea_bank.verify(idea)
    if errs:
        raise ValueError(f"Idea verification failed for {idea_id}: {errs}")

    solution = list(idea.get("solution") or [])
    if solution:
        fen0 = idea_bank.position(idea)
    elif idea.get("setup"):
        setup_moves = idea["setup"].split()
        max_tail = 9 if idea.get("duration_tier") == "story" else 5
        tail_count = min(max_tail, len(setup_moves))
        if tail_count % 2 == 0 and tail_count > 1:
            tail_count -= 1
        prefix_moves = setup_moves[:-tail_count]
        solution = setup_moves[-tail_count:]
        prefix_board, _ = chesscheck.play_line(chess.STARTING_FEN, prefix_moves)
        fen0 = prefix_board.fen()
    else:
        raise ValueError(f"Idea {idea_id} has no solution or setup moves")
    board = chess.Board(fen0)

    steps = []
    for san in solution:
        mover_is_white = board.turn == chess.WHITE
        only_legal = len(list(board.legal_moves)) == 1
        move = board.parse_san(san)
        from_sq = chess.square_name(move.from_square)
        to_sq = chess.square_name(move.to_square)
        board.push(move)
        steps.append({
            "san": san,
            "mover_is_white": mover_is_white,
            "only_legal": only_legal,
            "from": from_sq,
            "to": to_sq,
            "fen": board.fen(),
            "is_check": board.is_check(),
            "is_mate": board.is_checkmate(),
        })

    theme_title = idea.get("theme", "chess tactic").title()
    turn_is_white = chess.Board(fen0).turn == chess.WHITE
    turn_label = "White to move" if turn_is_white else "Black to move"
    raw_claim = idea.get("claim", "")
    is_guess_elo_preview = idea.get("kind") == "guess_elo"
    is_trap_preview = idea.get("kind") == "trap"
    if is_guess_elo_preview:
        claim = "Judge the Move"
    elif raw_claim in ("line_legal", "line_ends_in_mate"):
        claim = "Find the Trap" if is_trap_preview else "Find the Winning Plan"
    else:
        claim = raw_claim.replace("_", " ").title()
    lesson = idea.get("lesson", "").rstrip(".")
    hook_meta = dict(VIRAL_HOOKS.get(idea_id) or {})
    idea_kind = idea.get("kind", "puzzle")
    elo_choices = str(idea.get("elo_choices") or "800 or 2100")
    elo_verdict = str(idea.get("elo_verdict") or f"{idea.get('elo_actual', 950)} ELO")
    start_clock = int(idea.get("start_clock_sec") or 8)
    is_guess_elo = idea_kind == "guess_elo"
    is_time_scramble = idea_kind == "time_scramble"

    if not hook_meta:
        # Build a clean, distinct chess-literate label from the idea id (never leaking a raw slug)
        _DROP_TOKENS = {"m1", "m2", "m3", "v2", "rich", "exact", "real", "clean", "classic", "full", "story", "history", "psych", "debate", "arena", "ugc", "2", "guess", "elo", "white", "black", "endgame", "scramble", "trap", "best", "punish", "stream", "5s", "6s", "7s", "8s"}
        _RENAME_TOKENS = {
            "viennna": "Vienna",
            "traexler": "Traxler",
            "queens": "Queen's",
            "fools": "Fool's",
            "scholars": "Scholar's",
            "qgd": "Queen's Gambit",
            "ruy": "Ruy Lopez",
            "morra": "Smith-Morra",
            "legall": "Legal's",
            "bodens": "Boden's",
            "backrank": "Back-Rank",
            "hfile": "h-File",
            "underpromo": "Underpromotion",
            "q": "Queen",
            "sac": "Sacrifice",
            "deflect": "Deflection",
            "icbm": "ICBM",
            "f2": "f2",
            "f7": "f7",
            "c6": "c6",
            "c3": "c3",
            "c8": "c8",
            "e1": "e1",
            "e8": "e8",
            "g2": "g2",
            "g7": "g7",
            "h2": "h2",
            "h7": "h7",
            "d1": "d1",
            "d8": "d8",
            "bc4": "Bishop",
            "bc5": "Bishop",
            "qxf2": "f2 Queen",
            "qxf7": "f7 Queen",
            "qxc3": "c3 Queen",
            "qh2": "h2 Queen",
            "qh7": "h7 Queen",
        }
        raw_parts = [p for p in str(idea["id"]).lower().split("-") if p and p not in _DROP_TOKENS]
        pretty_parts = [_RENAME_TOKENS.get(p, p.capitalize()) for p in raw_parts[:4]]
        distinct_name = " ".join(pretty_parts).strip() or theme_title
        side_word = "White" if turn_is_white else "Black"

        if is_guess_elo:
            hook_meta = {
                "title": f"Guess the Elo: {elo_choices}? {distinct_name} #Shorts",
                "eyebrow": f"GUESS THE ELO · {elo_choices.upper()}",
                "headline": f"{elo_choices.upper()}?",
                "accent": "GUESS THE ELO",
                "narration_hook": f"{turn_label} in blitz. Is this {elo_choices} Elo? Watch the next move.",
            }
        elif is_time_scramble:
            hook_meta = {
                "title": f"{start_clock} Seconds Left: {distinct_name} #Shorts",
                "eyebrow": f"00:{start_clock:02d} CLOCK SCRAMBLE",
                "headline": f"{start_clock} SECONDS LEFT",
                "accent": "NO TIME TO THINK",
                "narration_hook": f"Only {start_clock} seconds on the clock. {turn_label}. Every premove decides the game.",
            }
        elif idea_kind == "trap":
            if idea.get("category") == "Chess Debate":
                hook_meta = {
                    "title": f"{theme_title}: Would You Play {distinct_name}? #Shorts",
                    "eyebrow": f"CHESS DEBATE · {theme_title.upper()}",
                    "headline": "WOULD YOU",
                    "accent": "PLAY THIS LINE?",
                    "narration_hook": f"{turn_label}. Is this practical brilliance or too risky in blitz? You decide.",
                }
            else:
                trap_label = distinct_name if distinct_name.lower().endswith(("gambit", "trap", "mate", "defense")) else f"{distinct_name} Trap"
                hook_meta = {
                    "title": f"Why Blitz Players Fall for the {trap_label} #Shorts",
                    "eyebrow": f"BLITZ TRAP · {idea.get('level', 'intermediate').upper()}",
                    "headline": "PUNISH THIS",
                    "accent": "BLITZ MISTAKE",
                    "narration_hook": f"{turn_label}. Watch how one greedy move walks straight into a brutal trap.",
                }
        elif raw_claim == "mate_in_1":
            hook_meta = {
                "title": f"Spot This {distinct_name} Under Clock Pressure #Shorts",
                "eyebrow": f"SPEED DRILL · {theme_title.upper()}",
                "headline": "3 SECONDS TO",
                "accent": "FIND MATE IN 1",
                "narration_hook": f"{turn_label}. Three seconds on the clock. Spot the instant {theme_title.lower()}.",
            }
        elif raw_claim == "mate_in_2":
            hook_meta = {
                "title": f"{side_word} to Move: Forced Mate in 2 — {distinct_name} #Shorts",
                "eyebrow": f"TACTICAL PUZZLE · {theme_title.upper()}",
                "headline": "FORCE CHECKMATE",
                "accent": "IN TWO MOVES",
                "narration_hook": f"{turn_label}. Pause if you need to. Find the forced mate in two.",
            }
        elif raw_claim == "mate_in_3":
            hook_meta = {
                "title": f"{side_word} to Move: Forced Mate in 3 — {distinct_name} #Shorts",
                "eyebrow": f"TACTICAL PUZZLE · {theme_title.upper()}",
                "headline": "FORCE CHECKMATE",
                "accent": "IN THREE MOVES",
                "narration_hook": f"{turn_label}. Calculate three moves deep and find the forced checkmate.",
            }
        elif distinct_name.lower() == theme_title.lower():
            hook_meta = {
                "title": f"The {theme_title} Every Blitz Player Needs #Shorts",
                "eyebrow": f"{theme_title.upper()} · {idea.get('level', 'intermediate').upper()}",
                "headline": "CRUSH THE KING",
                "accent": theme_title.upper(),
                "narration_hook": f"{turn_label}. Can you find the winning {theme_title.lower()} sequence?",
            }
        else:
            hook_meta = {
                "title": f"{distinct_name}: The {theme_title} Every Blitz Player Needs #Shorts",
                "eyebrow": f"{theme_title.upper()} · {idea.get('level', 'intermediate').upper()}",
                "headline": "CRUSH THE KING",
                "accent": theme_title.upper(),
                "narration_hook": f"{turn_label}. Can you find the winning {theme_title.lower()} sequence?",
            }

    hook_clock = f"00:{start_clock:02d}" if is_time_scramble else ("01:42" if is_guess_elo else "02:51")
    is_mate_claim = raw_claim.startswith("mate_") or raw_claim == "line_ends_in_mate"
    hook_eval_pct, hook_eval_lbl = chesscheck.evaluate_position_label(
        chess.Board(fen0),
        remaining_plies=len(steps) if is_mate_claim else None,
    )
    scenes: List[Dict[str, Any]] = [
        {
            "id": "hook",
            "kind": "hook",
            "badge": hook_meta.get("eyebrow", f"{theme_title.upper()} · {idea.get('level', 'intermediate').upper()}"),
            "headline": hook_meta.get("headline", "SPOT THE WINNING"),
            "accent": hook_meta.get("accent", theme_title.upper()),
            "sub": f"{turn_label} · {claim}" if claim else turn_label,
            "top_player": "Opponent" if turn_is_white else "You (Black)",
            "bottom_player": "You (White)" if turn_is_white else "Opponent",
            "clock": hook_clock,
            "low_time": is_time_scramble,
            "fen": fen0,
            "arrow": None,
            "highlight": [],
            "eval_pct": 50 if is_guess_elo else hook_eval_pct,
            "eval_label": "??" if is_guess_elo else hook_eval_lbl,
            "move_badge": f"00:{start_clock:02d} LEFT" if is_time_scramble else turn_label.upper(),
            "narration": _clean_tts_prose(
                hook_meta.get("narration_hook", f"{turn_label}. Can you find the winning {theme_title.lower()}?")
            ),
            "min_duration": 3.0 if is_time_scramble else (4.8 if idea.get("duration_tier") == "story" else 3.8),
        }
    ]

    is_story = idea.get("duration_tier") == "story"
    if is_guess_elo:
        scenes.append({
            "id": "countdown",
            "kind": "countdown",
            "countdown_from": 3,
            "badge": "LOCK IN YOUR GUESS · SUBSCRIBE",
            "headline": "3 SECONDS...",
            "accent": "COMMENT THE ELO",
            "sub": f"{elo_choices} Elo · Comment before the reveal",
            "top_player": "Opponent" if turn_is_white else "You (Black)",
            "bottom_player": "You (White)" if turn_is_white else "Opponent",
            "clock": "00:03",
            "fen": fen0,
            "arrow": None,
            "highlight": [],
            "eval_pct": 50,
            "eval_label": "??",
            "move_badge": "GUESS NOW · 3s",
            "narration": "Three, two, one. Lock in your guess.",
            "min_duration": 3.3,
        })
    elif idea_kind == "puzzle" and raw_claim in ("mate_in_2", "mate_in_3") and not is_story:
        scenes.append({
            "id": "countdown",
            "kind": "countdown",
            "countdown_from": 3,
            "badge": "PAUSE, SOLVE & SUBSCRIBE",
            "headline": "PAUSE & SOLVE",
            "accent": "DROP YOUR MOVE",
            "sub": f"{turn_label} · Comment move 1 before the reveal",
            "top_player": "Opponent" if turn_is_white else "You (Black)",
            "bottom_player": "You (White)" if turn_is_white else "Opponent",
            "clock": "00:03",
            "fen": fen0,
            "arrow": None,
            "highlight": [],
            "eval_pct": hook_eval_pct,
            "eval_label": hook_eval_lbl,
            "move_badge": "COMMENT MOVE 1 · 3s",
            "narration": "Pause and comment your move before the reveal. Three, two, one.",
            "min_duration": 2.6,
        })

    is_forced_puzzle = raw_claim.startswith("mate_")
    last_step_clock = "02:32"
    for idx, st in enumerate(steps):
        is_last = idx == len(steps) - 1
        is_reply = (idx % 2 == 1) and not is_last
        after_board = chess.Board(st["fen"])
        rem_plies = (len(steps) - (idx + 1)) if is_mate_claim else None
        eval_pct, eval_lbl = chesscheck.evaluate_position_label(after_board, remaining_plies=rem_plies)
        check_sq = chess.square_name(after_board.king(after_board.turn)) if st["is_check"] else None
        move_num = (idx // 2) + 1
        mover_name = "White" if st["mover_is_white"] else "Black"
        spoken_move = san_to_spoken(st["san"])
        reply_badge = "FORCED REPLY" if (is_forced_puzzle and st.get("only_legal")) else f"{mover_name.upper()} REPLIES"
        reply_headline = "ONLY LEGAL REPLY" if st.get("only_legal") else f"{mover_name.upper()} PLAYS"

        if is_time_scramble:
            step_clock = f"00:{max(1, start_clock - (idx + 1)):02d}"
            step_min_dur = 3.2 if is_last else (1.35 if is_reply else 1.65)
        elif is_guess_elo:
            step_clock = f"01:{max(5, 39 - idx * 4):02d}"
            step_min_dur = (4.6 if is_last else (2.0 if is_reply else 3.0))
        else:
            step_clock = f"02:{max(5, 48 - idx * 3):02d}"
            step_min_dur = (5.2 if is_story else 4.2) if is_last else ((2.6 if is_story else 2.0) if is_reply else (3.8 if is_story else 3.2))
        last_step_clock = step_clock

        step_badge = "CHECKMATE" if st["is_mate"] else (reply_badge if is_reply else f"MOVE {move_num}")
        step_headline = "CHECKMATE" if st["is_mate"] else (reply_headline if is_reply else "THE WINNING MOVE")
        step_move_badge = f"{st['san']} · CHECKMATE" if st["is_mate"] else st["san"]
        if is_guess_elo and is_last:
            step_badge = elo_verdict
            step_headline = elo_verdict
            if "BLUNDER" in elo_verdict.upper():
                step_move_badge = f"{st['san']}?? · {elo_verdict}"
            elif not st["is_mate"]:
                step_move_badge = f"{st['san']}!! · {elo_verdict}"

        scenes.append({
            "id": f"step_{idx+1}",
            "kind": "mate" if st["is_mate"] else "move",
            "badge": step_badge,
            "headline": step_headline,
            "accent": st["san"],
            "sub": _truncate_words(lesson, 68) if is_last else (f"{mover_name} responds: {st['san']}" if is_reply else f"Move {move_num}: {st['san']}"),
            "top_player": "Opponent" if turn_is_white else "You (Black)",
            "bottom_player": "You (White)" if turn_is_white else "Opponent",
            "clock": step_clock,
            "low_time": is_time_scramble,
            "fen": st["fen"],
            "arrow": [st["from"], st["to"]],
            "move_anim": [st["from"], st["to"]],
            "highlight": [st["from"], st["to"]],
            "check_sq": check_sq,
            "eval_pct": eval_pct,
            "eval_label": eval_lbl,
            "move_badge": step_move_badge,
            "narration": (
                f"{elo_verdict.title()}. Play {spoken_move}. {_clean_tts_prose(lesson)}."
                if (is_guess_elo and is_last)
                else (
                    f"Play {spoken_move}. {_clean_tts_prose(lesson)}."
                    if is_last
                    else (f"{mover_name} plays {spoken_move}." if is_reply else f"Play {spoken_move}.")
                )
            ),
            "min_duration": step_min_dur,
        })

    last_st = steps[-1]
    last_after = chess.Board(last_st["fen"])
    last_check_sq = chess.square_name(last_after.king(last_after.turn)) if last_st["is_check"] else None
    cta_eval_pct, cta_eval_lbl = chesscheck.evaluate_position_label(last_after, remaining_plies=0 if last_st["is_mate"] else None)
    product_cta = idea.get("product_cta")
    is_academy_intent = (
        not is_time_scramble
        and not is_guess_elo
        and idea.get("category") != "Product"
        and idea_kind in ("puzzle", "trap")
    )
    if product_cta == "free_coach":
        cta_badge = "SUBSCRIBE · FREE COACH"
        cta_headline = "TRAIN FREE VS"
        cta_accent = "FREE COACH"
        cta_sub = "Easy, Medium & Hard · @chess_matbot · web3chess.online/academy"
        cta_pill = "@chess_matbot · Free Coach ↗"
        cta_narration = (
            "Subscribe for daily drills, and practice unlimited free games against Free Coach "
            "in Easy, Medium, or Hard. Search chess underscore matbot on Telegram."
        )
        seo_intent = "free_coach"
    elif product_cta == "academy_stages":
        cta_badge = "SUBSCRIBE · 5-STAGE ACADEMY"
        cta_headline = "100 LEVELS"
        cta_accent = "FIRST 10 FREE"
        cta_sub = "Levels 1-10 free, 11-29 via XP · web3chess.online/academy · @chess_matbot"
        cta_pill = "@chess_matbot · Academy ↗"
        cta_narration = (
            "Subscribe for daily puzzles and climb one hundred Academy levels, with levels one through ten free. "
            "Visit web3chess dot online slash academy or search chess underscore matbot on Telegram."
        )
        seo_intent = "academy_stages"
    elif product_cta == "friend_duel":
        cta_badge = "SUBSCRIBE · 1-TAP FRIEND DUELS"
        cta_headline = "DUEL A FRIEND"
        cta_accent = "IN TELEGRAM"
        cta_sub = "Zero install · Send a 1-tap challenge via @chess_matbot"
        cta_pill = "@chess_matbot · Duel ↗"
        cta_narration = (
            "Subscribe for daily traps, and challenge any friend inside Telegram with one tap and zero install. "
            "Search chess underscore matbot on Telegram."
        )
        seo_intent = "friend_duel"
    elif product_cta == "stockfish_review":
        cta_badge = "SUBSCRIBE · STOCKFISH REVIEW"
        cta_headline = "REVIEW EVERY"
        cta_accent = "GAME FREE"
        cta_sub = "Stockfish post-game analysis · web3chess.online/academy · @chess_matbot"
        cta_pill = "@chess_matbot · Review ↗"
        cta_narration = (
            "Subscribe for daily chess tactics and review every game with Stockfish analysis "
            "inside Web3Chess Academy. Search chess underscore matbot on Telegram."
        )
        seo_intent = "stockfish_review"
    elif is_time_scramble:
        cta_badge = "SUBSCRIBE · YOUR TURN ON THE CLOCK"
        cta_headline = "FASTER UNDER"
        cta_accent = "60S BULLET?"
        cta_sub = "Search @chess_matbot on Telegram · Zero install"
        cta_pill = "@chess_matbot · Play ↗"
        cta_narration = (
            "Subscribe for daily bullet drills. Think you are faster under sixty-second bullet pressure? "
            "Search chess underscore matbot on Telegram and play live blitz with zero install."
        )
        seo_intent = "play"
    elif is_guess_elo:
        cta_badge = "SUBSCRIBE · PROVE YOUR ELO"
        cta_headline = "PROVE YOUR ELO"
        cta_accent = "IN REAL BLITZ"
        cta_sub = "Search @chess_matbot on Telegram · Free Coach & PvP"
        cta_pill = "@chess_matbot · Play ↗"
        cta_narration = (
            "Subscribe for daily Guess the Elo. Did you guess the right rating? Prove your own Elo in live blitz "
            "or Free Coach practice. Search chess underscore matbot on Telegram."
        )
        seo_intent = "guess_elo"
    elif is_academy_intent:
        cta_badge = "SUBSCRIBE · WEB3CHESS ACADEMY"
        cta_headline = "TRAIN 100 LEVELS"
        cta_accent = "FREE IN ACADEMY"
        cta_sub = "web3chess.online/academy · @chess_matbot"
        cta_pill = "@chess_matbot · Academy ↗"
        cta_narration = (
            "Subscribe for daily chess traps and tactics. Master one hundred tactical levels, with levels one through ten completely free. "
            "Visit web3chess dot online slash academy, or search chess underscore matbot on Telegram."
        )
        seo_intent = "trap" if idea_kind == "trap" else "academy"
    else:
        cta_badge = "SUBSCRIBE · YOUR TURN ON THE CLOCK"
        cta_headline = "PLAY 3-MIN BLITZ"
        cta_accent = "IN TELEGRAM"
        cta_sub = "Search @chess_matbot on Telegram · Zero install"
        cta_pill = "@chess_matbot · Play ↗"
        cta_narration = (
            "Subscribe for daily tactics. Think you would spot it in three-minute blitz? "
            "Search chess underscore matbot on Telegram to play live games or train with Free Coach."
        )
        seo_intent = "play"
    scenes.append({
        "id": "cta",
        "kind": "cta",
        "badge": cta_badge,
        "headline": cta_headline,
        "accent": cta_accent,
        "sub": cta_sub,
        "top_player": "Opponent",
        "bottom_player": "Web3Chess Academy" if (is_academy_intent or product_cta in ("free_coach", "academy_stages", "stockfish_review")) else "Web3Chess",
        "clock": "00:01" if is_time_scramble else last_step_clock,
        "low_time": is_time_scramble,
        "fen": last_st["fen"],
        "arrow": [last_st["from"], last_st["to"]],
        "highlight": [last_st["from"], last_st["to"]],
        "check_sq": last_check_sq,
        "eval_pct": cta_eval_pct,
        "eval_label": cta_eval_lbl,
        "move_badge": "@CHESS_MATBOT",
        "narration": cta_narration,
        "min_duration": 3.8 if is_time_scramble else (4.6 if is_story else 4.0),
    })

    desc, tags = build_seo_description_and_tags(
        hook_summary=lesson,
        move_line=" ".join(solution),
        theme=theme_title,
        extra_tags=[theme_title.lower()],
        intent=seo_intent,
    )

    canvas_style = select_canvas_style(idea)
    out_spec: Dict[str, Any] = {
        "id": idea["id"],
        "idea_id": idea["id"],
        "title": hook_meta.get("title") or (f"{theme_title}: {claim}" if claim else f"Can You Spot This {theme_title}?"),
        "description": desc,
        "tags": tags,
        "canvas_style": canvas_style,
        "cta_pill_text": cta_pill,
        "scenes": scenes,
    }
    if idea_id.startswith("ugc-"):
        out_spec["cta_pill_text"] = "Web3Chess.online ↗"
        out_spec["ugc_stream"] = {
            "stake_label": "BLITZ MATCH",
            "viewers_label": "LIVE MATCH",
            "white_handle": "@AlexBlitz",
            "black_handle": "@VikaChess",
        }
    return out_spec


def build_ugc_500_match_script() -> Dict[str, Any]:
    """Builds a ~20s live blitz arena highlight with UGC streamer avatars, mate-in-3, and Web3Chess.online CTA."""
    fen0 = "rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9"
    solution = ["Qd8+", "Kxd8", "Bg5+", "Ke8", "Rd8#"]
    errs = chesscheck.verify_puzzle(fen0, solution, "mate_in_3")
    if errs:
        raise ValueError(f"UGC match position verification failed: {errs}")

    board = chess.Board(fen0)
    steps = []
    for san in solution:
        move = board.parse_san(san)
        from_sq = chess.square_name(move.from_square)
        to_sq = chess.square_name(move.to_square)
        board.push(move)
        steps.append({
            "san": san,
            "from": from_sq,
            "to": to_sq,
            "fen": board.fen(),
            "is_check": board.is_check(),
            "is_mate": board.is_checkmate(),
        })

    scenes = [
        {
            "id": "hook",
            "kind": "hook",
            "badge": "LIVE ARENA STREAM · 3+0 BLITZ",
            "headline": "20 SECONDS LEFT",
            "accent": "SPOT THE MATE IN 3",
            "sub": "3+0 Blitz · @AlexBlitz vs @VikaChess",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz (2140)",
            "clock": "00:20",
            "fen": fen0,
            "arrow": None,
            "highlight": [],
            "eval_pct": 92,
            "eval_label": "M3",
            "move_badge": "LIVE ARENA MATCH",
            "narration": "Twenty seconds left on the clock. Watch this insane mate in three.",
            "min_duration": 2.8,
        },
        {
            "id": "sac",
            "kind": "move",
            "badge": "MOVE 1 · QUEEN SACRIFICE",
            "headline": "HE GAVE AWAY",
            "accent": "THE QUEEN!!",
            "sub": "Qd8+!! · Dragging the King onto d8",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz (2140)",
            "clock": "00:17",
            "fen": steps[0]["fen"],
            "arrow": [steps[0]["from"], steps[0]["to"]],
            "move_anim": [steps[0]["from"], steps[0]["to"]],
            "highlight": [steps[0]["from"], steps[0]["to"]],
            "check_sq": "e8",
            "eval_pct": 92,
            "eval_label": "M2",
            "move_badge": "Qd8+!! · BRILLIANT",
            "narration": "Queen d8, check!",
            "min_duration": 2.6,
        },
        {
            "id": "reply1",
            "kind": "move",
            "badge": "FORCED CAPTURE",
            "headline": "KING TAKES",
            "accent": "THE QUEEN",
            "sub": "Kxd8 · Walking into double check",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz (2140)",
            "clock": "00:15",
            "fen": steps[1]["fen"],
            "arrow": [steps[1]["from"], steps[1]["to"]],
            "move_anim": [steps[1]["from"], steps[1]["to"]],
            "highlight": [steps[1]["from"], steps[1]["to"]],
            "eval_pct": 94,
            "eval_label": "M2",
            "move_badge": "Kxd8",
            "narration": "King takes.",
            "min_duration": 1.6,
        },
        {
            "id": "dcheck",
            "kind": "move",
            "badge": "MOVE 2 · DOUBLE CHECK",
            "headline": "DISCOVERED",
            "accent": "DOUBLE CHECK!!",
            "sub": "Bg5+!! · Rook and Bishop both check",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz (2140)",
            "clock": "00:12",
            "fen": steps[2]["fen"],
            "arrow": [steps[2]["from"], steps[2]["to"]],
            "move_anim": [steps[2]["from"], steps[2]["to"]],
            "highlight": [steps[2]["from"], steps[2]["to"]],
            "check_sq": "d8",
            "eval_pct": 97,
            "eval_label": "M1",
            "move_badge": "Bg5+!! · DOUBLE CHECK",
            "narration": "Bishop g5, double check!",
            "min_duration": 2.6,
        },
        {
            "id": "reply2",
            "kind": "move",
            "badge": "ONLY LEGAL MOVE",
            "headline": "FORCED BACK",
            "accent": "TO E8",
            "sub": "Ke8 · Nowhere left to hide",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz (2140)",
            "clock": "00:10",
            "fen": steps[3]["fen"],
            "arrow": [steps[3]["from"], steps[3]["to"]],
            "move_anim": [steps[3]["from"], steps[3]["to"]],
            "highlight": [steps[3]["from"], steps[3]["to"]],
            "eval_pct": 99,
            "eval_label": "M1",
            "move_badge": "Ke8",
            "narration": "King retreats.",
            "min_duration": 1.6,
        },
        {
            "id": "mate",
            "kind": "mate",
            "badge": "@ALEXBLITZ WINS THE MATCH",
            "headline": "CHECKMATE!",
            "accent": "DOUBLE CHECK MATE",
            "sub": "Rd8# · @AlexBlitz finishes with a classic Reti mate",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz",
            "clock": "00:08",
            "fen": steps[4]["fen"],
            "arrow": [steps[4]["from"], steps[4]["to"]],
            "move_anim": [steps[4]["from"], steps[4]["to"]],
            "highlight": [steps[4]["from"], steps[4]["to"]],
            "check_sq": "e8",
            "eval_pct": 100,
            "eval_label": "#",
            "move_badge": "Rd8# · CHECKMATE",
            "narration": "Rook d8 checkmate! Alex Blitz seals the blitz match with a textbook finish!",
            "min_duration": 3.4,
        },
        {
            "id": "cta",
            "kind": "cta",
            "badge": "PLAY OR STREAM ON WEB3CHESS",
            "headline": "PLAY ON",
            "accent": "WEB3CHESS.ONLINE",
            "sub": "Free blitz & friend duels · Instant in Telegram",
            "top_player": "@VikaChess (2185)",
            "bottom_player": "@AlexBlitz",
            "clock": "00:08",
            "fen": steps[4]["fen"],
            "arrow": [steps[4]["from"], steps[4]["to"]],
            "highlight": [steps[4]["from"], steps[4]["to"]],
            "check_sq": "e8",
            "eval_pct": 100,
            "eval_label": "#",
            "move_badge": "WEB3CHESS.ONLINE",
            "narration": "Think you can win under blitz pressure? Play now on Web3Chess dot online.",
            "min_duration": 3.4,
        },
    ]

    desc, tags = build_seo_description_and_tags(
        hook_summary="20-second blitz match highlight ending in a Reti-style Qd8+!! Bg5+!! Rd8# double-check mate.",
        move_line="1.Qd8+!! Kxd8 2.Bg5+!! Ke8 3.Rd8#",
        theme="Blitz Chess",
        extra_tags=["chess stream", "blitz match highlight", "double check mate", "queen sacrifice"],
    )

    return {
        "id": "ugc-500-match-stream",
        "idea_id": "ugc-500-match-stream",
        "title": "20 Seconds Left: Blitz Match Ends in Insane Mate in 3!",
        "description": desc,
        "tags": tags,
        "cta_pill_text": "Web3Chess.online ↗",
        "canvas_style": select_canvas_style({"id": "ugc-500-match-stream", "category": "Product"}),
        "ugc_stream": {
            "stake_label": "BLITZ MATCH",
            "viewers_label": "LIVE MATCH",
            "white_handle": "@AlexBlitz",
            "black_handle": "@VikaChess",
        },
        "scenes": scenes,
    }


def _square_coords(sq_name: str, board_px: int = 776, flip: bool = False) -> Tuple[float, float]:
    file_idx = ord(sq_name[0]) - ord("a")
    rank_idx = 8 - int(sq_name[1])
    if flip:
        file_idx = 7 - file_idx
        rank_idx = 7 - rank_idx
    cell = board_px / 8.0
    return (file_idx + 0.5) * cell, (rank_idx + 0.5) * cell


def _build_arrow_payload(from_sq: str, to_sq: str, board_px: int, flip: bool = False) -> Dict[str, Any]:
    """Builds SVG path data for an arrow (L-shaped for knight moves, straight otherwise)."""
    x1, y1 = _square_coords(from_sq, board_px, flip=flip)
    x2, y2 = _square_coords(to_sq, board_px, flip=flip)
    df = abs(ord(to_sq[0]) - ord(from_sq[0]))
    dr = abs(int(to_sq[1]) - int(from_sq[1]))
    if sorted((df, dr)) == [1, 2]:
        # L-shaped knight path: travel along the 2-square axis first, then turn 90 degrees.
        if abs(x2 - x1) > abs(y2 - y1):
            cx, cy = x2, y1
        else:
            cx, cy = x1, y2
        d1x, d1y = cx - x1, cy - y1
        l1 = math.hypot(d1x, d1y) or 1.0
        sx, sy = x1 + (d1x / l1) * 14, y1 + (d1y / l1) * 14
        d2x, d2y = x2 - cx, y2 - cy
        l2 = math.hypot(d2x, d2y) or 1.0
        ex, ey = x2 - (d2x / l2) * 18, y2 - (d2y / l2) * 18
        total_len = max(10.0, (l1 - 14.0) + (l2 - 18.0))
        return {
            "d": f"M {sx:.1f} {sy:.1f} L {cx:.1f} {cy:.1f} L {ex:.1f} {ey:.1f}",
            "len": round(total_len, 1),
            "is_knight": True,
        }
    dx, dy = x2 - x1, y2 - y1
    dist = math.hypot(dx, dy) or 1.0
    sx, sy = x1 + (dx / dist) * 14, y1 + (dy / dist) * 14
    ex, ey = x2 - (dx / dist) * 18, y2 - (dy / dist) * 18
    return {
        "d": f"M {sx:.1f} {sy:.1f} L {ex:.1f} {ey:.1f}",
        "len": round(max(10.0, dist - 32.0), 1),
        "is_knight": False,
    }


def _find_move_between_fens(prev_fen: str, from_name: str, to_name: str, next_fen: str) -> Tuple[Optional[chess.Board], Optional[chess.Move]]:
    """Finds the legal chess.Move matching from->to between two FENs (handles promotions accurately)."""
    try:
        prev_board = chess.Board(prev_fen)
        next_board = chess.Board(next_fen)
        f_sq = chess.parse_square(from_name)
        t_sq = chess.parse_square(to_name)
    except Exception:
        return None, None
    next_piece = next_board.piece_at(t_sq)
    for mv in prev_board.legal_moves:
        if mv.from_square == f_sq and mv.to_square == t_sq:
            if mv.promotion is not None and next_piece is not None:
                if mv.promotion == next_piece.piece_type:
                    return prev_board, mv
            elif mv.promotion is None:
                return prev_board, mv
    return None, None


def _build_html_stage(
    script: Dict[str, Any],
    scenes: List[Dict[str, Any]],
    subtitles: List[Dict[str, Any]],
    aspect: str = "9:16",
    cta_pill_text: str = "Link in Bio ↗",
) -> str:
    """Builds the Web3Chess Ink stage (1080x1920 9:16 or 1920x1080 16:9) with official fonts & motion design."""
    brand = _load_brand_assets()
    ugc_cfg = script.get("ugc_stream")
    ugc_avatars = _load_ugc_avatars() if ugc_cfg else {"white": "", "black": ""}
    cstyle = script.get("canvas_style") or {
        "accent": "#D1FFCA",
        "glow": "rgba(209, 255, 202, 0.06)",
        "border": "rgba(255, 255, 255, 0.18)",
        "spotlight": "50% 18%",
        "frame": "glass-sharp",
        "header_mode": "impact-stack",
    }
    is_landscape = aspect == "16:9"
    stage_w, stage_h = (1920, 1080) if is_landscape else (WIDTH, HEIGHT)
    board_px = 744 if is_landscape else 776
    cell = board_px / 8.0
    flip = bool(scenes and chess.Board(scenes[0]["fen"]).turn == chess.BLACK)

    scenes_payload = []
    prev_fen: Optional[str] = None
    for idx, sc in enumerate(scenes):
        arrow = sc.get("arrow")
        arrow_coords = None
        if arrow and len(arrow) == 2:
            arrow_coords = _build_arrow_payload(arrow[0], arrow[1], board_px, flip=flip)

        move_anim = sc.get("move_anim")
        anim_coords = None
        captured_piece = None
        if move_anim and len(move_anim) == 2:
            f_file = ord(move_anim[0][0]) - ord("a")
            f_rank = 8 - int(move_anim[0][1])
            t_file = ord(move_anim[1][0]) - ord("a")
            t_rank = 8 - int(move_anim[1][1])
            if flip:
                f_file, f_rank = 7 - f_file, 7 - f_rank
                t_file, t_rank = 7 - t_file, 7 - t_rank
            anim_coords = {
                "to_sq": move_anim[1],
                "to_x": round((t_file + 0.5) * cell, 1),
                "to_y": round((t_rank + 0.5) * cell, 1),
                "badge_x": round((t_file + 1.0) * cell - 14, 1),
                "badge_y": round(t_rank * cell + 14, 1),
                "dx": (f_file - t_file) * cell,
                "dy": (f_rank - t_rank) * cell,
            }
            if prev_fen:
                prev_board, mv = _find_move_between_fens(prev_fen, move_anim[0], move_anim[1], sc["fen"])
                if prev_board and mv:
                    if prev_board.is_castling(mv):
                        rank_char = move_anim[0][1]
                        if chess.square_file(mv.to_square) > chess.square_file(mv.from_square):
                            r_from_name, r_to_name = f"h{rank_char}", f"f{rank_char}"
                        else:
                            r_from_name, r_to_name = f"a{rank_char}", f"d{rank_char}"
                        rf_file = ord(r_from_name[0]) - ord("a")
                        rf_rank = 8 - int(r_from_name[1])
                        rt_file = ord(r_to_name[0]) - ord("a")
                        rt_rank = 8 - int(r_to_name[1])
                        if flip:
                            rf_file, rf_rank = 7 - rf_file, 7 - rf_rank
                            rt_file, rt_rank = 7 - rt_file, 7 - rt_rank
                        anim_coords["rook_anim"] = {
                            "to_sq": r_to_name,
                            "dx": (rf_file - rt_file) * cell,
                            "dy": (rf_rank - rt_rank) * cell,
                        }
                    if mv.promotion is not None:
                        moving_p = prev_board.piece_at(mv.from_square)
                        if moving_p is not None:
                            anim_coords["promote_from_key"] = ("w" if moving_p.color == chess.WHITE else "b") + "P"
                    if prev_board.is_capture(mv):
                        cap_sq = (
                            chess.square(chess.square_file(mv.to_square), chess.square_rank(mv.from_square))
                            if prev_board.is_en_passant(mv)
                            else mv.to_square
                        )
                        cap_p = prev_board.piece_at(cap_sq)
                        if cap_p is not None:
                            c_file = chess.square_file(cap_sq)
                            c_rank = 7 - chess.square_rank(cap_sq)
                            if flip:
                                c_file, c_rank = 7 - c_file, 7 - c_rank
                            captured_piece = {
                                "key": ("w" if cap_p.color == chess.WHITE else "b") + cap_p.symbol().upper(),
                                "sq": chess.square_name(cap_sq),
                                "file": c_file,
                                "rank": c_rank,
                            }

        top_player = sc.get("top_player", "White" if flip else "Black")
        bottom_player = sc.get("bottom_player", "Black" if flip else "White")
        if flip and top_player == "You (Black)" and bottom_player == "Opponent":
            top_player, bottom_player = bottom_player, top_player

        scenes_payload.append({
            "idx": idx,
            "kind": sc["kind"],
            "start": sc["start"],
            "end": sc["end"],
            "duration": sc["duration"],
            "badge": sc["badge"],
            "headline": sc["headline"],
            "accent": sc["accent"],
            "sub": sc["sub"],
            "top_player": top_player,
            "bottom_player": bottom_player,
            "clock": sc.get("clock", "02:45"),
            "eval_pct": sc["eval_pct"],
            "eval_label": sc["eval_label"],
            "move_badge": sc["move_badge"],
            "highlight": sc.get("highlight") or [],
            "check_sq": sc.get("check_sq"),
            "arrow": arrow_coords,
            "anim": anim_coords,
            "captured_piece": captured_piece,
            "pieces": _board_pieces_payload(sc["fen"], flip=flip),
        })
        prev_fen = sc["fen"]

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  {brand["font_css"]}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: {stage_w}px;
    height: {stage_h}px;
    overflow: hidden;
    background: #000000;
    color: #F5F7FA;
    font-family: "W3 Body", -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
  }}
  .stage {{
    position: relative;
    width: {stage_w}px;
    height: {stage_h}px;
    background:
      radial-gradient(ellipse 75% 42% at {cstyle["spotlight"]}, {cstyle["glow"]}, transparent 70%),
      #000000;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 164px 68px 340px 68px;
  }}
  .stage.landscape {{
    display: grid;
    grid-template-columns: 820px 1fr;
    grid-template-rows: auto auto 1fr auto;
    column-gap: 64px;
    row-gap: 18px;
    padding: 56px 72px;
    align-items: center;
    background:
      radial-gradient(ellipse 52% 65% at 26% 50%, rgba(209, 255, 202, 0.07), transparent 72%),
      #000000;
  }}
  .stage.landscape .top-brand {{
    position: static;
    grid-column: 2;
    grid-row: 1;
    align-items: flex-start;
  }}
  .stage.landscape .dots {{ justify-content: flex-start; }}
  .stage.landscape .header {{
    grid-column: 2;
    grid-row: 2;
    text-align: left;
    margin: 0;
  }}
  .stage.landscape .headline {{ font-size: 74px; }}
  .stage.landscape .board-section {{
    grid-column: 1;
    grid-row: 1 / span 4;
    width: {board_px + 34}px;
  }}
  .stage.landscape .player-bar,
  .stage.landscape .footer-zone {{
    width: {board_px}px;
  }}
  .stage.landscape .footer-zone {{
    grid-column: 2;
    grid-row: 4;
    margin-left: 0;
    width: 100%;
  }}
  .stage.landscape .subtitles-wrap {{
    position: static;
    grid-column: 2;
    grid-row: 3;
    justify-content: flex-start;
    padding: 0;
  }}
  .stage.landscape .subtitle-box {{
    text-align: left;
    max-width: 100%;
    font-size: 32px;
  }}
  .landscape-hud {{
    display: none;
  }}
  .stage.landscape .landscape-hud {{
    display: flex;
    grid-column: 2;
    grid-row: 3;
    flex-direction: column;
    gap: 18px;
    align-self: center;
    width: 100%;
    max-width: 820px;
  }}
  .hud-card {{
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 26px 30px;
    border-radius: 18px;
    background: #0F0F0F;
    border: 1px solid rgba(255, 255, 255, 0.14);
  }}
  .hud-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
  }}
  .hud-label {{
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #9AA3B2;
  }}
  .hud-value {{
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 24px;
    font-weight: 700;
    color: #D1FFCA;
  }}
  .hud-divider {{
    height: 1px;
    background: rgba(255, 255, 255, 0.10);
  }}
  .hud-takeaway {{
    font-size: 24px;
    line-height: 1.38;
    font-weight: 500;
    color: #E5E7EB;
  }}
  .grain {{
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,{NOISE_SVG}");
    opacity: 0.035;
    pointer-events: none;
  }}
  .top-brand {{
    position: absolute;
    top: 78px;
    left: 68px;
    right: 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    z-index: 5;
  }}
  .brand-logo {{
    height: 50px;
    width: auto;
    display: block;
  }}
  .dots {{
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
  }}
  .dot {{
    width: 24px;
    height: 4px;
    border-radius: 999px;
    background: rgba(255,255,255,0.16);
  }}
  .dot.active {{
    background: #D1FFCA;
    width: 44px;
  }}
  .dot.done {{
    background: rgba(209, 255, 202, 0.45);
  }}
  .header {{
    width: 100%;
    text-align: center;
    z-index: 4;
    margin-top: 12px;
    margin-bottom: 24px;
  }}
  .eyebrow {{
    font-family: "W3 Body", sans-serif;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: #D1FFCA;
    margin-bottom: 10px;
  }}
  .headline {{
    font-family: "W3 Display", sans-serif;
    font-size: 82px;
    font-weight: 700;
    line-height: 0.90;
    letter-spacing: -0.01em;
    text-transform: uppercase;
    color: #FFFFFF;
  }}
  .headline .accent {{
    display: block;
    color: #D1FFCA;
  }}
  .subline {{
    margin-top: 12px;
    font-family: "W3 Body", sans-serif;
    font-size: 25px;
    color: #9AA3B2;
    font-weight: 500;
  }}
  .board-section {{
    width: 816px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    z-index: 4;
  }}
  .player-bar {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-left: 34px;
  }}
  .player-info {{
    display: flex;
    align-items: center;
    gap: 12px;
  }}
  .swatch {{
    width: 14px;
    height: 14px;
    border-radius: 4px;
  }}
  .swatch.black {{
    background: #27272A;
    border: 1px solid #52525B;
  }}
  .swatch.white {{
    background: #F5F7FA;
  }}
  .player-name {{
    font-size: 23px;
    font-weight: 600;
    color: #F5F7FA;
  }}
  .clock-pill {{
    padding: 5px 14px;
    border-radius: 8px;
    background: #121212;
    border: 1px solid rgba(209, 255, 202, 0.35);
    color: #D1FFCA;
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 21px;
    font-weight: 700;
  }}
  .clock-pill.dim {{
    border-color: rgba(255,255,255,0.14);
    color: #9AA3B2;
  }}
  .clock-pill.low-time {{
    background: rgba(225, 29, 72, 0.18);
    border-color: rgba(225, 29, 72, 0.72);
    color: #FDA4AF;
    box-shadow: 0 0 14px rgba(225, 29, 72, 0.28);
  }}
  .clock-pill.countdown {{
    background: rgba(250, 204, 21, 0.16);
    border-color: rgba(250, 204, 21, 0.72);
    color: #FDE047;
    box-shadow: 0 0 14px rgba(250, 204, 21, 0.25);
  }}
  .board-row {{
    display: flex;
    align-items: stretch;
    gap: 14px;
  }}
  .eval-wrap {{
    width: 20px;
    height: {board_px}px;
    border-radius: 6px;
    background: #121212;
    border: 1px solid rgba(255,255,255,0.16);
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }}
  .eval-fill {{
    width: 100%;
    background: #F5F7FA;
  }}
  .board-wrap {{
    position: relative;
    width: {board_px}px;
    height: {board_px}px;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.18);
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.9);
  }}
  .sq-grid {{
    display: grid;
    grid-template-columns: repeat(8, {cell}px);
    grid-template-rows: repeat(8, {cell}px);
    width: {board_px}px;
    height: {board_px}px;
  }}
  .sq {{
    position: relative;
    width: {cell}px;
    height: {cell}px;
  }}
  .sq.light {{ background: #EAE6DF; }}
  .sq.dark  {{ background: #464D5B; }}
  .sq.hl.light {{ background: #D1FFCA; }}
  .sq.hl.dark  {{ background: #5B8C68; }}
  .sq.check {{ background: #E11D48 !important; box-shadow: inset 0 0 22px rgba(0,0,0,0.55); }}
  .coord-rank {{
    position: absolute;
    top: 4px;
    left: 5px;
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 13px;
    font-weight: 700;
    opacity: 0.65;
  }}
  .coord-file {{
    position: absolute;
    bottom: 3px;
    right: 5px;
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 13px;
    font-weight: 700;
    opacity: 0.65;
  }}
  .sq.light .coord-rank, .sq.light .coord-file {{ color: #333842; }}
  .sq.dark  .coord-rank, .sq.dark  .coord-file {{ color: #EAE6DF; }}
  .pieces-layer {{
    position: absolute;
    inset: 0;
    pointer-events: none;
  }}
  .piece {{
    position: absolute;
    width: {cell}px;
    height: {cell}px;
    padding: 4px;
    filter: drop-shadow(0 3px 5px rgba(0,0,0,0.38));
  }}
  .arrow-layer {{
    position: absolute;
    inset: 0;
    pointer-events: none;
  }}
  /* Bottom Status / Dual-Action CTA */
  .footer-zone {{
    width: 776px;
    margin-left: 34px;
    margin-top: 22px;
    z-index: 5;
  }}
  .move-strip {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 22px;
    border-radius: 12px;
    background: #121212;
    border: 1px solid rgba(255,255,255,0.14);
  }}
  .move-notation {{
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 24px;
    font-weight: 700;
    color: #D1FFCA;
    letter-spacing: 0.03em;
  }}
  .eval-tag {{
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 20px;
    font-weight: 700;
    color: #9AA3B2;
  }}
  /* Official Dual-Action Bar from CANVAS_STYLE_GUIDE.md §4 */
  .action-wrap {{
    display: none;
    flex-direction: column;
    gap: 10px;
  }}
  .action-panel {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 14px 12px 24px;
    border-radius: 14px;
    background: #121212;
    border: 1px solid rgba(255,255,255,0.18);
  }}
  .action-cta {{
    font-size: 26px;
    font-weight: 700;
    color: #FFFFFF;
  }}
  .action-pill {{
    padding: 12px 22px;
    border-radius: 10px;
    background: #D1FFCA;
    color: #000000;
    font-size: 23px;
    font-weight: 700;
  }}
  .compliance-note {{
    font-size: 16px;
    color: #9AA3B2;
    text-align: center;
    font-weight: 500;
  }}
  /* Burned-in Subtitles (safe above YouTube Shorts bottom bar, centered) */
  .subtitles-wrap {{
    position: absolute;
    left: 88px;
    right: 88px;
    bottom: 340px;
    display: flex;
    justify-content: center;
    z-index: 10;
    pointer-events: none;
  }}
  .subtitle-box {{
    display: inline-flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 11px;
    padding: 12px 24px;
    border-radius: 12px;
    background: rgba(10, 10, 10, 0.90);
    border: 1px solid rgba(255, 255, 255, 0.14);
    font-family: "W3 Body", sans-serif;
    font-size: 38px;
    font-weight: 700;
    line-height: 1.18;
    text-align: center;
    color: #F5F7FA;
  }}
  .subtitle-box .hi {{
    color: #D1FFCA;
  }}
  .hl-word {{
    display: inline-block;
    margin-right: 0.22em;
  }}
  .move-stamp {{
    position: absolute;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    display: none;
    align-items: center;
    justify-content: center;
    font-family: "W3 Body", sans-serif;
    font-size: 16px;
    font-weight: 800;
    transform: translate(-50%, -50%) scale(0);
    box-shadow: 0 4px 14px rgba(0,0,0,0.65);
    z-index: 6;
  }}
  .move-stamp.brilliant {{ background: #D1FFCA; color: #000000; }}
  .move-stamp.mate      {{ background: #E11D48; color: #FFFFFF; }}
  /* UGC Live Streamer PiP HUD */
  .ugc-cams {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    width: {board_px}px;
    margin-left: 34px;
    margin-bottom: 14px;
    z-index: 6;
  }}
  .stage.landscape .ugc-cams {{
    margin-left: 0;
    width: 100%;
    grid-column: 2;
  }}
  .cam-card {{
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 12px 6px 6px;
    border-radius: 12px;
    background: #121212;
    border: 1px solid rgba(255,255,255,0.16);
  }}
  .cam-card.active {{ border-color: #D1FFCA; box-shadow: 0 0 18px rgba(209,255,202,0.18); }}
  .cam-avatar {{
    width: 56px;
    height: 56px;
    border-radius: 9px;
    object-fit: cover;
    display: block;
    background: #1F1F1F;
  }}
  .cam-meta {{ display: flex; flex-direction: column; gap: 2px; }}
  .cam-handle {{ font-size: 16px; font-weight: 700; color: #F5F7FA; }}
  .cam-role {{ font-size: 12px; font-weight: 600; color: #9AA3B2; text-transform: uppercase; letter-spacing: 0.06em; }}
  .stream-pill {{
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(225, 29, 72, 0.16);
    border: 1px solid rgba(225, 29, 72, 0.55);
    font-family: "JetBrains Mono", "SF Mono", monospace;
    font-size: 14px;
    font-weight: 800;
    color: #F5F7FA;
    letter-spacing: 0.06em;
  }}
  .live-dot {{
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #E11D48;
  }}
</style>
</head>
<body>
<div class="stage{' landscape' if is_landscape else ''}" id="stage">
  <div class="grain"></div>
  <div class="top-brand">
    {brand["logo_svg"] or '<div style="font-weight:800;font-size:28px;">CHESS</div>'}
    <div class="dots" id="dots"></div>
  </div>
  <div class="header" id="header">
    <div class="eyebrow" id="badge"></div>
    <div class="headline">
      <span id="hl-main"></span>
      <span class="accent" id="hl-accent"></span>
    </div>
    <div class="subline" id="subline"></div>
  </div>
  {"" if not ugc_cfg else f'''<div class="ugc-cams">
    <div class="cam-card active" id="cam-white">
      {f'<img class="cam-avatar" src="{ugc_avatars["white"]}" alt="White streamer" />' if ugc_avatars["white"] else '<div class="cam-avatar"></div>'}
      <div class="cam-meta">
        <span class="cam-handle">{ugc_cfg["white_handle"]}</span>
        <span class="cam-role" id="cam-white-role">White · Streaming</span>
      </div>
    </div>
    <div class="stream-pill"><span class="live-dot"></span><span>{ugc_cfg["stake_label"]} · {ugc_cfg["viewers_label"]}</span></div>
    <div class="cam-card" id="cam-black">
      {f'<img class="cam-avatar" src="{ugc_avatars["black"]}" alt="Black streamer" />' if ugc_avatars["black"] else '<div class="cam-avatar"></div>'}
      <div class="cam-meta">
        <span class="cam-handle">{ugc_cfg["black_handle"]}</span>
        <span class="cam-role">Black · Streaming</span>
      </div>
    </div>
  </div>'''}
  <div class="board-section" id="board-card">
    <div class="player-bar">
      <div class="player-info">
        <div class="swatch {'white' if flip else 'black'}"></div>
        <div class="player-name" id="top-player">{'White' if flip else 'Black'}</div>
      </div>
      <div class="clock-pill dim" id="top-clock">02:51</div>
    </div>
    <div class="board-row">
      <div class="eval-wrap" style="{'justify-content:flex-start;' if flip else ''}">
        <div class="eval-fill" id="eval-fill" style="height:50%"></div>
      </div>
      <div class="board-wrap">
        <div class="sq-grid" id="sq-grid"></div>
        <div class="pieces-layer" id="pieces-layer"></div>
        <svg class="arrow-layer" id="arrow-layer" viewBox="0 0 {board_px} {board_px}">
          <defs>
            <marker id="arrowHead" markerWidth="4.2" markerHeight="4.2" refX="2.4" refY="2" orient="auto">
              <path d="M0,0.4 L3.2,2 L0,3.6 Z" fill="#D1FFCA" />
            </marker>
          </defs>
          <circle id="impact-ring" cx="0" cy="0" r="10" fill="none" stroke="#D1FFCA" stroke-width="5" style="display:none" />
          <path id="tactic-arrow" d="" fill="none" stroke="#D1FFCA" stroke-width="11"
                stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.92" marker-end="url(#arrowHead)" style="display:none" />
        </svg>
        <div class="move-stamp" id="move-stamp"></div>
      </div>
    </div>
    <div class="player-bar">
      <div class="player-info">
        <div class="swatch {'black' if flip else 'white'}"></div>
        <div class="player-name" id="bottom-player">{'Black' if flip else 'White'}</div>
      </div>
      <div class="clock-pill" id="clock-pill">02:47</div>
    </div>
  </div>
  <div class="footer-zone">
    <div class="move-strip" id="move-strip">
      <span class="move-notation" id="move-pill"></span>
      <span class="eval-tag" id="eval-score"></span>
    </div>
    <div class="action-wrap" id="cta-banner">
      <div class="action-panel">
        <span class="action-cta">Play &amp; Train in Telegram</span>
        <span class="action-pill">{cta_pill_text}</span>
      </div>
      <div class="compliance-note">Search @chess_matbot on Telegram · Free &amp; USDT (18+ where permitted)</div>
    </div>
  </div>
  <div class="landscape-hud" id="landscape-hud" style="display:none">
    <div class="hud-card">
      <div class="hud-row">
        <span class="hud-label" id="hud-turn-label">Position</span>
        <span class="hud-value" id="hud-eval-label">EVAL 0.0</span>
      </div>
      <div class="hud-divider"></div>
      <div class="hud-takeaway" id="hud-takeaway"></div>
    </div>
  </div>
  <div class="subtitles-wrap" id="sub-wrap">
    <div class="subtitle-box" id="sub-box"></div>
  </div>
</div>

<script>
const PIECE_SVGS = {json.dumps(brand["pieces"])};
const SCENES = {json.dumps(scenes_payload)};
const SUBS = {json.dumps(subtitles)};
const TOTAL_DUR = {scenes[-1]["end"] if scenes else 1.0};
const CELL = {cell};
const FLIP = {"true" if flip else "false"};

const sqGrid = document.getElementById("sq-grid");
const sqEls = {{}};
for (let r = 0; r < 8; r++) {{
  for (let f = 0; f < 8; f++) {{
    const rankNum = FLIP ? (r + 1) : (8 - r);
    const fileCode = FLIP ? (7 - f) : f;
    const sqName = String.fromCharCode(97 + fileCode) + String(rankNum);
    const el = document.createElement("div");
    el.className = "sq " + (((r + f) % 2 === 1) ? "dark" : "light");
    if (f === 0) {{
      const cr = document.createElement("span");
      cr.className = "coord-rank";
      cr.textContent = String(rankNum);
      el.appendChild(cr);
    }}
    if (r === 7) {{
      const cf = document.createElement("span");
      cf.className = "coord-file";
      cf.textContent = String.fromCharCode(97 + fileCode);
      el.appendChild(cf);
    }}
    sqGrid.appendChild(el);
    sqEls[sqName] = el;
  }}
}}

const dotsEl = document.getElementById("dots");
SCENES.forEach(() => {{
  const d = document.createElement("div");
  d.className = "dot";
  dotsEl.appendChild(d);
}});

let lastSceneIdx = -1;
let prevEvalPct = 50;
let animatedPieceEl = null;
let animatedRookEl = null;
let capturedPieceEl = null;
let promoteFromHtml = "";
let promotedToHtml = "";
let currentPiecePromoState = "";

function easeOutCubic(x) {{
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
}}

function renderPieces(sc) {{
  const layer = document.getElementById("pieces-layer");
  layer.innerHTML = "";
  animatedPieceEl = null;
  animatedRookEl = null;
  capturedPieceEl = null;
  promoteFromHtml = "";
  promotedToHtml = "";
  currentPiecePromoState = "";
  if (sc.captured_piece) {{
    const capDiv = document.createElement("div");
    capDiv.className = "piece";
    capDiv.style.left = (sc.captured_piece.file * CELL) + "px";
    capDiv.style.top = (sc.captured_piece.rank * CELL) + "px";
    capDiv.innerHTML = PIECE_SVGS[sc.captured_piece.key] || "";
    capturedPieceEl = capDiv;
    layer.appendChild(capDiv);
  }}
  sc.pieces.forEach((p) => {{
    const div = document.createElement("div");
    div.className = "piece";
    div.style.left = (p.file * CELL) + "px";
    div.style.top = (p.rank * CELL) + "px";
    const isMovingTarget = sc.anim && sc.anim.to_sq === p.sq;
    if (isMovingTarget && sc.anim.promote_from_key) {{
      promoteFromHtml = PIECE_SVGS[sc.anim.promote_from_key] || "";
      promotedToHtml = PIECE_SVGS[p.key] || "";
      currentPiecePromoState = "pawn";
      div.innerHTML = promoteFromHtml;
    }} else {{
      div.innerHTML = PIECE_SVGS[p.key] || "";
    }}
    if (isMovingTarget) {{
      animatedPieceEl = div;
    }}
    if (sc.anim && sc.anim.rook_anim && sc.anim.rook_anim.to_sq === p.sq) {{
      animatedRookEl = div;
    }}
    layer.appendChild(div);
  }});
}}

window.__setTime = function(t) {{
  let sc = SCENES[SCENES.length - 1];
  for (let i = 0; i < SCENES.length; i++) {{
    if (t >= SCENES[i].start && t < SCENES[i].end) {{
      sc = SCENES[i];
      break;
    }}
  }}
  const localT = Math.max(0, t - sc.start);
  const introP = easeOutCubic(localT / 0.40);
  const slideP = easeOutCubic(localT / 0.34);
  const outroP = (sc.end - t < 0.22) ? Math.max(0, (sc.end - t) / 0.22) : 1.0;

  const parseClock = (str) => {{
    const m = /^(\\d+):(\\d+)$/.exec(String(str || "").trim());
    return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : null;
  }};
  const fmtClock = (sec) => {{
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return mm + ":" + ss;
  }};
  const fillWords = (elId, text) => {{
    const el = document.getElementById(elId);
    el.innerHTML = "";
    String(text || "").split(/\\s+/).filter(Boolean).forEach((w) => {{
      const sp = document.createElement("span");
      sp.className = "hl-word";
      sp.textContent = w;
      el.appendChild(sp);
    }});
  }};

  if (sc.idx !== lastSceneIdx) {{
    if (lastSceneIdx >= 0) prevEvalPct = SCENES[lastSceneIdx].eval_pct;
    lastSceneIdx = sc.idx;
    document.getElementById("badge").textContent = sc.badge;
    fillWords("hl-main", sc.headline);
    fillWords("hl-accent", sc.accent);
    document.getElementById("subline").textContent = sc.sub;
    document.getElementById("top-player").textContent = sc.top_player;
    document.getElementById("bottom-player").textContent = sc.bottom_player;
    const topClockEl = document.getElementById("top-clock");
    if (topClockEl) topClockEl.textContent = sc.clock;
    const hudTurn = document.getElementById("hud-turn-label");
    const hudEval = document.getElementById("hud-eval-label");
    const hudTake = document.getElementById("hud-takeaway");
    if (hudTurn) hudTurn.textContent = sc.badge || "ANALYSIS";
    if (hudEval) hudEval.textContent = "EVAL " + (sc.eval_label || "0.0");
    if (hudTake) hudTake.textContent = sc.sub || "";
    const clockPillEl = document.getElementById("clock-pill");
    clockPillEl.textContent = sc.clock;
    clockPillEl.classList.toggle("low-time", Boolean(sc.low_time));
    clockPillEl.classList.toggle("countdown", sc.kind === "countdown");
    document.getElementById("eval-score").textContent = "EVAL " + sc.eval_label;
    document.getElementById("move-pill").textContent = sc.move_badge;
    document.getElementById("cta-banner").style.display = (sc.kind === "cta") ? "flex" : "none";
    document.getElementById("move-strip").style.display = (sc.kind === "cta") ? "none" : "flex";

    Object.entries(sqEls).forEach(([sqName, el]) => {{
      el.classList.remove("hl", "check");
      if (sc.highlight && sc.highlight.includes(sqName)) el.classList.add("hl");
      if (sc.check_sq && sc.check_sq === sqName && !sc.anim) el.classList.add("check");
    }});

    renderPieces(sc);

    const arrowEl = document.getElementById("tactic-arrow");
    if (sc.arrow) {{
      arrowEl.setAttribute("d", sc.arrow.d || "");
      arrowEl.style.strokeDasharray = String(sc.arrow.len || 0);
      arrowEl.style.display = "block";
    }} else {{
      arrowEl.style.display = "none";
    }}

    const wRole = document.getElementById("cam-white-role");
    const bCam = document.getElementById("cam-black");
    if (wRole && bCam) {{
      const won = (sc.kind === "mate" || sc.kind === "cta");
      wRole.textContent = won ? "WINNER · GG!" : "White · Streaming";
      wRole.style.color = won ? "#D1FFCA" : "#9AA3B2";
      bCam.style.opacity = won ? "0.48" : "1";
    }}

    Array.from(dotsEl.children).forEach((d, i) => {{
      d.className = "dot" + (i === sc.idx ? " active" : (i < sc.idx ? " done" : ""));
    }});
  }}

  if (sc.kind === "countdown") {{
    const rem = Math.max(1, (sc.countdown_from || 3) - Math.floor(localT));
    document.getElementById("clock-pill").textContent = "00:0" + rem;
    document.getElementById("move-pill").textContent = "GUESS NOW · " + rem + "s";
  }} else if (sc.kind === "hook" || sc.kind === "move") {{
    const baseSec = parseClock(sc.clock);
    if (baseSec !== null) {{
      document.getElementById("clock-pill").textContent = fmtClock(baseSec - Math.floor(localT));
    }}
  }} else {{
    document.getElementById("clock-pill").textContent = sc.clock;
  }}

  const arrowEl = document.getElementById("tactic-arrow");
  if (sc.arrow && sc.arrow.len) {{
    const arrowP = Math.max(0, Math.min(1, (localT - 0.12) / 0.30));
    const arrowEase = 1 - Math.pow(1 - arrowP, 3);
    arrowEl.style.strokeDasharray = String(sc.arrow.len);
    arrowEl.style.strokeDashoffset = (sc.arrow.len * (1 - arrowEase)).toFixed(1);
  }}

  const ringEl = document.getElementById("impact-ring");
  if (sc.anim) {{
    const ringT = (localT - 0.28) / 0.67;
    if (ringT >= 0 && ringT <= 1) {{
      const ringEase = 1 - Math.pow(1 - ringT, 2);
      ringEl.setAttribute("cx", sc.anim.to_x);
      ringEl.setAttribute("cy", sc.anim.to_y);
      ringEl.setAttribute("r", (12 + 44 * ringEase).toFixed(1));
      ringEl.setAttribute("stroke", sc.kind === "mate" ? "#E11D48" : "#D1FFCA");
      ringEl.setAttribute("stroke-opacity", (0.85 * (1 - ringT)).toFixed(3));
      ringEl.style.display = "block";
    }} else {{
      ringEl.style.display = "none";
    }}
  }} else {{
    ringEl.style.display = "none";
  }}

  const stampEl = document.getElementById("move-stamp");
  const isBlunder = Boolean(sc.move_badge && sc.move_badge.includes("??"));
  if (sc.anim && (sc.kind === "mate" || isBlunder || (sc.move_badge && sc.move_badge.includes("!")))) {{
    stampEl.textContent = sc.kind === "mate" ? "#" : (isBlunder ? "??" : "!!");
    stampEl.className = "move-stamp " + ((sc.kind === "mate" || isBlunder) ? "mate" : "brilliant");
    stampEl.style.left = sc.anim.badge_x + "px";
    stampEl.style.top = sc.anim.badge_y + "px";
    const stT = Math.max(0, Math.min(1, (localT - 0.24) / 0.22));
    const stScale = stT < 0.7 ? (0.4 + (stT / 0.7) * 0.78) : (1.18 - ((stT - 0.7) / 0.3) * 0.18);
    stampEl.style.opacity = String(stT * outroP);
    stampEl.style.transform = `translate(-50%, -50%) scale(${{stScale.toFixed(3)}})`;
    stampEl.style.display = "flex";
  }} else {{
    stampEl.style.display = "none";
  }}

  if (sc.check_sq && sqEls[sc.check_sq]) {{
    if (!sc.anim || slideP >= 0.72) {{
      sqEls[sc.check_sq].classList.add("check");
    }} else {{
      sqEls[sc.check_sq].classList.remove("check");
    }}
  }}

  if (animatedPieceEl && sc.anim) {{
    const tx = sc.anim.dx * (1 - slideP);
    const ty = sc.anim.dy * (1 - slideP);
    animatedPieceEl.style.transform = `translate(${{tx.toFixed(1)}}px, ${{ty.toFixed(1)}}px)`;
    if (promoteFromHtml && promotedToHtml) {{
      const wantState = slideP >= 0.72 ? "promo" : "pawn";
      if (wantState !== currentPiecePromoState) {{
        currentPiecePromoState = wantState;
        animatedPieceEl.innerHTML = wantState === "promo" ? promotedToHtml : promoteFromHtml;
      }}
    }}
  }}
  if (animatedRookEl && sc.anim && sc.anim.rook_anim) {{
    const rtx = sc.anim.rook_anim.dx * (1 - slideP);
    const rty = sc.anim.rook_anim.dy * (1 - slideP);
    animatedRookEl.style.transform = `translate(${{rtx.toFixed(1)}}px, ${{rty.toFixed(1)}}px)`;
  }}
  if (capturedPieceEl) {{
    if (slideP >= 0.85) {{
      capturedPieceEl.style.opacity = "0";
      capturedPieceEl.style.display = "none";
    }} else if (slideP >= 0.62) {{
      capturedPieceEl.style.display = "block";
      capturedPieceEl.style.opacity = String(Math.max(0, 1 - (slideP - 0.62) / 0.23).toFixed(3));
    }} else {{
      capturedPieceEl.style.display = "block";
      capturedPieceEl.style.opacity = "1";
    }}
  }}
  const boardCard = document.getElementById("board-card");
  if (boardCard && sc.anim && (sc.kind === "mate" || (sc.move_badge && sc.move_badge.includes("!")))) {{
    const pulseT = (localT >= 0.24 && localT <= 0.58)
      ? Math.sin(((localT - 0.24) / 0.34) * Math.PI) * 0.012
      : 0;
    boardCard.style.transform = `scale(${{(1 + pulseT).toFixed(4)}})`;
  }} else if (boardCard) {{
    boardCard.style.transform = "scale(1)";
  }}

  const hdr = document.getElementById("header");
  hdr.style.opacity = String(Math.min(1, introP * 1.2) * outroP);
  hdr.style.transform = `translateY(${{(1 - introP) * 14}}px)`;

  const words = hdr.querySelectorAll(".hl-word");
  words.forEach((sp, idx) => {{
    const wP = Math.max(0, Math.min(1, (localT - idx * 0.05) / 0.24));
    const wE = 1 - Math.pow(1 - wP, 3);
    sp.style.opacity = String(wE * outroP);
    sp.style.transform = `translateY(${{((1 - wE) * 10).toFixed(1)}}px)`;
    sp.style.filter = `blur(${{((1 - wE) * 4).toFixed(1)}}px)`;
  }});

  const curEval = prevEvalPct + (sc.eval_pct - prevEvalPct) * introP;
  document.getElementById("eval-fill").style.height = curEval.toFixed(1) + "%";

  const stage = document.getElementById("stage");
  if (TOTAL_DUR - t < 0.32) {{
    stage.style.opacity = String(Math.max(0.15, (TOTAL_DUR - t) / 0.32));
  }} else if (t < 0.20) {{
    stage.style.opacity = String(Math.max(0.25, t / 0.20));
  }} else {{
    stage.style.opacity = "1";
  }}

  let activeCue = null;
  for (let i = 0; i < SUBS.length; i++) {{
    if (t >= SUBS[i].start && t <= SUBS[i].end) {{
      activeCue = SUBS[i];
      break;
    }}
  }}
  const subWrap = document.getElementById("sub-wrap");
  const subBox = document.getElementById("sub-box");
  if (activeCue) {{
    subWrap.style.display = "flex";
    if (activeCue.words && activeCue.words.length) {{
      subBox.innerHTML = activeCue.words.map((w) => {{
        const active = (t >= w.start && t <= w.end);
        return active ? `<span class="hi">${{w.text}}</span>` : `<span>${{w.text}}</span>`;
      }}).join("");
    }} else {{
      const words = activeCue.text.split(" ");
      const cueDur = Math.max(0.1, activeCue.end - activeCue.start);
      const activeWordIdx = Math.min(words.length - 1, Math.floor(((t - activeCue.start) / cueDur) * words.length));
      subBox.innerHTML = words.map((w, idx) => idx === activeWordIdx ? `<span class="hi">${{w}}</span>` : `<span>${{w}}</span>`).join("");
    }}
  }} else {{
    subWrap.style.display = "none";
  }}
}};

window.__renderCover = function() {{
  window.__setTime(0.65);
  const hookSc = SCENES[0] || {{}};
  const isGuess = String(hookSc.badge || "").toUpperCase().includes("GUESS THE ELO");
  const isTrap = String(hookSc.badge || "").toUpperCase().includes("TRAP") || String(hookSc.badge || "").toUpperCase().includes("DEBATE");
  const tacticSc = isGuess ? null : (SCENES.find((s) => s.arrow && s.anim) || SCENES[1] || SCENES[0]);
  const arrowEl = document.getElementById("tactic-arrow");
  const ringEl = document.getElementById("impact-ring");
  const stampEl = document.getElementById("move-stamp");
  if (tacticSc && tacticSc.arrow) {{
    arrowEl.setAttribute("d", tacticSc.arrow.d || "");
    arrowEl.style.strokeDasharray = String(tacticSc.arrow.len || 0);
    arrowEl.style.strokeDashoffset = "0";
    arrowEl.style.display = "block";
  }} else {{
    arrowEl.style.display = "none";
  }}
  if (tacticSc && tacticSc.anim && !isTrap) {{
    ringEl.setAttribute("cx", tacticSc.anim.to_x);
    ringEl.setAttribute("cy", tacticSc.anim.to_y);
    ringEl.setAttribute("r", "44");
    ringEl.setAttribute("stroke", "#D1FFCA");
    ringEl.setAttribute("stroke-opacity", "0.9");
    ringEl.style.display = "block";

    stampEl.textContent = tacticSc.kind === "mate" ? "#" : "!";
    stampEl.className = "move-stamp " + (tacticSc.kind === "mate" ? "mate" : "brilliant");
    stampEl.style.left = tacticSc.anim.badge_x + "px";
    stampEl.style.top = tacticSc.anim.badge_y + "px";
    stampEl.style.opacity = "1";
    stampEl.style.transform = "translate(-50%, -50%) scale(1.12)";
    stampEl.style.display = "flex";
  }} else {{
    ringEl.style.display = "none";
    stampEl.style.display = "none";
  }}
  const boardCard = document.getElementById("board-card");
  if (boardCard) {{
    boardCard.style.boxShadow = "0 0 110px rgba(209, 255, 202, 0.16)";
  }}
  const isLand = document.getElementById("stage").classList.contains("landscape");
  const hudEl = document.getElementById("landscape-hud");
  if (hudEl && isLand) {{
    hudEl.style.display = "flex";
    const hudTurn = document.getElementById("hud-turn-label");
    const hudEval = document.getElementById("hud-eval-label");
    const hudTake = document.getElementById("hud-takeaway");
    if (hudTurn) hudTurn.textContent = hookSc.move_badge || hookSc.badge || "ANALYSIS";
    if (hudEval) hudEval.textContent = "EVAL " + (hookSc.eval_label || "0.0");
    if (hudTake) {{
      hudTake.textContent = isGuess
        ? "Judge the position and lock in your Elo guess before the reveal"
        : isTrap
          ? "Spot the tactical punishment before watching the line"
          : "Calculate the forcing continuation before the reveal";
    }}
  }}
  document.getElementById("sub-wrap").style.display = "none";
  document.getElementById("move-strip").style.display = "none";
  document.getElementById("cta-banner").style.display = "flex";
}};
</script>
</body>
</html>"""


def _safe_screenshot(page: Any, quality: int) -> bytes:
    """Captures a JPEG frame with disabled animations and one retry on transient Playwright timeout."""
    for attempt in range(2):
        try:
            return page.screenshot(type="jpeg", quality=quality, animations="disabled", timeout=15000)
        except Exception:
            if attempt == 1:
                raise
    raise RuntimeError("unreachable")


def _find_fallback_chromium() -> Optional[str]:
    """Finds the newest installed Playwright or system Chromium/Chrome binary when the expected revision is missing."""
    explicit = (os.getenv("W3_CHROMIUM_EXECUTABLE_PATH") or "").strip()
    if explicit and Path(explicit).is_file() and os.access(explicit, os.X_OK):
        return explicit

    roots: List[Path] = []
    env_dir = os.getenv("PLAYWRIGHT_BROWSERS_PATH")
    if env_dir and env_dir != "0":
        roots.append(Path(env_dir))
    roots.extend([
        Path.home() / "Library" / "Caches" / "ms-playwright",
        Path.home() / ".cache" / "ms-playwright",
    ])
    candidates: List[Tuple[int, Path]] = []
    for root in roots:
        if not root.exists():
            continue
        for pat in (
            "chromium_headless_shell-*/chrome-headless-shell*/chrome-headless-shell",
            "chromium-*/chrome-*/chrome",
            "chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium",
        ):
            for match in root.glob(pat):
                if match.is_file() and os.access(match, os.X_OK):
                    rev_m = re.search(r"-(\d+)", match.parts[-3] if len(match.parts) >= 3 else str(match))
                    rev = int(rev_m.group(1)) if rev_m else 0
                    # Prefer headless shell over full Chromium at equal revision
                    score = rev * 2 + (1 if "headless_shell" in str(match) else 0)
                    candidates.append((score, match))
    if candidates:
        candidates.sort(key=lambda pair: pair[0], reverse=True)
        return str(candidates[0][1])

    system_paths = [
        Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
        Path("/Applications/Chromium.app/Contents/MacOS/Chromium"),
        Path("/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"),
    ]
    for bin_name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        found = shutil.which(bin_name)
        if found:
            system_paths.append(Path(found))
    for sys_bin in system_paths:
        if sys_bin.is_file() and os.access(sys_bin, os.X_OK):
            return str(sys_bin)
    return None


def _launch_chromium(p: Any) -> Any:
    """Launches Playwright Chromium, falling back to another cached Playwright revision if missing."""
    try:
        return p.chromium.launch(headless=True)
    except Exception as exc:
        if "Executable doesn't exist" not in str(exc):
            raise
        fallback = _find_fallback_chromium()
        if not fallback:
            raise
        logger.warning("Default Playwright Chromium missing; falling back to %s", fallback)
        return p.chromium.launch(headless=True, executable_path=fallback)


def render_short(
    script: Optional[Dict[str, Any]] = None,
    out_dir: Optional[Path] = None,
    aspect: str = "9:16",
    cta_pill_text: str = "Link in Bio ↗",
) -> Dict[str, Any]:
    """Renders a complete 30fps video (1080x1920 9:16 or 1920x1080 16:9) with neural voice-over, subtitles, and beat."""
    spec = script or build_morphy_opera_script()
    slug = spec["id"]
    target_dir = out_dir or (STATE_SHORTS / (f"{slug}-16x9" if aspect == "16:9" else slug))
    target_dir.mkdir(parents=True, exist_ok=True)
    vp_w, vp_h = (1920, 1080) if aspect == "16:9" else (WIDTH, HEIGHT)

    audio_m4a = target_dir / "audio.m4a"
    audio_info = audio_studio.master_audio_track(spec["scenes"], audio_m4a, cache_dir=AUDIO_CACHE)
    scenes = audio_info["scenes"]
    subtitles = audio_info["subtitles"]
    total_dur = audio_info["total_duration"]

    html_str = _build_html_stage(
        spec,
        scenes,
        subtitles,
        aspect=aspect,
        cta_pill_text=spec.get("cta_pill_text") or cta_pill_text,
    )
    stage_html = target_dir / "stage.html"
    stage_html.write_text(html_str, encoding="utf-8")

    ffmpeg = audio_studio.get_ffmpeg_bin()
    mp4_path = target_dir / "short.mp4"
    tmp_mp4 = target_dir / "short.tmp.mp4"
    cover_path = target_dir / "cover.jpg"

    total_frames = int(math.ceil(total_dur * FPS))
    ffmpeg_cmd = [
        ffmpeg, "-y",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-r", str(FPS), "-i", "-",
        "-i", str(audio_m4a),
        "-c:v", "libx264", "-profile:v", "high", "-level", "4.1",
        "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-crf", str(CRF), "-g", str(FPS * 2),
        "-c:a", "copy",
        "-movflags", "+faststart",
        "-shortest",
        str(tmp_mp4),
    ]

    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None
    browser = None
    try:
        with sync_playwright() as p:
            browser = _launch_chromium(p)
            try:
                page = browser.new_page(viewport={"width": vp_w, "height": vp_h}, device_scale_factor=1)
                page.goto(stage_html.as_uri(), wait_until="load")

                # Flash the high-contrast Brand Cover Thumbnail on the opening 2 frames (~66ms) for Shorts feed pickers
                page.evaluate("window.__renderCover()")
                cover_jpg = _safe_screenshot(page, quality=95)
                cover_path.write_bytes(cover_jpg)
                for _ in range(2):
                    try:
                        proc.stdin.write(cover_jpg)
                    except BrokenPipeError:
                        break

                for frame_idx in range(total_frames):
                    t = frame_idx / float(FPS)
                    page.evaluate(f"window.__setTime({t:.4f})")
                    jpg_bytes = _safe_screenshot(page, quality=JPEG_QUALITY)
                    try:
                        proc.stdin.write(jpg_bytes)
                    except BrokenPipeError:
                        break
            finally:
                if browser is not None:
                    browser.close()
        if proc.stdin and not proc.stdin.closed:
            proc.stdin.close()
        stderr_bytes = proc.stderr.read() if proc.stderr else b""
        ret = proc.wait(timeout=120)
        if ret != 0:
            raise RuntimeError(f"ffmpeg failed ({ret}): {stderr_bytes.decode(errors='replace')[-500:]}")
        os.replace(tmp_mp4, mp4_path)
    except Exception:
        if proc.poll() is None:
            proc.kill()
            proc.wait(timeout=10)
        tmp_mp4.unlink(missing_ok=True)
        raise

    caption_path = target_dir / "caption.txt"
    caption_path.write_text(f"{spec['title']}\n\n{spec['description']}\n", encoding="utf-8")

    manifest = {
        "id": slug,
        "idea_id": spec.get("idea_id") or slug,
        "title": spec["title"],
        "description": spec["description"],
        "tags": spec["tags"],
        "duration_seconds": total_dur,
        "fps": FPS,
        "frames": total_frames,
        "tts_provider": audio_info["tts_provider"],
        "video_path": str(mp4_path),
        "cover_path": str(cover_path),
        "caption_path": str(caption_path),
        "size_bytes": mp4_path.stat().st_size,
    }
    (target_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest
