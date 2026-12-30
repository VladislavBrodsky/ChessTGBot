"""Weekly brand spotlight (pipeline/spotlight.py) and the weekday format override that schedules it."""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

from agents import CmoAgent, ContentEngineOrchestrator, QaComplianceAgent
from agents.orchestrator import telegram_formats
from pipeline import queue, renderer, spotlight, videos

CANON = json.loads((Path(__file__).parent / "knowledge" / "project_and_industry_canon.json").read_text())
PLAN = {"slots_utc": ["09:30", "12:45", "16:00", "19:30"],
        "formats": ["tactics", "youtube_event", "academy_lesson", "youtube_event"],
        "weekly_formats": {},
        "format_overrides": {"sun": {"3": "brand_spotlight"}}}


class TestFacts(unittest.TestCase):
    def test_every_fact_passes_qa_the_cmo_and_the_canvas_checks(self):
        canon_ids = {o["object_id"] for o in CANON["objects"]}
        now = datetime(2099, 1, 4, 8, tzinfo=timezone.utc)
        for i, fact in enumerate(spotlight.FACTS):
            with self.subTest(fact=fact["key"]):
                post = spotlight.build_post(f"2099-01-04-tg-{i + 1}", fact)
                self.assertIn(fact["canon"], canon_ids)
                result = QaComplianceAgent().inspect_telegram_post(post)
                self.assertTrue(result["passed"], result["issues"])
                self.assertTrue(CmoAgent().review_for_release(post, now)["approved"])
                renderer.prepare(post)
                studio = post["creative"]["studio"]
                self.assertEqual(studio["layout"], "stat" if fact["creative"].get("stat") else "spotlight")
                self.assertEqual(renderer.check(post), [])
                text = (post["text"] + " " + json.dumps(post["creative"])).lower()
                for word in ("usdt", "stake to win", "payout", "earn", "income", "profit"):
                    self.assertNotIn(word, text)  # skill-first: money talk lives in the 18+ match-rules posts

    def test_facts_are_distinct_enough_to_clear_the_repeat_review(self):
        from pipeline import library
        texts = [spotlight.build_post("2099-01-04-tg-3", f)["text"] for f in spotlight.FACTS]
        for i, text in enumerate(texts):
            self.assertFalse(library._too_close(text, texts[:i] + texts[i + 1:]), spotlight.FACTS[i]["key"])


class TestRotation(unittest.TestCase):
    def test_weekly_slot_cycles_every_fact_once_then_waits_out_the_repeat_window(self):
        entries, seen = [], []
        day = date(2099, 1, 4)
        for week in range(len(spotlight.FACTS)):
            d = day + timedelta(weeks=week)
            fact = spotlight.pick(d, f"{d}-tg-3", entries)
            self.assertIsNotNone(fact)
            seen.append(fact["key"])
            entries.append({**spotlight.build_post(f"{d}-tg-3", fact), "status": "published"})
        self.assertEqual(sorted(seen), sorted(f["key"] for f in spotlight.FACTS))
        d = day + timedelta(weeks=len(spotlight.FACTS))  # 49 days after the first: outside the 45-day window
        self.assertEqual(spotlight.pick(d, f"{d}-tg-3", entries)["key"], seen[0])
        crowded = [{**e, "date": d.isoformat()} for e in entries]
        self.assertIsNone(spotlight.pick(d, f"{d}-tg-3", crowded))


class TestSchedule(unittest.TestCase):
    def test_override_applies_on_its_weekday_only_and_is_validated(self):
        with patch.dict(queue.CONFIG["telegram"], PLAN):
            self.assertEqual(telegram_formats(day=date(2099, 1, 4))[2], "brand_spotlight")  # a Sunday
            self.assertEqual(telegram_formats(day=date(2099, 1, 5))[2], "academy_lesson")
            self.assertEqual(telegram_formats()[2], "academy_lesson")
        with patch.dict(queue.CONFIG["telegram"], {**PLAN, "format_overrides": {"sun": {"9": "brand_spotlight"}}}):
            with self.assertLogs(level="WARNING") as logs:  # a stale override after the plan shrank is skipped
                self.assertNotIn("brand_spotlight", telegram_formats(day=date(2099, 1, 4)))
            self.assertIn("outside 1..4", logs.output[0])
        with patch.dict(queue.CONFIG["telegram"], {**PLAN, "format_overrides": {"sun": {"3": "hype_drop"}}}):
            with self.assertRaisesRegex(ValueError, "unknown"):
                telegram_formats()

    def test_live_config_schedules_one_spotlight_a_week(self):
        cfg = json.loads((Path(__file__).parent / "pipeline" / "config.json").read_text())["telegram"]
        self.assertEqual(cfg["format_overrides"], {"sun": {"3": "brand_spotlight"}})
        self.assertEqual(cfg["rotation"]["sun"][2], "Product")

    def test_sunday_batch_builds_the_spotlight_in_slot_three(self):
        day = date(2099, 1, 4)
        now = datetime(2099, 1, 3, 20, tzinfo=timezone.utc)
        ok = lambda url: {"ok": True, "title": "t", "channel": "Real Channel", "checked_at": queue.iso(now)}
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.dict(queue.CONFIG["telegram"], PLAN), patch.object(videos, "verify", side_effect=ok), \
                patch.object(videos, "DISCOVERY_FILE", Path(directory) / "none.json"):
            ContentEngineOrchestrator(plan_date=day).generate_telegram_daily_batch(target_date=day, render_images=False)
            post = queue.load(f"{day}-tg-3")
            self.assertEqual((post["category"], post["format"]), ("Product", "product"))
            self.assertIn(post["spotlight"]["key"], {f["key"] for f in spotlight.FACTS})
            self.assertTrue(post["qa"]["passed"], post["qa"]["issues"])


if __name__ == "__main__":
    unittest.main()
