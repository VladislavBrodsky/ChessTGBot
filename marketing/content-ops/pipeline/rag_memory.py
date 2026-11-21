"""Knowledge Base & RAG Memory Engine for Web3Chess CMO and Content Engine.

Provides multi-lingual (EN / RU / ES) semantic + lexical retrieval over:
  1. 150 Audited Viral Organic Keywords (Google Keyword Planner / Yandex Wordstat).
  2. Web3Chess Project Canon & Chess Industry Intelligence (`knowledge/project_and_industry_canon.json`).
  3. Published Website Articles (`website/src/content/articles/*.json`) for deduplication and internal linking.
  4. Verified YouTube Event Breakdowns (`VIRAL_YOUTUBE_VAULT` & `state/latest-discovery.json`).

Persists indexed chunks and deterministic embeddings into `state/knowledge_rag.sqlite3`
so the CMO Agent, Copywriter Agent, and AI Writer always ground articles and social posts
in verified organic search demand and project/industry facts.
"""
from __future__ import annotations

import contextlib
import hashlib
import json
import math
import re
import sqlite3
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence

HERE = Path(__file__).resolve().parent.parent
ROOT = HERE.parents[1]
KNOWLEDGE_DIR = HERE / "knowledge"
KEYWORDS_KB_FILE = KNOWLEDGE_DIR / "organic_keywords_150_ru_es_en.json"
CANON_KB_FILE = KNOWLEDGE_DIR / "project_and_industry_canon.json"
KEYWORDS_150_FILE = HERE / "keywords-150.json"
ARTICLES_DIR = ROOT / "website" / "src" / "content" / "articles"
DISCOVERY_FILE = HERE / "state" / "latest-discovery.json"
DEFAULT_DB_PATH = HERE / "state" / "knowledge_rag.sqlite3"

EMBED_DIM = 96
TOKEN_RE = re.compile(r"[^\W_]+", re.UNICODE)

STOPWORDS = {
    # EN
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "how", "in", "into", "is", "it",
    "of", "on", "or", "that", "the", "this", "to", "vs", "what", "when", "where", "why", "with", "your",
    # RU
    "без", "в", "во", "для", "за", "и", "из", "или", "к", "как", "на", "не", "о", "от", "по", "при",
    "про", "с", "со", "то", "у", "чем", "что", "это",
    # ES
    "a", "al", "como", "cómo", "con", "contra", "de", "del", "el", "en", "es", "la", "las", "lo",
    "los", "más", "para", "por", "que", "qué", "se", "sin", "su", "tu", "un", "una", "y",
}


def tokenize(text: str) -> List[str]:
    """Unicode-aware tokenizer supporting English, Russian (Cyrillic), and Spanish."""
    return [
        t for t in TOKEN_RE.findall((text or "").casefold())
        if len(t) > 1 and t not in STOPWORDS
    ]


def deterministic_embedding(text: str, dim: int = EMBED_DIM) -> List[float]:
    """Deterministic L2-normalized feature-hashing vector over word tokens and character 3-grams.

    Works identically across Latin (EN/ES) and Cyrillic (RU) scripts without external API calls.
    """
    vec = [0.0] * dim
    tokens = tokenize(text)
    if not tokens:
        return vec

    features: List[tuple[str, float]] = []
    for tok in tokens:
        features.append((f"w:{tok}", 2.0))
        padded = f"^{tok}$"
        for i in range(max(0, len(padded) - 3 + 1)):
            features.append((f"g:{padded[i:i+3]}", 0.75))

    for feat, weight in features:
        digest = hashlib.md5(feat.encode("utf-8")).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        vec[idx] += sign * weight

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 0:
        vec = [round(v / norm, 6) for v in vec]
    return vec


def cosine_similarity(a: Sequence[float], b: Sequence[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    return sum(x * y for x, y in zip(a, b))


@dataclass(frozen=True)
class RetrievedMemory:
    chunk_id: str
    entity_id: str
    entity_type: str
    language: str
    title: str
    content: str
    similarity_score: float
    citation: str
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


RAG_SCHEMA = """
CREATE TABLE IF NOT EXISTS rag_chunks (
    chunk_id TEXT PRIMARY KEY,
    entity_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    language TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    tokens_json TEXT NOT NULL,
    embedding_json TEXT NOT NULL,
    metadata_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rag_entity_type ON rag_chunks(entity_type, language);
"""


class KnowledgeBaseRAG:
    """Hybrid Vector + Lexical Knowledge Base and RAG Memory for the CMO and Content Engine."""

    def __init__(self, db_path: Optional[Path] = None, auto_sync: bool = True):
        self.db_path = Path(db_path) if db_path else DEFAULT_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()
        if auto_sync:
            self.sync_index()

    @contextlib.contextmanager
    def _session(self) -> Iterable[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            with conn:
                yield conn
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self._session() as conn:
            conn.executescript(RAG_SCHEMA)

    def _upsert_chunk(
        self,
        conn: sqlite3.Connection,
        *,
        chunk_id: str,
        entity_id: str,
        entity_type: str,
        language: str,
        title: str,
        content: str,
        metadata: Dict[str, Any],
        now_iso: str,
    ) -> None:
        tokens = list(dict.fromkeys(tokenize(f"{title} {content}")))
        embedding = deterministic_embedding(f"{title} {content}")
        conn.execute(
            """INSERT INTO rag_chunks(
                chunk_id, entity_id, entity_type, language, title, content,
                tokens_json, embedding_json, metadata_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(chunk_id) DO UPDATE SET
                entity_id=excluded.entity_id,
                entity_type=excluded.entity_type,
                language=excluded.language,
                title=excluded.title,
                content=excluded.content,
                tokens_json=excluded.tokens_json,
                embedding_json=excluded.embedding_json,
                metadata_json=excluded.metadata_json,
                updated_at=excluded.updated_at
            """,
            (
                chunk_id,
                entity_id,
                entity_type,
                language,
                title,
                content,
                json.dumps(tokens, ensure_ascii=False),
                json.dumps(embedding),
                json.dumps(metadata, ensure_ascii=False),
                now_iso,
            ),
        )

    def sync_index(self) -> Dict[str, int]:
        """Indexes all 150 organic keywords (EN/RU/ES), project & industry canon, published articles, and YouTube events."""
        now_iso = datetime.now(timezone.utc).isoformat()
        counts = {"keywords": 0, "canon": 0, "articles": 0, "youtube_events": 0}

        with self._session() as conn:
            # 1. Index 150 Viral Organic Keywords (EN, RU, ES)
            keywords_list = self._load_keywords_records()
            conn.execute("DELETE FROM rag_chunks WHERE entity_type = 'organic_keyword'")
            for kw in keywords_list:
                kid = kw["keyword_id"]
                query = kw["query"]
                lang = kw.get("language", "en")
                cluster = kw.get("cluster", "")
                hook_angle = kw.get("viral_hook_angle", "")
                art_topic = kw.get("article_topic", "")
                bridge = kw.get("product_bridge", "")
                content = (
                    f"Organic Keyword ({lang.upper()}): '{query}' | Cluster: {cluster} | "
                    f"Intent: {kw.get('intent', 'informational')} | Destination: {kw.get('destination', '/blog')} | "
                    f"Viral Hook Angle: {hook_angle} | Recommended Article: {art_topic} | Product Bridge: {bridge}"
                )
                self._upsert_chunk(
                    conn,
                    chunk_id=f"chk_{kid}",
                    entity_id=kid,
                    entity_type="organic_keyword",
                    language=lang,
                    title=f"{query} ({cluster})",
                    content=content,
                    metadata=kw,
                    now_iso=now_iso,
                )
                counts["keywords"] += 1

            # 2. Index Project & Chess Industry Canon
            if CANON_KB_FILE.exists():
                try:
                    canon_data = json.loads(CANON_KB_FILE.read_text())
                    for obj in canon_data.get("objects", []):
                        oid = obj["object_id"]
                        etype = obj.get("entity_type", "project_canon")
                        lang = obj.get("language", "en")
                        claims = " ".join(obj.get("verifiable_claims", []))
                        tags = ", ".join(obj.get("tags", []))
                        content = f"{obj['summary']} Verifiable claims: {claims} Tags: {tags}"
                        self._upsert_chunk(
                            conn,
                            chunk_id=f"chk_{oid}",
                            entity_id=oid,
                            entity_type=etype,
                            language=lang,
                            title=obj["title"],
                            content=content,
                            metadata=obj,
                            now_iso=now_iso,
                        )
                        counts["canon"] += 1
                except Exception:
                    pass

            # 3. Index Published Articles
            if ARTICLES_DIR.exists():
                for art_file in sorted(ARTICLES_DIR.glob("*.json")):
                    try:
                        art = json.loads(art_file.read_text())
                        slug = art["slug"]
                        title = art["title"]
                        takeaways = " ".join(art.get("takeaways", []))
                        content = f"{art.get('subtitle', '')} {art.get('excerpt', '')} Takeaways: {takeaways}"
                        self._upsert_chunk(
                            conn,
                            chunk_id=f"chk_art_{slug}",
                            entity_id=slug,
                            entity_type="published_article",
                            language="en",
                            title=title,
                            content=content,
                            metadata={
                                "slug": slug,
                                "title": title,
                                "category": art.get("category", "Tactics"),
                                "publishedAt": art.get("publishedAt"),
                                "url": f"/blog/{slug}",
                            },
                            now_iso=now_iso,
                        )
                        counts["articles"] += 1
                    except Exception:
                        continue

            # 4. Index Verified YouTube Event Vault & Live Discovery
            from . import idea_bank
            for yt in getattr(idea_bank, "VIRAL_YOUTUBE_VAULT", []):
                yid = yt["id"]
                lang = yt.get("language", "en")
                content = (
                    f"YouTube Event Breakdown: {yt['title']} by {yt['creator']} ({yt['creator_handle']}). "
                    f"Event: {yt.get('event_name', 'Top Chess Event')}. Hook: {yt['hook']}. "
                    f"Takeaway: {yt['takeaway']} URL: {yt['youtube_url']}"
                )
                self._upsert_chunk(
                    conn,
                    chunk_id=f"chk_{yid}",
                    entity_id=yid,
                    entity_type="youtube_event",
                    language=lang,
                    title=f"{yt['creator']}: {yt['title']}",
                    content=content,
                    metadata=yt,
                    now_iso=now_iso,
                )
                counts["youtube_events"] += 1

            conn.commit()
        return counts

    def _load_keywords_records(self) -> List[Dict[str, Any]]:
        if KEYWORDS_KB_FILE.exists():
            try:
                data = json.loads(KEYWORDS_KB_FILE.read_text())
                if len(data.get("keywords", [])) == 150:
                    return data["keywords"]
            except Exception:
                pass
        # Fallback to keywords-150.json
        groups = json.loads(KEYWORDS_150_FILE.read_text())["clusters"]
        out = []
        idx = 1
        for g in groups:
            for q in g["queries"]:
                lang = g.get("language", g["market"] if g["market"] in {"en", "ru", "es"} else "en")
                out.append({
                    "keyword_id": f"kw_{lang}_{idx:03d}",
                    "rank_id": f"{idx:03d}",
                    "query": q,
                    "language": lang,
                    "market": g["market"],
                    "cluster": g["name"],
                    "intent": g["intent"],
                    "destination": g["destination"],
                    "tier": g["tier"],
                    "source_engines": g.get("source_engines", []),
                    "viral_hook_angle": g.get("viral_hook_angle", ""),
                    "article_topic": g.get("article_topic", ""),
                    "product_bridge": g.get("product_bridge", ""),
                })
                idx += 1
        return out

    def stats(self) -> Dict[str, Any]:
        with self._session() as conn:
            total = conn.execute("SELECT COUNT(*) FROM rag_chunks").fetchone()[0]
            by_type = {
                row["entity_type"]: row["cnt"]
                for row in conn.execute("SELECT entity_type, COUNT(*) AS cnt FROM rag_chunks GROUP BY entity_type")
            }
            kw_by_lang = {
                row["language"]: row["cnt"]
                for row in conn.execute(
                    "SELECT language, COUNT(*) AS cnt FROM rag_chunks WHERE entity_type = 'organic_keyword' GROUP BY language"
                )
            }
        return {
            "total_chunks": total,
            "by_entity_type": by_type,
            "keywords_by_language": kw_by_lang,
            "db_path": str(self.db_path),
        }

    def retrieve(
        self,
        query: str,
        *,
        language: Optional[str] = None,
        entity_types: Optional[Sequence[str]] = None,
        top_k: int = 5,
    ) -> List[RetrievedMemory]:
        """Hybrid vector + lexical retrieval across the Knowledge Base & RAG Memory."""
        q_vec = deterministic_embedding(query)
        q_tokens = set(tokenize(query))

        sql = "SELECT * FROM rag_chunks WHERE 1=1"
        params: List[Any] = []
        if language:
            sql += " AND language = ?"
            params.append(language)
        if entity_types:
            placeholders = ",".join("?" for _ in entity_types)
            sql += f" AND entity_type IN ({placeholders})"
            params.extend(entity_types)

        scored: List[RetrievedMemory] = []
        with self._session() as conn:
            rows = conn.execute(sql, params).fetchall()

        for row in rows:
            emb = json.loads(row["embedding_json"])
            doc_tokens = set(json.loads(row["tokens_json"]))
            meta = json.loads(row["metadata_json"])

            vec_sim = max(0.0, cosine_similarity(q_vec, emb))
            lex_sim = (len(q_tokens & doc_tokens) / max(1, len(q_tokens))) if q_tokens else 0.0
            exact_boost = 0.25 if query.strip().casefold() in row["content"].casefold() else 0.0
            tier_boost = 0.05 if meta.get("tier") == "first" else 0.0

            score = round(min(1.0, 0.55 * vec_sim + 0.45 * lex_sim + exact_boost + tier_boost), 4)
            excerpt = row["content"][:90].rstrip() + ("..." if len(row["content"]) > 90 else "")
            citation = f"[{row['entity_type'].upper()}:{row['entity_id']} ({row['language'].upper()}) \"{excerpt}\"]"
            scored.append(
                RetrievedMemory(
                    chunk_id=row["chunk_id"],
                    entity_id=row["entity_id"],
                    entity_type=row["entity_type"],
                    language=row["language"],
                    title=row["title"],
                    content=row["content"],
                    similarity_score=score,
                    citation=citation,
                    metadata=meta,
                )
            )

        scored.sort(key=lambda r: (-r.similarity_score, r.entity_id))
        return scored[:top_k]

    def retrieve_keywords(
        self,
        topic: str,
        *,
        language: Optional[str] = None,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """Returns top matching organic keyword records from RAG memory for a topic or pillar."""
        hits = self.retrieve(
            topic,
            language=language,
            entity_types=("organic_keyword",),
            top_k=top_k,
        )
        return [
            {
                **h.metadata,
                "similarity_score": h.similarity_score,
                "citation": h.citation,
            }
            for h in hits
        ]

    def build_cmo_article_brief(
        self,
        topic: str,
        *,
        category: str = "Chess News",
        language: str = "en",
    ) -> Dict[str, Any]:
        """Synthesizes a RAG-grounded CMO editorial brief combining EN/RU/ES organic keywords, project canon, and industry context."""
        en_keywords = self.retrieve_keywords(f"{topic} {category}", language="en", top_k=4)
        ru_keywords = self.retrieve_keywords(f"{topic} {category}", language="ru", top_k=3)
        es_keywords = self.retrieve_keywords(f"{topic} {category}", language="es", top_k=3)

        canon_hits = self.retrieve(
            f"{topic} {category} Web3Chess FIDE speed chess",
            entity_types=("project_canon", "industry_canon", "market_canon"),
            top_k=4,
        )
        article_hits = self.retrieve(
            f"{topic} {category}",
            entity_types=("published_article",),
            top_k=3,
        )
        youtube_hits = self.retrieve(
            f"{topic} {category}",
            entity_types=("youtube_event",),
            top_k=2,
        )

        primary_kw = en_keywords[0] if language == "en" and en_keywords else (
            ru_keywords[0] if language == "ru" and ru_keywords else (
                es_keywords[0] if language == "es" and es_keywords else (en_keywords[0] if en_keywords else {})
            )
        )

        return {
            "topic": topic,
            "category": category,
            "target_language": language,
            "primary_keyword": primary_kw.get("query", topic),
            "target_destination": primary_kw.get("destination", "/blog"),
            "viral_hook_angle": primary_kw.get("viral_hook_angle", "Show the decisive move and the product flow behind the headline"),
            "product_bridge": primary_kw.get("product_bridge", "Practise in the free Web3Chess Academy or launch a 3-minute blitz match in Telegram"),
            "organic_keywords": {
                "en": [k["query"] for k in en_keywords],
                "ru": [k["query"] for k in ru_keywords],
                "es": [k["query"] for k in es_keywords],
            },
            "canon_context": [
                {
                    "object_id": c.entity_id,
                    "title": c.title,
                    "summary": c.metadata.get("summary", c.content),
                    "verifiable_claims": c.metadata.get("verifiable_claims", []),
                    "citation": c.citation,
                }
                for c in canon_hits
            ],
            "youtube_event_signals": [
                {
                    "id": y.entity_id,
                    "title": y.title,
                    "youtube_url": y.metadata.get("youtube_url"),
                    "hook": y.metadata.get("hook"),
                    "takeaway": y.metadata.get("takeaway"),
                }
                for y in youtube_hits
            ],
            "related_slugs": [a.metadata.get("slug") for a in article_hits if a.metadata.get("slug")][:2],
            "compliance_guardrail": primary_kw.get(
                "compliance_guardrail",
                "Verify every chess FEN and move sequence; include 18+ disclosure whenever USDT stakes are mentioned.",
            ),
        }


_DEFAULT_RAG: Optional[KnowledgeBaseRAG] = None


def get_rag_memory(db_path: Optional[Path] = None) -> KnowledgeBaseRAG:
    """Singleton accessor for the default Knowledge Base & RAG Memory instance."""
    global _DEFAULT_RAG
    if db_path is not None:
        return KnowledgeBaseRAG(db_path=db_path)
    if _DEFAULT_RAG is None:
        _DEFAULT_RAG = KnowledgeBaseRAG()
    return _DEFAULT_RAG
