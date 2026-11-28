"""The content library: verified puzzle bank, lesson library, and the rebuild of drafts the CMO refused as repeats."""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

import chess

from agents import CmoAgent, ContentEngineOrchestrator, QaComplianceAgent, SmmCopywriterAgent
from pipeline import chesscheck, library, queue

PLAN = {"slots_utc": ["09:30", "15:30"], "formats": ["tactics", "academy_lesson"]}


def _bank():
    return json.loads(library.BANK.read_text())["puzzles"]


class TestPuzzleBank(unittest.TestCase):
    def test_every_puzzle_is_verified_white_to_move_with_one_right_poll_answer(self):
        bank = _bank()
        self.assertGreaterEqual(len(bank), 1000)
        boards = set()
        for p in bank:
            with self.subTest(puzzle=p["id"]):
                board = chess.Board(p["fen"])
                self.assertEqual(board.turn, chess.WHITE)
                self.assertEqual(chesscheck.verify_puzzle(p["fen"], p["solution"], p["claim"]), [])
                boards.add(" ".join(p["fen"].split()[:4]))
                self.assertEqual(len(p["distractors"]), 2)
                for san in p["distractors"]:
                    move = board.parse_san(san)  # legal, or this raises
                    self.assertNotEqual(move, board.parse_san(p["solution"][0]))
                    board.push(move)
                    self.assertFalse(board.is_checkmate(), f"distractor {san} is also mate")
                    board.pop()
        self.assertEqual(len(boards), len(bank), "a position appears twice in the bank")

    def test_mate_in_one_puzzles_have_a_single_mating_move(self):
        for p in [p for p in _bank() if p["claim"] == "mate_in_1"][:200]:
            board = chess.Board(p["fen"])
            mates = []
            for move in board.legal_moves:
                board.push(move)
                if board.is_checkmate():
                    mates.append(move)
                board.pop()
            self.assertEqual(len(mates), 1, p["id"])


class TestLibraryPicks(unittest.TestCase):
    def test_puzzle_post_passes_qa_and_never_reuses_a_position_or_hook(self):
        qa_agent, writer = QaComplianceAgent(), SmmCopywriterAgent()
        entries, seen = [], set()
        for offset in range(14):
            day = date(2099, 3, 1) + timedelta(days=offset)
            spec = library.pick_puzzle(day, f"{day}-tg-1", entries)
            self.assertIsNotNone(spec)
            self.assertEqual(spec["claim"], "mate_in_2" if day.weekday() in library.MATE_IN_2_DAYS else "mate_in_1")
            board = " ".join(spec["fen"].split()[:4])
            self.assertNotIn(board, seen)
            seen.add(board)
            post = writer.draft_interactive_academy_drill(
                slot_id=f"{day}-tg-1", fen=spec["fen"], solution=spec["solution"], tactic_name=spec["tactic_name"],
                claim=spec["claim"], hook=spec["hook"], body=spec["body"], reveal_text=spec["reveal_text"])
            post["creative"].update(spec["creative"])
            result = qa_agent.inspect_telegram_post(post)
            self.assertTrue(result["passed"], result["issues"])
            self.assertNotIn("#", spec["body"].split("\n\n")[-1], "the poll must not give the mate away")
            self.assertNotIn(spec["hook"].lower(), {(e["hook"] or "").lower() for e in entries})
            entries.append({**post, "status": "published"})

    def test_an_archived_draft_still_burns_its_position(self):
        day = date(2099, 3, 2)
        first = library.pick_puzzle(day, f"{day}-tg-1", [])
        archived = {"id": f"{day}-tg-1", "kind": "telegram", "date": day.isoformat(), "hook": first["hook"],
                    "chess": {"fen": first["fen"]}, "status": "draft", "archived": {"reason": "test"}}
        again = library.pick_puzzle(day, f"{day}-tg-1", [archived])
        self.assertNotEqual(again["fen"], first["fen"])

    def test_every_lesson_passes_telegram_qa(self):
        qa_agent, writer = QaComplianceAgent(), SmmCopywriterAgent()
        lessons = library.lessons()
        self.assertGreater(len(lessons), 45, "fewer lessons than the repeat window means a guaranteed gap")
        self.assertEqual(len({l["hook"].lower() for l in lessons}), len(lessons))
        for lesson in lessons:
            with self.subTest(topic=lesson["topic"]):
                post = writer.draft_academy_lesson_telegram_post(
                    slot_id="2099-03-01-tg-2", topic=lesson["topic"], hook=lesson["hook"], body=lesson["body"])
                post["creative"].update(subhead=lesson["subhead"], steps=lesson["steps"])
                result = qa_agent.inspect_telegram_post(post)
                self.assertTrue(result["passed"], result["issues"])

    def test_a_lesson_returns_only_after_the_repeat_window(self):
        first = library.lessons()[0]
        ran = {"id": "2099-03-01-tg-2", "kind": "telegram", "date": "2099-03-01", "hook": first["hook"],
               "text": first["body"], "status": "published"}
        soon = library.pick_lesson(date(2099, 3, 10), "2099-03-10-tg-2", [ran])
        self.assertNotEqual(soon["hook"], first["hook"])
        with patch.object(library, "lessons", return_value=[first]):
            self.assertIsNone(library.pick_lesson(date(2099, 3, 10), "2099-03-10-tg-2", [ran]))
            later = date(2099, 3, 1) + timedelta(days=library.repeat_days() + 1)
            self.assertEqual(library.pick_lesson(later, f"{later}-tg-2", [ran])["hook"], first["hook"])

    def test_youtube_event_post_passes_qa_and_includes_watch_button_without_repeating(self):
        from pipeline import telegram_publisher, videos
        qa_agent = QaComplianceAgent()
        live = lambda url: {"ok": True, "title": "t", "channel": "Real Channel", "checked_at": "2099-03-01T00:00:00Z"}
        entries, seen = [], set()
        for offset in range(5):  # no discovery report: the verified vault alone carries five days without a repeat
            day = date(2099, 3, 1) + timedelta(days=offset)
            post = videos.draft(day, f"{day}-tg-2", entries, report={"youtube": []},
                                now=datetime(2099, 3, 1, tzinfo=timezone.utc), check=live)
            self.assertIsNotNone(post)
            self.assertNotIn(post["video"]["id"], seen)
            seen.add(post["video"]["id"])
            result = qa_agent.inspect_telegram_post(post)
            self.assertTrue(result["passed"], result["issues"])
            kb = telegram_publisher.build_keyboard(post)
            self.assertEqual(len(kb["inline_keyboard"]), 2)
            self.assertIn("youtube.com", kb["inline_keyboard"][0][0]["url"])  # the video leads; the Mini App follows
            entries.append({**post, "status": "published"})


class TestRepeatRebuild(unittest.TestCase):
    def test_a_draft_refused_as_a_repeat_is_archived_and_rebuilt_from_the_library(self):
        import autopilot
        day = date(2099, 4, 6)
        with tempfile.TemporaryDirectory() as directory, patch.object(queue, "QUEUE", Path(directory)), \
                patch.dict(queue.CONFIG["telegram"], PLAN):
            stale = {"id": f"{day}-tg-1", "kind": "telegram", "date": day.isoformat(), "category": "Tactics",
                     "format": "puzzle", "hook": "White to move. An old pool hook (Apr 06)", "text": "<b>old</b>",
                     "status": "draft", "scheduled_at": f"{day}T09:30:00Z",
                     "cmo_review": {"approved": False, "issues": ["hook is a recycled one disguised with a date badge"]}}
            queue.save(stale)
            self.assertTrue(autopilot._refused_repeat_with_fresh_content(stale))
            batch = ContentEngineOrchestrator(plan_date=day).generate_telegram_daily_batch(target_date=day, render_images=False)
            self.assertEqual(batch["posts_created"], 2)
            rebuilt = queue.load(f"{day}-tg-1")
            self.assertNotEqual(rebuilt["hook"], stale["hook"])
            self.assertIn("bank_id", rebuilt["chess"])
            archived = json.loads((Path(directory) / "_archive" / day.isoformat() / f"{day}-tg-1.json").read_text())
            self.assertIn("repeat", archived["archived"]["reason"])
            now = datetime(2099, 4, 6, 0, 5, tzinfo=timezone.utc)
            for entry in (rebuilt, queue.load(f"{day}-tg-2")):
                verdict = CmoAgent().review_for_release(entry, now)
                self.assertTrue(verdict["approved"], verdict["issues"])
            # A second batch keeps the fresh drafts instead of churning them.
            again = ContentEngineOrchestrator(plan_date=day).generate_telegram_daily_batch(target_date=day, render_images=False)
            self.assertTrue(all(p.get("preserved") for p in again["posts"]))

    def test_a_slot_whose_time_has_passed_is_not_rebuilt(self):
        import autopilot
        entry = {"status": "draft", "format": "puzzle", "category": "Tactics", "scheduled_at": "2099-04-06T09:30:00Z",
                 "cmo_review": {"approved": False, "issues": ["hook already ran in x within 45 days"]}}
        self.assertTrue(autopilot._refused_repeat_with_fresh_content(entry, datetime(2099, 4, 6, 9, 0, tzinfo=timezone.utc)))
        self.assertFalse(autopilot._refused_repeat_with_fresh_content(entry, datetime(2099, 4, 6, 10, 0, tzinfo=timezone.utc)))

    def test_refusals_for_other_reasons_are_left_to_people(self):
        import autopilot
        entry = {"status": "draft", "format": "puzzle", "category": "Tactics", "scheduled_at": "2099-04-06T09:30:00Z",
                 "cmo_review": {"approved": False, "issues": ["Hook must never end with a period ('.')"]}}
        self.assertFalse(autopilot._refused_repeat_with_fresh_content(entry))
        entry = {"status": "draft", "format": "product", "category": "Product", "scheduled_at": "2099-04-06T09:30:00Z",
                 "cmo_review": {"approved": False, "issues": ["hook already ran in x within 45 days"]}}
        self.assertFalse(autopilot._refused_repeat_with_fresh_content(entry), "the library cannot refill this format")


if __name__ == "__main__":
    unittest.main()
