"""VidIQ Context Engine & RAG Memory Ingestion (`pipeline/vidiq_brain.py`).

Parses exported VidIQ Boost CSVs (`reports/vidiq-exports/*.csv`), viral Shorts outlier patterns, and iGaming
funnel insights, persisting them into:
1. `state/knowledge_rag.sqlite3` (`rag_chunks` table) — Brain / RAG memory
2. `state/research.sqlite3` (`items` table) — discovery research store
3. `state/vidiq_brain.json` — fast Context Engine lookup for `shorts_renderer.py` and `cmo_routine.py`
"""
from __future__ import annotations

import csv
import hashlib
import json
import math
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

HERE = Path(__file__).resolve().parent
CONTENT_OPS = HERE.parent
STATE_DIR = CONTENT_OPS / "state"
EXPORTS_DIR = CONTENT_OPS / "reports" / "vidiq-exports"
RAG_DB = STATE_DIR / "knowledge_rag.sqlite3"
RESEARCH_DB = STATE_DIR / "research.sqlite3"
BRAIN_JSON = STATE_DIR / "vidiq_brain.json"

VIRAL_OUTLIERS: List[Dict[str, Any]] = [
    {
        "id": "outlier-easiest-trap-white",
        "title": "Is this the easiest trap as white?",
        "channel": "Chessime",
        "multiplier": ">100x",
        "views": 5200000,
        "vph": 2100,
        "hook_pattern": "Curiosity question + beginner-accessible trap promise",
        "tags": ["chess", "chess traps", "chess opening", "chess tricks"],
    },
    {
        "id": "outlier-ruthless-halloween-gambit",
        "title": "The Most Ruthless Gambit In Chess History",
        "channel": "RookFXs",
        "multiplier": "56x",
        "views": 2200000,
        "vph": 3700,
        "hook_pattern": "Extreme superlative + named gambit",
        "tags": ["chess", "halloweengambit", "chess gambit", "chess traps"],
    },
    {
        "id": "outlier-icbm-overrated",
        "title": "icbm gambit is so overrated",
        "channel": "gksij067",
        "multiplier": "19x",
        "views": 5400000,
        "vph": 4300,
        "hook_pattern": "Contrarian hot take + fast tactical punish",
        "tags": ["chess", "chessgame", "chessopenings", "icbm gambit"],
    },
    {
        "id": "outlier-genius-smothered-mate",
        "title": "GENIUS SMOTHERED MATE!",
        "channel": "Brilliant Chess Traps",
        "multiplier": "19x",
        "views": 27000,
        "vph": 120,
        "hook_pattern": "High-dopamine tactical label for small-channel breakout",
        "tags": ["chess", "shorts", "smothered mate", "chess tactics"],
    },
    {
        "id": "outlier-dont-develop-queen",
        "title": "don't develop your queen too early!",
        "channel": "Dina Belenkaya",
        "multiplier": "18x",
        "views": 1200000,
        "vph": 3100,
        "hook_pattern": "Direct mistake-avoidance warning",
        "tags": ["chess", "chess for beginners", "chess mistakes", "chess tips"],
    },
]


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]{2,}", (text or "").lower())


def _hash_embedding(tokens: List[str], dims: int = 64) -> List[float]:
    vec = [0.0] * dims
    for tok in tokens:
        h = int(hashlib.md5(tok.encode("utf-8")).hexdigest(), 16)
        vec[h % dims] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / norm, 6) for v in vec]


CHESS_KEYWORD_TERMS = (
    "chess",
    "elo",
    "gambit",
    "mate",
    "checkmate",
    "stalemate",
    "blitz",
    "bullet",
    "rapid",
    "opening",
    "endgame",
    "middlegame",
    "stockfish",
    "grandmaster",
    "magnus",
    "carlsen",
    "hikaru",
    "kasparov",
    "fischer",
    "morphy",
    "tactic",
    "puzzle",
    "blunder",
    "brilliant",
    "rook",
    "queen",
    "knight",
    "bishop",
    "pawn",
    "castling",
    "en passant",
    "sicilian",
    "london",
    "caro",
    "ruy",
    "italian",
    "french",
    "fork",
    "skewer",
    "zugzwang",
    "fide",
)

OFF_TOPIC_KEYWORDS = {
    "death metal",
    "vibe music",
    "how chess",
    "how to chess",
    "pin",
    "chess slowed",
    "chess playlist",
    "edit chess",
    "every chess",
    "every chess explained",
    "gothamchess",
}


_CHESS_TERM_RE = re.compile(
    r"\b(?:" + "|".join(re.escape(t) + r"s?" for t in CHESS_KEYWORD_TERMS) + r")\b",
    re.IGNORECASE,
)


def is_chess_keyword(keyword: str) -> bool:
    """Rejects off-topic or malformed VidIQ CSV exports that pollute YouTube Category 20 Chess SEO."""
    cleaned = re.sub(r"\s+", " ", (keyword or "").strip().lower())
    if len(cleaned) < 4 or cleaned in OFF_TOPIC_KEYWORDS:
        return False
    return bool(_CHESS_TERM_RE.search(cleaned))


def _parse_num(val: Any) -> float:
    s = re.sub(r"[^0-9.\-]", "", str(val or ""))
    try:
        return float(s) if s else 0.0
    except ValueError:
        return 0.0


def load_vidiq_csv_rows(exports_dir: Optional[Path] = None) -> List[Dict[str, Any]]:
    """Parses and deduplicates all VidIQ CSV exports, keeping highest overall score per keyword."""
    edir = exports_dir or EXPORTS_DIR
    if not edir.exists():
        return []
    merged: Dict[str, Dict[str, Any]] = {}
    for csv_path in sorted(edir.glob("*.csv")):
        try:
            with csv_path.open("r", encoding="utf-8-sig", newline="") as fh:
                reader = csv.DictReader(fh)
                for row in reader:
                    kw = (row.get("Keyword") or row.get("keyword") or row.get("Term") or "").strip()
                    if not kw or not is_chess_keyword(kw):
                        continue
                    vol = _parse_num(row.get("Search Volume") or row.get("Volume") or row.get("search_volume"))
                    comp = _parse_num(row.get("Competition") or row.get("competition"))
                    overall = _parse_num(row.get("Overall") or row.get("Score") or row.get("Overall Score"))
                    key = kw.lower()
                    prev = merged.get(key)
                    if not prev or overall > prev["overall"] or (overall == prev["overall"] and vol > prev["search_volume"]):
                        merged[key] = {
                            "keyword": kw,
                            "search_volume": int(vol),
                            "competition": round(comp, 1),
                            "overall": round(overall, 1),
                            "source_file": csv_path.name,
                        }
        except Exception:
            continue
    return sorted(merged.values(), key=lambda r: (-r["overall"], -r["search_volume"]))


def ingest_vidiq_to_brain(
    exports_dir: Optional[Path] = None,
    rag_db: Optional[Path] = None,
    research_db: Optional[Path] = None,
    brain_json: Optional[Path] = None,
) -> Dict[str, Any]:
    """Ingests VidIQ CSV exports + viral Shorts outliers into RAG SQLite, Research SQLite, and Context JSON."""
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    keywords = load_vidiq_csv_rows(exports_dir)
    out_json = brain_json or BRAIN_JSON
    out_json.parent.mkdir(parents=True, exist_ok=True)

    payload = {
        "updated_at": now_iso,
        "keyword_count": len(keywords),
        "top_keywords": keywords[:60],
        "viral_outliers": VIRAL_OUTLIERS,
    }
    out_json.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")

    rag_path = rag_db or RAG_DB
    rag_written = 0
    if rag_path.exists():
        con = sqlite3.connect(str(rag_path))
        try:
            # Store top keyword clusters in batches of 15 + each viral outlier
            for batch_idx in range(0, min(60, len(keywords)), 15):
                chunk_kws = keywords[batch_idx : batch_idx + 15]
                kw_text = "; ".join(
                    f"{k['keyword']} (vol={k['search_volume']}, comp={k['competition']}, score={k['overall']})"
                    for k in chunk_kws
                )
                title = f"VidIQ High-Opportunity Chess Keywords Batch {batch_idx // 15 + 1}"
                content = f"Verified VidIQ Boost keyword research ({now_iso}): {kw_text}"
                tokens = _tokenize(title + " " + content)
                emb = _hash_embedding(tokens)
                cid = f"chk_vidiq_kw_batch_{batch_idx // 15 + 1}"
                eid = f"vidiq_kw_batch_{batch_idx // 15 + 1}"
                meta = {
                    "object_id": eid,
                    "entity_type": "vidiq_keyword_cluster",
                    "title": title,
                    "language": "en",
                    "tags": [k["keyword"] for k in chunk_kws],
                    "keywords": chunk_kws,
                    "source": "vidiq_boost_export",
                }
                con.execute(
                    """INSERT OR REPLACE INTO rag_chunks
                       (chunk_id, entity_id, entity_type, language, title, content, tokens_json, embedding_json, metadata_json, updated_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (cid, eid, "vidiq_keyword_cluster", "en", title, content, json.dumps(tokens), json.dumps(emb), json.dumps(meta), now_iso),
                )
                rag_written += 1

            for out in VIRAL_OUTLIERS:
                title = f"VidIQ Viral Chess Short Outlier: {out['title']}"
                content = (
                    f"{out['title']} by {out['channel']} ({out['multiplier']} outlier, {out['views']} views, "
                    f"{out['vph']} VPH). Hook pattern: {out['hook_pattern']}."
                )
                tokens = _tokenize(title + " " + content)
                emb = _hash_embedding(tokens)
                cid = f"chk_{out['id']}"
                meta = {**out, "entity_type": "vidiq_viral_outlier", "source": "vidiq_shorts_research"}
                con.execute(
                    """INSERT OR REPLACE INTO rag_chunks
                       (chunk_id, entity_id, entity_type, language, title, content, tokens_json, embedding_json, metadata_json, updated_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (cid, out["id"], "vidiq_viral_outlier", "en", title, content, json.dumps(tokens), json.dumps(emb), json.dumps(meta), now_iso),
                )
                rag_written += 1
            con.commit()
        finally:
            con.close()

    res_path = research_db or RESEARCH_DB
    research_written = 0
    if res_path.exists():
        con = sqlite3.connect(str(res_path))
        try:
            for k in keywords[:50]:
                url = f"vidiq://keyword/{re.sub(r'[^a-z0-9]+', '-', k['keyword'].lower()).strip('-')}"
                fp = hashlib.sha1(json.dumps(k, sort_keys=True).encode()).hexdigest()[:16]
                con.execute(
                    "INSERT OR REPLACE INTO items(url, fingerprint, payload, first_seen, last_seen) VALUES (?, ?, ?, ?, ?)",
                    (url, fp, json.dumps(k), now_iso, now_iso),
                )
                research_written += 1
            con.commit()
        finally:
            con.close()

    return {
        "keywords_ingested": len(keywords),
        "rag_chunks_written": rag_written,
        "research_items_written": research_written,
        "brain_json": str(out_json),
    }


def query_vidiq_keywords(topic: str = "", limit: int = 8, brain_json: Optional[Path] = None) -> List[str]:
    """Queries top VidIQ keywords from the Context Engine, prioritizing topic overlap + VidIQ overall score."""
    p = brain_json or BRAIN_JSON
    if not p.exists():
        return []
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        kws = [k for k in (data.get("top_keywords") or []) if is_chess_keyword(str(k.get("keyword") or ""))]
    except Exception:
        return []
    topic_tokens = set(_tokenize(topic))
    if topic_tokens:
        kws.sort(
            key=lambda k: (
                -sum(1 for t in topic_tokens if t in k["keyword"].lower()),
                -float(k.get("overall", 0)),
                -int(k.get("search_volume", 0)),
            )
        )
    return [k["keyword"] for k in kws[:limit] if k.get("keyword")]
