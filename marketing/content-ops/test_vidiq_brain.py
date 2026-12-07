"""Tests for VidIQ Brain / RAG memory / Context Engine ingestion."""
from __future__ import annotations

import json
import sqlite3
import tempfile
import unittest
from pathlib import Path

from pipeline import vidiq_brain


class TestVidiqBrain(unittest.TestCase):

    def test_ingest_and_query_vidiq_exports(self):
        with tempfile.TemporaryDirectory() as d:
            tmp = Path(d)
            exp = tmp / "exports"
            exp.mkdir()
            (exp / "sample.csv").write_text(
                "Keyword,Search Volume,Competition,Overall\n"
                "chess moves,414574,36.9,75.6\n"
                "chess traps,133453,41.5,69.3\n"
                "chess blitz,107479,34.2,71.4\n",
                encoding="utf-8",
            )
            rag = tmp / "rag.sqlite3"
            con = sqlite3.connect(rag)
            con.execute(
                "CREATE TABLE rag_chunks (chunk_id TEXT PRIMARY KEY, entity_id TEXT, entity_type TEXT, "
                "language TEXT, title TEXT, content TEXT, tokens_json TEXT, embedding_json TEXT, "
                "metadata_json TEXT, updated_at TEXT)"
            )
            con.commit()
            con.close()

            res_db = tmp / "research.sqlite3"
            con2 = sqlite3.connect(res_db)
            con2.execute("CREATE TABLE items(url TEXT PRIMARY KEY, fingerprint TEXT, payload TEXT, first_seen TEXT, last_seen TEXT)")
            con2.commit()
            con2.close()

            brain = tmp / "vidiq_brain.json"
            out = vidiq_brain.ingest_vidiq_to_brain(exports_dir=exp, rag_db=rag, research_db=res_db, brain_json=brain)
            self.assertEqual(out["keywords_ingested"], 3)
            self.assertGreater(out["rag_chunks_written"], 1)
            self.assertEqual(out["research_items_written"], 3)

            kws = vidiq_brain.query_vidiq_keywords("blitz", limit=2, brain_json=brain)
            self.assertEqual(kws[0], "chess blitz")


if __name__ == "__main__":
    unittest.main()
