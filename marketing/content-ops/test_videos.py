"""Video picks (pipeline/videos.py), the native puzzle quiz, and how the Telegram publisher sends both."""
from __future__ import annotations

import io
import json
import re
import sys
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError, URLError

sys.path.insert(0, str(Path(__file__).resolve().parent))

import chess

from agents import CmoAgent, ContentEngineOrchestrator, QaComplianceAgent
from pipeline import chesscheck, gate, library, queue, telegram_publisher, videos

NOW = datetime(2099, 5, 10, 8, 0, tzinfo=timezone.utc)
PLAN = {"slots_utc": ["09:30", "12:45", "16:00", "19:30"],
        "formats": ["tactics", "youtube_event", "academy_lesson", "youtube_event"],
        "weekly_formats": {},
        "format_overrides": {}}


def _vid(n: int) -> str:
    return f"vid{n:08d}"[:11]


def _item(n, title, views=500_000, hours_old=20, channel="Chess.com", language="en", signal="outlier", event=False):
    published = NOW - timedelta(hours=hours_old)
    return {"video_id": _vid(n), "channel": channel, "language": language, "title": title, "views": views,
            "published_at": published.isoformat(), "url": videos.watch_url(_vid(n)), "signal": signal,
            "is_important_event": event, "velocity_lift": 3.0}


def _report(*items):
    return {"captured_at": NOW.isoformat(), "youtube": list(items)}


def ok_check(url):
    return {"ok": True, "title": f"title of {videos.video_id(url)}", "channel": "Real Channel", "checked_at": queue.iso(NOW)}


REPORT = _report(
    _item(1, "Salesforce FIDE World Championship 2026 Game 3: SINDAROV v. GUKESH!", views=2_100_000, event=True),
    _item(2, "Javokhir Sindarov vs Gukesh D || FIDE World Championship 2026 || GAME 3", views=240_000,
          channel="agadmator's Chess Channel", event=True),
    _item(3, "Hikaru gambled Aura with Jynxzi. Will it pay off??", views=930_000, channel="GMHikaru"),
    _item(4, "Magnus Carlsen spilled water", views=4_200_000, hours_old=30, channel="GothamChess"),
    _item(5, "¿ARRIESGARÁ SINDAROV con BLANCAS?", views=200_000, language="es", channel="Chess.com Español"),
    _item(6, "Speed Chess Championship 2026: Alireza v. Artemiev", views=270_000, hours_old=4),
    _item(7, "Old recap from last month", views=900_000, hours_old=24 * 30),
)


class TestVideoData(unittest.TestCase):
    def test_video_id_accepts_watch_shorts_and_short_links_only(self):
        self.assertEqual(videos.video_id("https://www.youtube.com/watch?v=NMCTiVrvOMI"), "NMCTiVrvOMI")
        self.assertEqual(videos.video_id("https://youtube.com/shorts/NMCTiVrvOMI"), "NMCTiVrvOMI")
        self.assertEqual(videos.video_id("https://youtu.be/NMCTiVrvOMI"), "NMCTiVrvOMI")
        self.assertIsNone(videos.video_id("https://example.com/watch?v=NMCTiVrvOMI"))
        self.assertIsNone(videos.video_id("https://www.youtube.com/watch?v=short"))

    def test_verify_separates_gone_from_unreachable(self):
        def gone(url):
            raise HTTPError(url, 404, "Not Found", {}, io.BytesIO(b""))

        def down(url):
            raise URLError("timeout")

        self.assertIs(videos.verify("https://youtu.be/NMCTiVrvOMI", fetch=gone)["ok"], False)
        self.assertIsNone(videos.verify("https://youtu.be/NMCTiVrvOMI", fetch=down)["ok"])
        live = videos.verify("https://youtu.be/NMCTiVrvOMI", fetch=lambda u: {"title": "T", "author_name": "C"})
        self.assertEqual((live["ok"], live["title"], live["channel"]), (True, "T", "C"))

    def test_vault_holds_real_metadata_only(self):
        vault = videos.vault()
        self.assertGreaterEqual(len(vault), 5)
        for item in vault:
            with self.subTest(video=item["video_id"]):
                self.assertTrue(re.fullmatch(r"[A-Za-z0-9_-]{11}", item["video_id"]))
                self.assertTrue(item["title"] and item["channel"] and item["verified_on"])
                for invented in ("timestamp", "fen", "solution", "takeaway", "hook"):
                    self.assertNotIn(invented, item)


class TestVideoPick(unittest.TestCase):
    def test_pick_ranks_reach_and_skips_blocked_foreign_and_stale_videos(self):
        chosen = videos.pick(date(2099, 5, 10), "2099-05-10-tg-2", [], REPORT, NOW, ok_check)
        self.assertIn(chosen["video_id"], {_vid(1), _vid(4)})
        reasons = {i["video_id"]: videos.eligible({**i, "source": "discovery", "captured_at": NOW.isoformat()},
                                                  NOW, [], videos.config())
                   for i in REPORT["youtube"]}
        self.assertEqual(reasons[_vid(3)], "blocked title")      # gambling language next to a staking product
        self.assertEqual(reasons[_vid(5)], "language")
        self.assertEqual(reasons[_vid(7)], "too old")

    def test_never_repeats_a_video_or_a_second_recap_of_the_same_game(self):
        first = videos.draft(date(2099, 5, 10), "2099-05-10-tg-2", [], REPORT, NOW, ok_check)
        history = [{**first, "status": "published"}]
        second = videos.draft(date(2099, 5, 10), "2099-05-10-tg-4", history, REPORT, NOW, ok_check)
        self.assertNotEqual(first["video"]["id"], second["video"]["id"])
        history.append({**second, "status": "approved"})
        keys = [videos.game_key(p["video"]["title"]) for p in (first, second)]
        third = videos.draft(date(2099, 5, 11), "2099-05-11-tg-2", history, REPORT, NOW, ok_check)
        posted_keys = {k for k in keys if k}
        if third:
            self.assertNotIn(third["video"]["id"], {first["video"]["id"], second["video"]["id"]})
            self.assertFalse(videos.game_key(third["video"]["title"]) in posted_keys and posted_keys)

    def test_unverifiable_videos_are_never_drafted(self):
        self.assertIsNone(videos.draft(date(2099, 5, 10), "2099-05-10-tg-2", [], _report(REPORT["youtube"][0]), NOW,
                                       lambda url: {"ok": False, "error": "gone"}))
        self.assertIsNone(videos.draft(date(2099, 5, 10), "2099-05-10-tg-2", [], _report(REPORT["youtube"][0]), NOW,
                                       lambda url: {"ok": None, "error": "unreachable"}))


class TestVideoPost(unittest.TestCase):
    def setUp(self):
        self.post = videos.draft(date(2099, 5, 10), "2099-05-10-tg-2", [], REPORT, NOW, ok_check)

    def test_post_passes_qa_and_the_cmo_and_claims_nothing_it_cannot_show(self):
        result = QaComplianceAgent().inspect_telegram_post(self.post)
        self.assertTrue(result["passed"], result["issues"])
        self.assertTrue(CmoAgent().review_for_release(self.post, NOW)["approved"])
        text = self.post["text"]
        self.assertNotRegex(text, r"\[\d{1,2}:\d{2}\]")   # no invented timestamps
        self.assertNotIn("Spot the winning move", text)     # no board pretending to come from the video
        self.assertNotIn("chess", self.post)
        self.assertIn("Real Channel", text)                  # the channel name oEmbed reports
        self.assertEqual(self.post["format"], "video")
        self.assertLessEqual(len(self.post["hook"]), 110)
        self.assertFalse(self.post["hook"].endswith("."))

    def test_keyboard_leads_with_the_video_then_the_mini_app(self):
        rows = telegram_publisher.build_keyboard(self.post)["inline_keyboard"]
        self.assertEqual(len(rows), 2)
        self.assertIn("youtube.com/watch", rows[0][0]["url"])
        self.assertIn("t.me/chess_matbot", rows[1][0]["url"])

    def test_link_preview_shows_the_player_large_above_the_text(self):
        options = telegram_publisher.link_preview_options(self.post)
        self.assertEqual(options, {"url": self.post["video_url"], "prefer_large_media": True, "show_above_text": True})
        self.assertEqual(telegram_publisher.link_preview_options({"text": "x"}), {"is_disabled": True})
        self.assertEqual(telegram_publisher.link_preview_options({"link_preview": {"url": "https://evil.example/x"}}),
                         {"is_disabled": True})

    def test_dry_run_publish_reports_a_preview_message(self):
        with patch.object(telegram_publisher, "_credentials", return_value=(None, None)):
            out = telegram_publisher.publish(self.post, dry_run=True)
        self.assertEqual(out["would_send"], "message")
        self.assertEqual(out["link_preview"]["url"], self.post["video_url"])

    def test_a_removed_video_is_not_sent(self):
        with patch.object(videos, "verify", return_value={"ok": False, "error": "oEmbed HTTP 404"}):
            with self.assertRaisesRegex(RuntimeError, "no longer available"):
                telegram_publisher._check_video(self.post)
        with patch.object(videos, "verify", return_value={"ok": None, "error": "unreachable"}):
            telegram_publisher._check_video(self.post)  # unknown is not proof of removal

    def test_approval_binds_the_preview(self):
        before = gate.content_hash(self.post)
        changed = json.loads(json.dumps(self.post))
        changed["link_preview"]["url"] = "https://www.youtube.com/watch?v=NMCTiVrvOMI"
        self.assertNotEqual(before, gate.content_hash(changed))


class TestRefresh(unittest.TestCase):
    def test_a_due_video_slot_is_swapped_once_for_a_clearly_better_video(self):
        day = NOW.date().isoformat()
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)):
            weak = _report(_item(9, "A quiet club game recap", views=6_000, signal="unproven", channel="Small Channel"))
            stale = videos.draft(NOW.date(), f"{day}-tg-2", [], weak, NOW - timedelta(days=1), ok_check)
            stale.update(scheduled_at=f"{day}T12:45:00Z", status="approved", approval={"by": "agent:cmo"})
            far = {**stale, "id": f"{day}-tg-4", "scheduled_at": f"{day}T19:30:00Z"}
            queue.save(stale)
            queue.save(far)
            with patch.object(videos, "DISCOVERY_FILE", Path(directory) / "latest.json"):
                (Path(directory) / "latest.json").write_text(json.dumps(REPORT))
                swapped = videos.refresh_due(NOW + timedelta(hours=1), entries=[], check=ok_check,
                                             qa_check=QaComplianceAgent().inspect_telegram_post)
                self.assertEqual(swapped, [f"{day}-tg-2"])  # tg-4 is more than 5 hours out
                fresh = queue.load(f"{day}-tg-2")
                self.assertEqual(fresh["status"], "draft")   # the CMO and the gate decide on it again
                self.assertNotIn("approval", fresh)
                self.assertEqual(fresh["video"]["replaced"], stale["video"]["id"])
                self.assertNotEqual(fresh["video"]["id"], stale["video"]["id"])
                self.assertEqual(fresh["scheduled_at"], f"{day}T12:45:00Z")
                self.assertEqual(videos.refresh_due(NOW + timedelta(hours=2), entries=[], check=ok_check), [])


class TestPuzzleQuiz(unittest.TestCase):
    def test_quiz_has_one_right_answer_that_matches_the_solution(self):
        for p in json.loads(library.BANK.read_text())["puzzles"][:150]:
            with self.subTest(puzzle=p["id"]):
                quiz = library.quiz(p)
                fields = telegram_publisher.quiz_fields({"quiz": quiz}, "@chess_hub")
                self.assertIsNotNone(fields)
                self.assertEqual(fields["type"], "quiz")
                self.assertTrue(fields["is_anonymous"])
                self.assertLessEqual(len(fields["explanation"]), 200)
                board = chess.Board(p["fen"])
                right = board.parse_san(quiz["options"][quiz["correct"]])
                self.assertEqual(right, board.parse_san(p["solution"][0]))
                self.assertFalse(any(o.endswith(("+", "#")) for o in quiz["options"]))
                n = 1 if p["claim"] == "mate_in_1" else 2
                for i, option in enumerate(quiz["options"]):
                    if i == quiz["correct"]:
                        continue
                    board.push(board.parse_san(option))
                    try:  # a wrong option must not also force the mate
                        self.assertFalse(board.is_checkmate())
                        if n == 2 and not board.is_game_over():
                            self.assertFalse(all(chesscheck._after_reply(board, r, 1) for r in list(board.legal_moves)))
                    finally:
                        board.pop()

    def test_correct_answer_position_varies(self):
        bank = json.loads(library.BANK.read_text())["puzzles"][:60]
        self.assertGreater(len({library.quiz(p)["correct"] for p in bank}), 1)

    def test_bad_quiz_specs_are_dropped_not_sent(self):
        self.assertIsNone(telegram_publisher.quiz_fields({"quiz": {"question": "q", "options": ["a"], "correct": 0}}, "@c"))
        self.assertIsNone(telegram_publisher.quiz_fields({"quiz": {"question": "q", "options": ["a", "b"], "correct": 2}}, "@c"))
        self.assertIsNone(telegram_publisher.quiz_fields({}, "@c"))


class TestDailyBatch(unittest.TestCase):
    def test_four_slot_day_builds_puzzle_quiz_video_lesson_video(self):
        day = date(2099, 5, 10)
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.dict(queue.CONFIG["telegram"], PLAN), \
                patch.object(videos, "DISCOVERY_FILE", Path(directory) / "latest.json"), \
                patch.object(videos, "verify", side_effect=ok_check), \
                patch.object(queue, "utcnow", return_value=NOW):
            (Path(directory) / "latest.json").write_text(json.dumps(REPORT))
            batch = ContentEngineOrchestrator(plan_date=day).generate_telegram_daily_batch(target_date=day, render_images=False)
            self.assertEqual(batch["posts_created"], 4)
            posts = [queue.load(f"{day}-tg-{i}") for i in range(1, 5)]
            self.assertEqual([p["format"] for p in posts][1::2], ["video", "video"])
            self.assertIn("quiz", posts[0])
            self.assertNotIn("reaction", posts[0]["text"].lower())
            self.assertNotEqual(posts[1]["video"]["id"], posts[3]["video"]["id"])
            for p in posts:
                self.assertTrue(p["qa"]["passed"], p["qa"]["issues"])

    def test_two_same_kind_videos_same_day_stay_distinct_for_cmo_review(self):
        day = date(2099, 5, 11)
        blitz_report = _report(
            _item(11, "FIDE World Blitz Championship 2026 | Day 2 | Carlsen, Niemann", views=650_000, channel="FIDE chess", event=True),
            _item(12, "FIDE World Blitz Championship 2026 | Knockout Final | Magnus & Arjun", views=720_000, channel="Chesscom Events", event=True),
        )
        ok_real = lambda url: {"ok": True, "title": next(i["title"] for i in blitz_report["youtube"] if i["url"] == url),
                               "channel": next(i["channel"] for i in blitz_report["youtube"] if i["url"] == url),
                               "checked_at": queue.iso(NOW)}
        first = videos.draft(day, f"{day}-tg-2", [], blitz_report, NOW, ok_real)
        second = videos.draft(day, f"{day}-tg-4", [{**first, "status": "approved"}], blitz_report, NOW, ok_real)
        self.assertIsNotNone(first)
        self.assertIsNotNone(second)
        self.assertNotEqual(first["video"]["id"], second["video"]["id"])
        self.assertIn("World Blitz", first["hook"])
        self.assertFalse(library._too_close(second["text"], [first["text"]]))

    def test_shouting_youtube_title_is_calmed_and_passes_qa(self):
        shouting = _report(_item(21, "HUGE BLUNDER!! INSANE MAGNUS GAME!! CRUSHING FINISH!!!", views=900_000, channel="GothamChess"))
        ok_shout = lambda url: {"ok": True, "title": shouting["youtube"][0]["title"], "channel": "GothamChess", "checked_at": queue.iso(NOW)}
        post = videos.draft(date(2099, 5, 12), "2099-05-12-tg-4", [], shouting, NOW, ok_shout)
        self.assertIsNotNone(post)
        qa_res = QaComplianceAgent().inspect_telegram_post(post)
        self.assertTrue(qa_res["passed"], qa_res["issues"])

    def test_video_slot_falls_back_to_a_lesson_when_nothing_is_verifiable(self):
        day = date(2099, 5, 12)
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.dict(queue.CONFIG["telegram"], PLAN), \
                patch.object(videos, "DISCOVERY_FILE", Path(directory) / "missing.json"), \
                patch.object(videos, "verify", return_value={"ok": None, "error": "offline"}):
            ContentEngineOrchestrator(plan_date=day).generate_telegram_daily_batch(target_date=day, render_images=False)
            posts = [queue.load(f"{day}-tg-{i}") for i in range(1, 5)]
            self.assertTrue(all(p["format"] != "video" for p in posts))
            self.assertEqual(len({p["hook"] for p in posts}), 4)


if __name__ == "__main__":
    unittest.main()
