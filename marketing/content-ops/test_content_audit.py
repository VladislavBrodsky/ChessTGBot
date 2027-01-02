"""Regression tests for the Content Engine Audit & Improvement Plan (all 5 workstreams)."""
from __future__ import annotations

import json
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import chess
from pipeline import (
    ai_refill,
    audio_studio,
    chesscheck,
    cleanup,
    gate,
    idea_bank,
    qa,
    queue,
    shorts_renderer,
    writer,
)


class TestIdeaBankAndChessAudit(unittest.TestCase):
    def test_verify_catalog_zero_errors(self):
        self.assertEqual(idea_bank.verify_catalog(), [])

    def test_double_check_mate2_is_real_double_check(self):
        item = next(i for i in idea_bank.IDEAS if i["id"] == "double-check-mate2")
        board = chess.Board(idea_bank.position(item))
        saw_double = False
        for tok in item["solution"]:
            board.push(board.parse_san(tok))
            if len(board.checkers()) >= 2:
                saw_double = True
        self.assertTrue(saw_double)
        self.assertTrue(board.is_checkmate())

    def test_evaluate_position_label_honest(self):
        mate_board = chess.Board("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1")
        pct, lbl = chesscheck.evaluate_position_label(mate_board)
        self.assertEqual(lbl, "M1")
        self.assertGreater(pct, 90)
        mate_board.push(mate_board.parse_san("Ra8#"))
        self.assertEqual(chesscheck.evaluate_position_label(mate_board), (100, "#"))

    def test_verify_prose_squares_catches_bad_claim(self):
        errs = chesscheck.verify_prose_squares(
            "6rk/5ppp/8/8/7Q/3B4/8/6K1 w - - 0 1",
            ["Qxh7#"],
            "The g8-king is pinned.",
        )
        self.assertTrue(any("g8-king" in e for e in errs))


class TestShortsRendererAndTTSAudit(unittest.TestCase):
    def test_san_to_spoken_disambiguation(self):
        self.assertEqual(shorts_renderer.san_to_spoken("Nbd7"), "Knight from b to d7")
        self.assertEqual(shorts_renderer.san_to_spoken("R1e8+"), "Rook from 1 to e8, check")
        self.assertEqual(shorts_renderer.san_to_spoken("e8=R#"), "pawn to e8, promoting to a Rook, checkmate")

    def test_clean_tts_prose_normalizes_hyphens_and_pawn_mates(self):
        out = shorts_renderer._clean_tts_prose("The f7-pawn falls before g7# and e8=R#")
        self.assertIn("f7 pawn", out)
        self.assertIn("pawn to g7, checkmate", out)
        self.assertIn("pawn to e8, promoting to a Rook, checkmate", out)

    def test_no_raw_slug_or_fake_dollar_in_scripts(self):
        for iid in ("scramble-7s-anastasia-clutch", "ugc-300-trap-stream", "ugc-500-match-stream", "ugc-1000-endgame-clutch"):
            spec = shorts_renderer.build_script_from_idea(iid)
            self.assertNotIn("Scramble 7S", spec["title"])
            blob = json.dumps(spec)
            self.assertNotRegex(blob, r"\$\s?(?:300|500|1,000)")
            self.assertNotIn("1.8K LIVE", blob)
            self.assertNotIn("1.4K LIVE", blob)
            self.assertNotIn("1.2K LIVE", blob)

    def test_only_legal_reply_strict(self):
        # arena-3min-blitz-fork has Kd7 as one of multiple legal replies
        spec = shorts_renderer.build_script_from_idea("arena-3min-blitz-fork")
        reply_scene = next(s for s in spec["scenes"] if s["id"] == "step_2")
        self.assertNotEqual(reply_scene["headline"], "ONLY LEGAL REPLY")
        # back-rank-deflection has Rxe8 as the ONLY legal reply
        spec2 = shorts_renderer.build_script_from_idea("back-rank-deflection")
        reply_scene2 = next(s for s in spec2["scenes"] if s["id"] == "step_2")
        self.assertEqual(reply_scene2["headline"], "ONLY LEGAL REPLY")

    def test_audio_studio_disables_silent_macos_say_fallback(self):
        with tempfile.TemporaryDirectory() as td:
            out_wav = Path(td) / "vo.wav"
            with mock.patch.dict(os.environ, {"ELEVENLABS_API_KEY": "", "OPENAI_API_KEY": "", "W3_ALLOW_MACOS_SAY": "0"}):
                with mock.patch.object(audio_studio, "_synthesize_edge_tts", side_effect=ConnectionError("dns down")) as mock_edge:
                    with mock.patch("time.sleep"):
                        with self.assertRaises(RuntimeError):
                            audio_studio.synthesize_tts("Hello chess world", out_wav)
                    self.assertEqual(mock_edge.call_count, 4)


class TestQAGateAndRuntimeAudit(unittest.TestCase):
    def test_puzzle_spoiler_hash_leak_rejected(self):
        post = {
            "id": "2026-12-23-tg-1",
            "kind": "telegram",
            "category": "Tactics",
            "format": "puzzle",
            "hook": "Spot the forced checkmate in two",
            "text": "<b>Spot the forced checkmate in two</b>\n\nVote below:\n❤ Qb8#   🔥 Rd8   👏 Bxf7",
            "cta": "play",
            "chess": {
                "fen": "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
                "solution": ["Qb8+", "Nxb8", "Rd8#"],
                "claim": "mate_in_2",
            },
        }
        res = qa.check_telegram(post)
        self.assertFalse(res["passed"])
        self.assertTrue(any("leaks checkmate symbol" in i for i in res["issues"]))

    def test_check_video_rejects_missing_file_and_macos_say(self):
        entry = {
            "id": "2026-12-23-yt-1",
            "kind": "youtube",
            "category": "Tactics",
            "format": "short",
            "is_short": True,
            "idea_id": "morphy-opera-finish",
            "title": "Spot Morphy's Opera Mate #Shorts",
            "description": "Classic queen sacrifice tactic.",
            "video_path": "/nonexistent/short.mp4",
            "tts_provider": "macos_say",
        }
        with mock.patch.dict(os.environ, {"W3_ALLOW_MACOS_SAY": "0"}):
            res = qa.check_video(entry, require_file=True)
        self.assertFalse(res["passed"])
        self.assertTrue(any("macos_say" in i for i in res["issues"]))
        self.assertTrue(any("missing from disk" in i for i in res["issues"]))

    def test_gate_includes_youtube(self):
        self.assertIn("youtube", gate.CHECKS)
        self.assertIs(gate.CHECKS["youtube"], qa.check_video)

    def test_writer_brief_for_missing_slot_and_ai_refill_bounds(self):
        entry = {
            "id": "2026-12-23-tg-2",
            "kind": "telegram",
            "date": "2026-12-23",
            "category": "Tactics",
            "format": "puzzle",
            "scheduled_at": "2026-12-23T12:00:00Z",
        }
        brief = writer.brief_for(entry, queue.utcnow())
        self.assertEqual(brief["slot"]["slot"], 2)

        with mock.patch.object(ai_refill, "brief_for", side_effect=KeyError("slot")):
            with mock.patch.object(ai_refill, "queue") as mq:
                mq.save = mock.Mock()
                mq.iso = queue.iso
                with self.assertRaises(KeyError):
                    ai_refill.rewrite(entry, "missing slot", queue.utcnow())
                self.assertEqual(entry["ai_refill"]["attempts"], 1)

    def test_purge_old_video_artifacts_protects_unpublished(self):
        with tempfile.TemporaryDirectory() as td:
            state_dir = Path(td) / "state"
            shorts_dir = state_dir / "shorts"
            audio_dir = state_dir / "audio-cache"
            old_unused = shorts_dir / "old-unused"
            old_protected = shorts_dir / "old-protected"
            old_unused.mkdir(parents=True)
            old_protected.mkdir(parents=True)
            audio_dir.mkdir(parents=True)
            (old_unused / "short.mp4").write_bytes(b"x" * 1024)
            (old_protected / "short.mp4").write_bytes(b"x" * 1024)
            old_wav = audio_dir / "vo-old.wav"
            old_wav.write_bytes(b"x" * 1024)
            old_ts = time.time() - 30 * 86400
            for p in (old_unused, old_unused / "short.mp4", old_protected, old_protected / "short.mp4", old_wav):
                os.utime(p, (old_ts, old_ts))

            mock_entries = [
                {"id": "2026-12-23-yt-1", "status": "approved", "idea_id": "old-protected", "video_path": str(old_protected / "short.mp4")}
            ]
            with mock.patch.object(cleanup, "queue") as mq:
                mq.HERE = Path(td)
                mq.all_entries.return_value = mock_entries
                res = cleanup.purge_old_video_artifacts(retention_days=7, audio_cache_days=14, dry_run=False)
            self.assertFalse(old_unused.exists())
            self.assertTrue(old_protected.exists())
            self.assertFalse(old_wav.exists())
            self.assertEqual(res["shorts_deleted"], 1)
            self.assertEqual(res["audio_deleted"], 1)


class TestRound2QueueUnblockAndAntiRecycle(unittest.TestCase):
    def test_cmo_release_review_rechecks_resolved_qa_only_hold(self):
        from datetime import datetime, timezone
        from agents.cmo import CmoAgent

        now = datetime(2026, 12, 23, 8, 0, tzinfo=timezone.utc)
        entry = {
            "id": "2026-12-23-yt-9",
            "kind": "youtube",
            "date": "2026-12-23",
            "slot": 9,
            "category": "Tactics",
            "format": "short",
            "is_short": True,
            "idea_id": "morphy-opera-finish",
            "hook": "Spot Morphy's Opera Mate #Shorts",
            "title": "Spot Morphy's Opera Mate #Shorts",
            "description": "Classic queen sacrifice tactic.",
            "scheduled_at": "2026-12-23T18:00:00Z",
            "status": "draft",
            "qa": {"passed": True, "issues": []},
        }
        entry["cmo_review"] = {
            "content": gate.content_hash(entry),
            "canvas": None,
            "approved": False,
            "issues": ["fails current QA: raw idea slug leaked into title: back-rank-ra8"],
            "viral_score": None,
            "at": "2026-12-22T00:00:00Z",
        }
        cmo = CmoAgent()
        with mock.patch("agents.cmo.hygiene.review_state", return_value=("review", [])):
            with mock.patch.object(gate, "content_blockers", return_value=[]):
                with mock.patch.object(cmo, "review_for_release", return_value={"approved": True, "issues": [], "viral_score": 95}):
                    with mock.patch("agents.cmo.queue") as mq:
                        mq.iso = queue.iso
                        mq.set_status = mock.Mock()
                        res = cmo.release_review(entry, now, dry_run=False)
        self.assertEqual(res["decision"], "approved")
        self.assertTrue(entry["cmo_review"]["approved"])

    def test_orchestrator_falls_back_to_idea_bank_and_expands_academy(self):
        from datetime import date
        from agents.orchestrator import ContentEngineOrchestrator

        # All 7 hardcoded tg_tactics_pool hooks pre-seeded as already used
        used_hooks = [
            "White to move. Morphy's Opera finish — find the forced mate in 2",
            "White to move. Both bishops slice the queenside — mate in 2",
            "White to move. Force Black's rook to smother its own king",
            "White to move. Black's king hides in the corner — mate in 2",
            "White to move. One knight defends h7 — break through in 2",
            "White to move. The g6-pawn grips the castle — mate in 3",
            "White to move. Heavy pieces crowd the e-file — mate in 2",
        ]
        orch = ContentEngineOrchestrator()
        with tempfile.TemporaryDirectory() as td:
            qdir = Path(td)
            with mock.patch.object(queue, "QUEUE", qdir):
                for idx, h in enumerate(used_hooks, start=1):
                    queue.save({
                        "id": f"2026-12-0{idx}-tg-1",
                        "kind": "telegram",
                        "date": f"2026-12-0{idx}",
                        "status": "published",
                        "hook": h,
                        "text": h,
                    })
                with mock.patch.dict(queue.CONFIG["telegram"], {"slots_utc": ["09:30", "15:30"], "formats": ["tactics", "academy_lesson"]}):
                    res = orch.generate_telegram_daily_batch(target_date=date(2026, 12, 25), render_images=False)
                    self.assertEqual(res["posts_created"], 2)
                    p1 = queue.load("2026-12-25-tg-1")
                    self.assertNotIn("Dec 25", p1["hook"])
                    self.assertNotIn("#", p1["text"])
                    self.assertTrue(qa.check_telegram(p1)["passed"], qa.check_telegram(p1)["issues"])

                    # Generate 15 more consecutive days (16 total with 2026-12-25-tg-2) and verify zero repeats
                    seen_academy = {queue.load("2026-12-25-tg-2")["hook"]}
                    for day_num in range(1, 16):
                        d_str = f"2027-01-{day_num:02d}"
                        with mock.patch.dict(queue.CONFIG["telegram"], {"slots_utc": ["15:30"], "formats": ["academy_lesson"]}):
                            orch.generate_telegram_daily_batch(target_date=date.fromisoformat(d_str), render_images=False)
                            ap = queue.load(f"{d_str}-tg-1")
                            self.assertNotIn(ap["hook"], seen_academy, f"Repeated academy hook on {d_str}: {ap['hook']}")
                            seen_academy.add(ap["hook"])
                    self.assertEqual(len(seen_academy), 16)


class TestPuzzleQualityGatesAndAntiTrivial(unittest.TestCase):
    def test_qa_rejects_trivial_mate_in_1_and_bare_boards(self):
        from datetime import datetime, timezone
        from agents.cmo import CmoAgent

        bad_positions = [
            ("1k6/ppp5/8/8/8/8/5PPP/3R2K1 w - - 0 1", ["Rd8#"], "mate_in_1"),
            ("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", ["Ra8#"], "mate_in_1"),
            ("6k1/5ppp/8/8/8/1B6/5Q2/6K1 w - - 0 1", ["Qxf7+", "Kh8", "Qf8#"], "mate_in_2"),
        ]
        cmo = CmoAgent()
        now = datetime(2026, 12, 23, 12, 0, tzinfo=timezone.utc)
        for fen, sol, claim in bad_positions:
            tg = {
                "id": "2026-12-23-tg-1",
                "kind": "telegram",
                "date": "2026-12-23",
                "category": "Tactics",
                "format": "puzzle",
                "hook": "White to move. Find the forcing continuation",
                "text": "<b>White to move. Find the forcing continuation</b>\n\nCalculate carefully before voting.",
                "cta": "play",
                "chess": {"fen": fen, "solution": sol, "claim": claim},
            }
            xp = {
                "id": "2026-12-23-x-1",
                "kind": "x_post",
                "category": "Tactics",
                "format": "puzzle",
                "hook": "White to move. Find the forcing continuation",
                "text": "White to move. Find the forcing continuation\n\nCalculate carefully.",
                "chess": {"fen": fen, "solution": sol, "claim": claim},
            }
            self.assertFalse(qa.check_telegram(tg)["passed"], f"tg should reject {fen}")
            self.assertFalse(qa.check_x_post(xp)["passed"], f"x should reject {fen}")
            self.assertFalse(cmo.review_for_release(tg, now)["approved"], f"cmo should reject {fen}")

    def test_qa_rejects_duplicate_hook_body_and_move_spoiler(self):
        fen = "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16"
        sol = ["Qb8+", "Nxb8", "Rd8#"]
        dup_post = {
            "id": "2026-12-23-tg-1",
            "kind": "telegram",
            "category": "Tactics",
            "format": "puzzle",
            "hook": "White to move. Black's king is stranded on e8 under heavy pressure",
            "text": (
                "<b>White to move. Black's king is stranded on e8 under heavy pressure</b>\n\n"
                "Black's king is stranded on e8 under heavy pressure. Choose your move.\n\n"
                "❤ Rd8   🔥 Qb8   👏 Bxf7"
            ),
            "cta": "play",
            "chess": {"fen": fen, "solution": sol, "claim": "mate_in_2"},
        }
        dup_res = qa.check_telegram(dup_post)
        self.assertFalse(dup_res["passed"])
        self.assertTrue(any("repeats the hook" in i for i in dup_res["issues"]))

        spoiler_post = {
            **dup_post,
            "text": (
                "<b>White to move. Morphy's Opera finish — mate in 2</b>\n\n"
                "Try the queen sacrifice Qb8 right away before Black escapes.\n\n"
                "❤ Rd8   🔥 Qb8   👏 Bxf7"
            ),
            "hook": "White to move. Morphy's Opera finish — mate in 2",
        }
        sp_res = qa.check_telegram(spoiler_post)
        self.assertFalse(sp_res["passed"])
        self.assertTrue(any("leaks the winning move" in i for i in sp_res["issues"]))

    def test_qa_video_and_selector_ban_trivial_mate_in_1(self):
        for bad_id in ("queenside-backrank-mate1", "back-rank-ra8", "battery-mate-h7"):
            res = qa.check_video(
                {
                    "id": "2026-12-24-yt-1",
                    "kind": "youtube",
                    "category": "Tactics",
                    "format": "short",
                    "is_short": True,
                    "idea_id": bad_id,
                    "title": "Spot This Chess Tactic #Shorts",
                    "description": "Quick blitz tactic.",
                },
                require_file=False,
            )
            self.assertFalse(res["passed"], f"check_video should reject {bad_id}")
            self.assertTrue(any("mate-in-1" in i or "multi-move" in i for i in res["issues"]))

        # Verify selector never returns a trivial mate_in_1 puzzle across repeated picks
        picked = set()
        for _ in range(30):
            iid = shorts_renderer.next_unposted_idea_id(exclude_ids=picked)
            idea_obj = next(i for i in idea_bank.IDEAS if i["id"] == iid)
            if idea_obj.get("kind") in ("puzzle", "time_scramble"):
                self.assertNotEqual(idea_obj.get("claim"), "mate_in_1", f"selector picked trivial M1 {iid}")
            picked.add(iid)

    def test_telegram_puzzle_rotation_quality_over_20_days(self):
        from datetime import date, timedelta
        from agents.orchestrator import ContentEngineOrchestrator

        orch = ContentEngineOrchestrator()
        start = date(2027, 2, 1)
        with tempfile.TemporaryDirectory() as td:
            qdir = Path(td)
            with mock.patch.object(queue, "QUEUE", qdir):
                with mock.patch.dict(
                    queue.CONFIG["telegram"],
                    {"slots_utc": ["09:30"], "formats": ["tactics"], "weekly_formats": {}, "format_overrides": {}},
                ):
                    for offset in range(20):
                        d = start + timedelta(days=offset)
                        d_str = d.isoformat()
                        orch.generate_telegram_daily_batch(target_date=d, render_images=False)
                        p = queue.load(f"{d_str}-tg-1")
                        ch = p["chess"]
                        self.assertIn(ch["claim"], ("mate_in_2", "mate_in_3"), d_str)
                        self.assertGreaterEqual(len(ch["solution"]), 3, d_str)
                        res = qa.check_telegram(p)
                        self.assertTrue(res["passed"], f"{d_str}: {res['issues']}")
                        # Confirm interactive choices (native Telegram Quiz or legacy reaction distractors) are valid and not dummy Kf1/Kh1
                        if p.get("quiz"):
                            opts = list(p["quiz"].get("options") or [])
                            self.assertEqual(len(opts), 3, d_str)
                            self.assertEqual(len(set(opts)), 3, d_str)
                            sol0 = ch["solution"][0].rstrip("+#")
                            self.assertEqual(opts[p["quiz"]["correct"]], sol0, d_str)
                            self.assertNotEqual(set(opts) - {sol0}, {"Kf1", "Kh1"}, d_str)
                        else:
                            choice_lines = [ln for ln in p["text"].splitlines() if "❤" in ln]
                            self.assertTrue(choice_lines, d_str)
                            self.assertNotIn("Kf1", choice_lines[0], d_str)
                            self.assertNotIn("Kh1", choice_lines[0], d_str)
                        # Confirm reveal text is populated and clean
                        rev = (p.get("reveal") or {}).get("text", "")
                        self.assertIn("Solution:", rev, d_str)
                        self.assertNotIn("Calculation complete.", rev, d_str)
                        # Mark as published so next day forces fresh rotation through the puzzle bank
                        p["status"] = "published"
                        queue.save(p)


class TestGrowthFunnelAttributionAndWeeklyMix(unittest.TestCase):
    def test_brand_with_startapp_preserves_intent_and_attribution(self):
        from pipeline import brand

        self.assertIn("startapp=mk_tg_academy_2026_12_24_tg_1", brand.with_startapp(brand.TG_ACADEMY, "tg", "2026-12-24-tg-1"))
        self.assertIn("startapp=mk_tg_play_2026_12_24_tg_2", brand.with_startapp(brand.TG_APP, "tg", "2026-12-24-tg-2"))
        self.assertIn("startapp=mk_tg_practice_2026_12_24_tg_2", brand.with_startapp(brand.TG_PRACTICE, "tg", "2026-12-24-tg-2"))
        self.assertIn("startapp=mk_tg_arena_2026_12_24_tg_2", brand.with_startapp(brand.TG_ARENA, "tg", "2026-12-24-tg-2"))
        self.assertIn("startapp=mk_tg_box_2026_12_24_tg_2", brand.with_startapp(brand.TG_BOX, "tg", "2026-12-24-tg-2"))
        # Share URLs and already-attributed mk_ links are left untouched
        self.assertEqual(brand.with_startapp(brand.TG_SHARE_DUEL, "tg", "2026-12-24-tg-2"), brand.TG_SHARE_DUEL)
        already = f"{brand.TG_APP}?startapp=mk_web_academy"
        self.assertEqual(brand.with_startapp(already, "tg", "2026-12-24-tg-1"), already)

    def test_telegram_7_day_weekly_mix_covers_play_and_academy_pillars(self):
        from datetime import date, timedelta
        from agents.orchestrator import ContentEngineOrchestrator
        from pipeline import videos

        orch = ContentEngineOrchestrator()
        # 2027-03-01 is a Monday -> spans Mon..Sun
        monday = date(2027, 3, 1)
        ctas_seen = set()
        categories_seen = set()
        formats_seen = set()
        expected_slots = len(queue.CONFIG["telegram"]["slots_utc"])
        ok_oembed = lambda url: {"ok": True, "title": f"Chess clip {videos.video_id(url)}", "channel": "Chess.com", "checked_at": "2027-03-01T00:00:00Z"}
        with tempfile.TemporaryDirectory() as td:
            with mock.patch.object(queue, "QUEUE", Path(td)), \
                    mock.patch.object(videos, "verify", side_effect=ok_oembed):
                for offset in range(7):
                    d = monday + timedelta(days=offset)
                    res = orch.generate_telegram_daily_batch(target_date=d, render_images=False)
                    self.assertEqual(res["posts_created"], expected_slots, d.isoformat())
                    for slot in range(1, expected_slots + 1):
                        post = queue.load(f"{d.isoformat()}-tg-{slot}")
                        qa_res = qa.check_telegram(post)
                        self.assertTrue(qa_res["passed"], f"{post['id']}: {qa_res['issues']}")
                        self.assertNotIn("@Web3ChessBot", post["text"])
                        ctas_seen.add(post["cta"])
                        categories_seen.add(post["category"])
                        formats_seen.add(post.get("format"))
        self.assertTrue({"academy_app", "practice", "play", "duel_friend", "rules"}.issubset(ctas_seen), ctas_seen)
        self.assertTrue({"Tactics", "Academy", "Openings", "Product", "Match Rules", "Chess News"}.issubset(categories_seen), categories_seen)
        self.assertIn("video", formats_seen)

    def test_shorts_end_cards_split_by_intent_and_name_chess_matbot(self):
        acad_script = shorts_renderer.build_script_from_idea("morphy-opera-finish")
        acad_cta = next(s for s in acad_script["scenes"] if s["id"] == "cta")
        self.assertEqual(acad_cta["move_badge"], "@CHESS_MATBOT")
        self.assertIn("web3chess.online/academy", acad_cta["sub"].lower())
        self.assertIn("academy", acad_cta["narration"].lower())

        play_script = shorts_renderer.build_script_from_idea("scramble-7s-anastasia-clutch")
        play_cta = next(s for s in play_script["scenes"] if s["id"] == "cta")
        self.assertEqual(play_cta["move_badge"], "@CHESS_MATBOT")
        self.assertIn("@chess_matbot", play_cta["sub"].lower())
        self.assertIn("telegram", play_cta["narration"].lower())
        self.assertIn("link in bio", play_cta["narration"].lower())

    def test_fetch_product_kpis_handles_unconfigured_and_live_payload(self):
        from pipeline import analytics

        with mock.patch.dict(os.environ, {"W3_ADMIN_TOKEN": "", "METRICS_READ_TOKEN": ""}):
            unconf = analytics.fetch_product_kpis()
            self.assertFalse(unconf["available"])
            self.assertEqual(unconf["error"], "not_configured")

        fake_resp = mock.Mock(ok=True, status_code=200)
        fake_resp.json.return_value = {
            "waep_7d": 42,
            "dau": 12,
            "wau": 35,
            "mau": 90,
            "retention": {"d1": {"rate": 0.32}, "d7": {"rate": 0.18}},
            "sources": [
                {"campaign": "mk_tg_academy_2026_12_24_tg_1", "registrations": 10, "players": 3, "academy_active": 6},
                {"campaign": "mk_tg_play_2026_12_24_tg_2", "registrations": 8, "players": 5, "academy_active": 1},
            ],
        }
        with mock.patch.dict(os.environ, {"W3_ADMIN_TOKEN": "test-tok", "W3_API_BASE": "https://api.web3chess.online"}):
            with mock.patch.object(analytics.requests, "get", return_value=fake_resp) as mocked_get:
                live = analytics.fetch_product_kpis()
        mocked_get.assert_called_once_with(
            "https://api.web3chess.online/api/v1/admin/player-metrics",
            headers={"Authorization": "Bearer test-tok", "X-Metrics-Token": "test-tok"},
            timeout=10,
        )
        self.assertTrue(live["available"])
        self.assertEqual(live["waep_7d"], 42)
        self.assertEqual(live["attributed_play_starts"], 8)
        self.assertEqual(live["attributed_academy_starts"], 7)
        self.assertEqual(live["d1_retention_pct"], 32.0)
        self.assertEqual(live["by_bucket"]["tg_academy"]["academy_active"], 6)
        self.assertEqual(live["by_bucket"]["tg_play"]["players"], 5)

    def test_vidiq_keyword_filter_rejects_off_topic_youtube_tags(self):
        from pipeline import vidiq_brain

        self.assertFalse(vidiq_brain.is_chess_keyword("death metal"))
        self.assertFalse(vidiq_brain.is_chess_keyword("melodic death metal"))
        self.assertFalse(vidiq_brain.is_chess_keyword("vibe music"))
        self.assertFalse(vidiq_brain.is_chess_keyword("how chess"))
        self.assertFalse(vidiq_brain.is_chess_keyword("pin"))
        self.assertTrue(vidiq_brain.is_chess_keyword("chess pin tactics"))
        self.assertTrue(vidiq_brain.is_chess_keyword("guess the elo"))
        self.assertTrue(vidiq_brain.is_chess_keyword("blitz chess tips for beginners"))

    def test_shorts_persistent_footer_names_chess_matbot_and_countdown_subscribes(self):
        from pipeline import shorts_renderer

        script = shorts_renderer.build_script_from_idea("guess-elo-philidor-m3")
        countdown = next(s for s in script["scenes"] if s["id"] == "countdown")
        self.assertIn("SUBSCRIBE", countdown["badge"])

        timed = [{**s, "start": i * 3.0, "end": (i + 1) * 3.0, "duration": 3.0} for i, s in enumerate(script["scenes"])]
        html = shorts_renderer._build_html_stage(script, timed, [], cta_pill_text=script["cta_pill_text"])
        self.assertIn("Search @chess_matbot on Telegram", html)
        self.assertNotIn("@chesshub_chat", html)

    def test_wave2a_shorts_product_benefits_traps_guess_elo_and_comment_loop(self):
        from pipeline import idea_bank, qa, shorts_renderer

        self.assertEqual(idea_bank.verify_catalog(), [])

        wave2a_ids = [
            "product-free-coach-drill",
            "product-academy-5-stages",
            "product-friend-duel-1tap",
            "product-stockfish-review",
            "petroff-queen-loss-trap",
            "vienna-copycat-trap",
            "italian-kiddie-f7-trap",
            "sicilian-alapin-queen-trap",
            "french-milner-barry-trap",
            "london-bishop-trap",
            "scandinavian-trap-b5",
            "guess-elo-philidor-m3",
            "guess-elo-black-smother-m3",
            "guess-elo-backrank-decoy-m2",
            "guess-elo-arabian-sac-m2",
            "scramble-5s-black-anastasia",
            "scramble-8s-black-bishop-sac",
        ]
        ideas_by_id = {i["id"]: i for i in idea_bank.IDEAS}
        for iid in wave2a_ids:
            self.assertIn(iid, ideas_by_id)
            idea = ideas_by_id[iid]
            script = shorts_renderer.build_script_from_idea(iid)
            meta = {
                "kind": "youtube",
                "category": idea["category"],
                "format": "short",
                "idea_id": iid,
                "title": script["title"],
                "description": script["description"],
                "tags": script["tags"],
            }
            qa_res = qa.check_video(meta, require_file=False)
            self.assertTrue(qa_res["passed"], f"{iid}: {qa_res['issues']}")
            self.assertNotIn("http", script["description"].lower())
            self.assertIn("subscribe", script["description"].lower())
            self.assertIn("@chess_matbot", script["description"].lower())
            cta = next(s for s in script["scenes"] if s["id"] == "cta")
            self.assertEqual(cta["move_badge"], "@CHESS_MATBOT")
            self.assertIn("link in bio", cta["narration"].lower())

        # Product-benefit CTAs are distinct and highlight real features
        product_checks = {
            "product-free-coach-drill": "coach",
            "product-academy-5-stages": "100",
            "product-friend-duel-1tap": "friend",
            "product-stockfish-review": "stockfish",
        }
        for iid, needle in product_checks.items():
            cta = next(s for s in shorts_renderer.build_script_from_idea(iid)["scenes"] if s["id"] == "cta")
            self.assertIn(needle, f"{cta['headline']} {cta['accent']} {cta['sub']} {cta['narration']}".lower())

        # Multi-move puzzles include the PAUSE & SOLVE comment-bait countdown before step_1
        for iid in ("product-free-coach-drill", "product-academy-5-stages"):
            scenes = shorts_renderer.build_script_from_idea(iid)["scenes"]
            self.assertEqual(scenes[1]["id"], "countdown")
            self.assertEqual(scenes[1]["headline"], "PAUSE & SOLVE")
            self.assertEqual(scenes[1]["accent"], "DROP YOUR MOVE")
            self.assertEqual(scenes[2]["id"], "step_1")

        # Diversity check across a 5-slot slate using fresh Wave 2A pool
        picked = []
        excluded = {i["id"] for i in idea_bank.IDEAS if i["id"] not in set(wave2a_ids)}
        with tempfile.TemporaryDirectory() as td, mock.patch.object(shorts_renderer, "STATE_SHORTS", Path(td)):
            for _ in range(5):
                nxt = shorts_renderer.next_unposted_idea_id(exclude_ids=excluded | set(picked), recent_ids=picked)
                picked.append(nxt)
        self.assertEqual(len(set(picked)), 5)
        buckets = {(ideas_by_id[p]["kind"], ideas_by_id[p]["category"]) for p in picked}
        self.assertGreaterEqual(len(buckets), 3, f"expected >=3 distinct buckets, got {buckets} for {picked}")


class TestRound3PlaywrightAndHealthResilience(unittest.TestCase):
    def test_find_fallback_chromium_picks_newest_revision(self):
        with tempfile.TemporaryDirectory() as td:
            old_bin = Path(td) / "chromium_headless_shell-1200" / "chrome-headless-shell-mac-arm64" / "chrome-headless-shell"
            new_bin = Path(td) / "chromium_headless_shell-1248" / "chrome-headless-shell-mac-arm64" / "chrome-headless-shell"
            for b in (old_bin, new_bin):
                b.parent.mkdir(parents=True, exist_ok=True)
                b.write_text("#!/bin/sh\n")
                b.chmod(0o755)
            with mock.patch.dict(os.environ, {"PLAYWRIGHT_BROWSERS_PATH": td}):
                found = shorts_renderer._find_fallback_chromium()
            self.assertEqual(found, str(new_bin))

    def test_daily_health_parses_bracketed_errors_and_reports_playwright(self):
        import io
        from contextlib import redirect_stdout
        import daily

        with tempfile.TemporaryDirectory() as td:
            state_dir = Path(td) / "state"
            state_dir.mkdir(parents=True)
            log_file = state_dir / "autopilot.log"
            log_file.write_text(
                "2026-12-29 12:38:35,437 [ERROR] Telegram 16:9 video auto-replenish error: BrowserType.launch: Executable doesn't exist\n"
                "2026-12-29 12:39:00,000 [WARNING] Failed to fetch top videos analytics: ConnectionError\n",
                encoding="utf-8",
            )
            buf = io.StringIO()
            with mock.patch.object(daily, "__file__", str(Path(td) / "daily.py")):
                with mock.patch("pipeline.idea_bank.verify_catalog", return_value=[]):
                    with mock.patch("pipeline.queue.all_entries", return_value=[]):
                        with redirect_stdout(buf):
                            daily.cmd_health(None)
            report = json.loads(buf.getvalue())
            self.assertIn("playwright", report)
            self.assertIn("python_ok", report["playwright"])
            self.assertIn("node_ok", report["playwright"])
            self.assertGreaterEqual(len(report["recent_log_errors"]), 2)
            patterns = [e["pattern"] for e in report["recent_log_errors"]]
            self.assertTrue(any("BrowserType.launch" in p for p in patterns))
            self.assertTrue(any("ConnectionError" in p for p in patterns))


if __name__ == "__main__":
    unittest.main()
