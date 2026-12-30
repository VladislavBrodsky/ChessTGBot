"""Tests for autonomous marketing autopilot and scheduler."""
from __future__ import annotations

import tempfile
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
from unittest.mock import patch, MagicMock

import autopilot
from pipeline import queue


class TestAutopilot(unittest.TestCase):

    def setUp(self):
        # Ticks write cadence state; keep the suite away from the live daemon's autopilot_state.json.
        state_dir = tempfile.TemporaryDirectory()
        patcher = patch.object(autopilot, "STATE_FILE", Path(state_dir.name) / "autopilot_state.json")
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(state_dir.cleanup)

    def test_load_and_save_state(self):
        state = autopilot.load_state()
        self.assertIsInstance(state, dict)
        state["test_key"] = "test_val"
        autopilot.save_state(state)
        reloaded = autopilot.load_state()
        self.assertEqual(reloaded.get("test_key"), "test_val")

    def test_run_tick_dry_run(self):
        res = autopilot.run_tick(
            dry_run=True,
            min_spacing_minutes=0,
            min_tg_spacing_minutes=0,
            force_next=True,
            force_next_tg=True,
        )
        self.assertTrue(res["dry_run"])
        self.assertIn("timestamp", res)
        self.assertIn("next_up_x", res)
        self.assertIn("next_up_tg", res)

    def test_get_last_published_x_time(self):
        last_dt = autopilot.get_last_published_x_time()
        self.assertIsInstance(last_dt, datetime)
        self.assertEqual(last_dt.tzinfo, timezone.utc)

    def test_get_last_published_tg_time(self):
        last_dt = autopilot.get_last_published_tg_time()
        self.assertIsInstance(last_dt, datetime)
        self.assertEqual(last_dt.tzinfo, timezone.utc)

    def test_cadence_cooldown_enforcement(self):
        # When cooldown is very high (e.g. 9999 minutes), no post should dispatch without force
        res = autopilot.run_tick(
            dry_run=True,
            min_spacing_minutes=9999,
            min_tg_spacing_minutes=9999,
            force_next=False,
            force_next_tg=False,
        )
        self.assertEqual(len(res["x_dispatched"]), 0)
        self.assertEqual(len(res["tg_dispatched"]), 0)

    def test_auto_replenish_generates_non_duplicate_x_batch(self):
        from datetime import date
        test_dt = datetime(2099, 2, 1, 12, 0, 0, tzinfo=timezone.utc)
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.dict(queue.CONFIG["x"], {"enabled": True}):
            created = autopilot.ensure_x_queue_replenished(test_dt, render_images=False)
            self.assertEqual(created, 12)  # today and the one-day lookahead, six slots each
            orch = autopilot.ContentEngineOrchestrator(plan_date=date(2099, 2, 1))
            batch = orch.generate_x_daily_batch(target_date=date(2099, 2, 1), render_images=False)
            self.assertEqual(batch["posts_created"], 6)
            hooks = [queue.load(p["id"])["hook"] for p in batch["posts"]]
            self.assertEqual(len(set(hooks)), 6)
            self.assertEqual({e["status"] for e in queue.all_entries()}, {"draft"})  # review mode never self-approves

    def test_plan_change_rebuilds_stale_telegram_drafts(self):
        from datetime import date
        old_times = ["06:30", "09:30", "12:30", "15:30", "18:30", "21:30"]
        now = datetime(2099, 2, 1, 5, 0, tzinfo=timezone.utc)
        plan = {"slots_utc": ["09:30", "15:30"], "formats": ["tactics", "academy_lesson"], "weekly_formats": {}}
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.object(queue, "utcnow", return_value=now), patch.dict(queue.CONFIG["telegram"], plan):
            for slot, hhmm in enumerate(old_times, start=1):
                queue.save({"id": f"2099-02-01-tg-{slot}", "kind": "telegram", "date": "2099-02-01", "slot": slot,
                            "status": "published" if slot == 6 else "draft", "scheduled_at": f"2099-02-01T{hhmm}:00Z",
                            "hook": f"old {slot}", "text": "old"})
            created = autopilot.ensure_tg_queue_replenished(now, render_images=False, lookahead_days=0)
            self.assertEqual(created, 2)
            fresh = [queue.load(f"2099-02-01-tg-{n}") for n in (1, 2)]
            self.assertEqual([e["scheduled_at"] for e in fresh], ["2099-02-01T09:30:00Z", "2099-02-01T15:30:00Z"])
            self.assertEqual([e["category"] for e in fresh], ["Tactics", "Academy"])
            archived = sorted(p.name for p in (Path(directory) / "_archive" / "2099-02-01").glob("*.json"))
            self.assertEqual(archived, ["2099-02-01-tg-1.json", "2099-02-01-tg-2.json"])
            self.assertEqual(queue.load("2099-02-01-tg-6")["status"], "published")  # a send is never touched
            # a second top-up finds the plan full and changes nothing
            self.assertEqual(autopilot.ensure_tg_queue_replenished(now, render_images=False, lookahead_days=0), 0)

    def test_paused_x_prepares_and_dispatches_nothing(self):
        from agents.publisher import PublisherAgent
        now = datetime(2099, 2, 1, 15, 5, tzinfo=timezone.utc)
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.object(queue, "utcnow", return_value=now), patch.dict(queue.CONFIG["x"], {"enabled": False}):
            self.assertEqual(autopilot.ensure_x_queue_replenished(now, render_images=False), 0)
            self.assertEqual([e for e in queue.all_entries() if e.get("kind") == "x_post"], [])
            queue.save({"id": "2099-02-01-x-4", "kind": "x_post", "date": "2099-02-01", "status": "approved",
                        "scheduled_at": "2099-02-01T15:00:00Z", "text": "Chess"})
            res = PublisherAgent().dispatch_x_posts(dry_run=True, due_only=False)
            self.assertEqual((res["count"], res["reason"]), (0, "X is paused in pipeline/config.json"))
            tick = autopilot.run_tick(dry_run=True, force_next=True, auto_replenish=False)
            self.assertEqual(tick["x_dispatched"], [])
            self.assertIsNone(tick["next_up_x"])

    def test_reply_sniper_intent_classification(self):
        from pipeline import reply_sniper
        self.assertEqual(
            reply_sniper.classify_tweet_intent("be honest: are you good at chess?", "@chesscom"),
            "are_you_good",
        )
        self.assertEqual(
            reply_sniper.classify_tweet_intent("Share a BRILLIANT move you have played recently", "@chesscom"),
            "brilliant_move",
        )
        self.assertEqual(
            reply_sniper.classify_tweet_intent("500 horses watching you blunder your knight", "@chesscom"),
            "blunder_luft",
        )
        self.assertEqual(
            reply_sniper.classify_tweet_intent("Scramble battle in 3-minute blitz", "@GMHikaru"),
            "blitz_scramble",
        )
        self.assertEqual(
            reply_sniper.classify_tweet_intent("Telegram Mini Apps and TON ecosystem gaming", "@ton_blockchain"),
            "ton_gaming",
        )

    def test_reply_sniper_eligibility_filter(self):
        from pipeline import reply_sniper
        # Sensitive or condolences posts must be strictly excluded
        self.assertFalse(reply_sniper.is_tweet_eligible("I am saddened by the passing of King Harald."))
        self.assertFalse(reply_sniper.is_tweet_eligible("Rest in peace my dear friend, condolences to family."))
        self.assertFalse(reply_sniper.is_tweet_eligible("Playing Deadlock tomorrow with the boys."))
        # Valid chess discussions must be included
        self.assertTrue(reply_sniper.is_tweet_eligible("be honest: are you good at chess?"))
        self.assertTrue(reply_sniper.is_tweet_eligible("What move wins here?"))
        self.assertTrue(reply_sniper.is_tweet_eligible("Speedrun time scramble highlights"))

    def test_reply_sniper_dry_run_dispatch(self):
        from pipeline import reply_sniper
        mock_candidates = [{
            "target_name": "Chess.com",
            "target_handle": "@chesscom",
            "tweet_id": "test_999999",
            "text": "be honest: are you good at chess?",
            "created_at": "2026-10-17T00:00:00Z",
            "impressions": 50000,
            "likes": 1000,
            "replies": 200,
        }]
        with patch.object(reply_sniper, "fetch_candidate_target_tweets", return_value=mock_candidates):
            res = reply_sniper.snipe_next_target(dry_run=True, force=True)
            self.assertTrue(res["sniped"])
            self.assertTrue(res["dry_run"])
            self.assertEqual(res["target_handle"], "@chesscom")
            self.assertIn("good", res["reply_comment"].lower())
            self.assertNotIn("http", res["reply_comment"])  # Zero links in top-level sniper reply

    def test_telegram_cross_pollination_notification(self):
        from pipeline import telegram_publisher
        res = telegram_publisher.notify_x_post_in_channel(
            post_id="2026-10-17-x-1",
            hook="Is a 3-minute scramble decided by calculation or instinct?",
            x_url="https://x.com/defi_ambassador/status/123456789",
            dry_run=True,
        )
        self.assertTrue(res["dry_run"])
        self.assertEqual(res["post_id"], "2026-10-17-x-1")
        self.assertIn("123456789", res["x_url"])

    def test_autopilot_tick_with_sniper_and_audit(self):
        mock_candidates = [{
            "target_name": "Hikaru Nakamura",
            "target_handle": "@GMHikaru",
            "tweet_id": "test_hikaru_1",
            "text": "Scramble madness in the final round",
            "created_at": "2026-10-17T00:00:00Z",
            "impressions": 100000,
            "likes": 2000,
            "replies": 500,
        }]
        from pipeline import reply_sniper
        with patch.object(reply_sniper, "fetch_candidate_target_tweets", return_value=mock_candidates):
            res = autopilot.run_tick(
                dry_run=True,
                enable_sniper=True,
                force_sniper=True,
                audit_analytics=True,
            )
            self.assertIn("sniper", res)
            self.assertTrue(res["sniper"]["sniped"])
            self.assertEqual(res["sniper"]["target_handle"], "@GMHikaru")

    def test_autopilot_tick_cmo_routine(self):
        mock_routine_res = {
            "status": "success",
            "date": "2099-01-01",
            "health": {"health_status": "healthy"},
            "planned_posts": [
                {"id": "2099-01-01-tg-viral-1", "hook": "Test hook"},
            ],
            "report": "Mock Report",
        }
        with patch("agents.cmo_routine.CmoDailyRoutine.run_full_routine", return_value=mock_routine_res):
            res = autopilot.run_tick(
                dry_run=True,
                run_cmo_routine=True,
            )
            self.assertIn("cmo_routine", res)
            self.assertIsNotNone(res["cmo_routine"])
            self.assertEqual(res["cmo_routine"]["status"], "success")
            self.assertEqual(res["cmo_routine"]["planned_posts"], 1)

    def test_ensure_yt_queue_replenished_incremental(self):
        test_dt = datetime(2099, 3, 1, 10, 0, 0, tzinfo=timezone.utc)
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)):
            created = autopilot.ensure_yt_queue_replenished(
                test_dt,
                render_videos=False,
                lookahead_days=0,
                max_new_per_tick=2,
            )
            self.assertEqual(created, 2)
            self.assertTrue(queue.path_for("2099-03-01-yt-1", "2099-03-01").exists())
            self.assertTrue(queue.path_for("2099-03-01-yt-2", "2099-03-01").exists())
            self.assertFalse(queue.path_for("2099-03-01-yt-3", "2099-03-01").exists())

    def test_telegram_video_canvas_replenishes_without_youtube_auth(self):
        """Telegram's rendered 16:9 deliverable must not depend on a YouTube account."""
        planned = {"id": "2099-03-02-tg-video-1"}
        with tempfile.TemporaryDirectory() as directory, \
                patch.object(queue, "QUEUE", Path(directory)), \
                patch.object(queue, "utcnow", return_value=datetime(2099, 3, 2, 6, 0, tzinfo=timezone.utc)), \
                patch.dict(queue.CONFIG["telegram_video"], {"enabled": True}), \
                patch.object(autopilot.site_publisher, "stage_approved", return_value=[]), \
                patch("agents.cmo.CmoAgent.release_day", return_value=[]), \
                patch("pipeline.ai_refill.run", return_value={"written": [], "candidates": [], "configured": False}), \
                patch.object(autopilot, "ensure_x_queue_replenished", return_value=0), \
                patch.object(autopilot, "ensure_discovery_fresh", return_value=False), \
                patch.object(autopilot.telegram_publisher, "_credentials", return_value=(None, None)), \
                patch.object(autopilot.youtube_auth, "is_configured", return_value=False), \
                patch("agents.cmo_routine.CmoDailyRoutine.plan_daily_telegram_video", return_value=planned) as plan:
            result = autopilot.run_tick(dry_run=False, auto_replenish=True)
        plan.assert_called_once()
        self.assertEqual(result["tg_video_replenished"], planned["id"])


if __name__ == "__main__":
    unittest.main()

