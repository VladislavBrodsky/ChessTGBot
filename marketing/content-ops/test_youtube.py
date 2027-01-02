"""Unit tests for YouTube OAuth 2.0 Auth, Video Publisher (Shorts & Long), and Analytics."""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import analytics, audio_studio, shorts_renderer, youtube_auth, youtube_publisher, youtube_analytics


class TestYouTubeAuth(unittest.TestCase):
    def test_get_authorization_url_constructs_valid_url(self):
        with patch.object(youtube_auth, "get_client_credentials", return_value=("test-client-id", "test-secret")):
            url = youtube_auth.get_authorization_url()
        self.assertIn("https://accounts.google.com/o/oauth2/v2/auth", url)
        self.assertIn("client_id=test-client-id", url)
        self.assertIn("access_type=offline", url)
        self.assertIn("prompt=consent", url)
        self.assertIn("youtube.upload", url)
        self.assertIn("yt-analytics.readonly", url)

    def test_is_configured_checks_client_and_refresh_token(self):
        with patch.object(youtube_auth, "get_client_credentials", return_value=(None, None)), \
             patch.object(youtube_auth, "get_refresh_token", return_value=None):
            self.assertFalse(youtube_auth.is_configured())

        with patch.object(youtube_auth, "get_client_credentials", return_value=("cid", "csec")), \
             patch.object(youtube_auth, "get_refresh_token", return_value="ref-tok"):
            self.assertTrue(youtube_auth.is_configured())

    def test_exchange_code_for_tokens(self):
        mock_resp = Mock(ok=True)
        mock_resp.json.return_value = {
            "access_token": "acc-123",
            "refresh_token": "ref-456",
            "expires_in": 3600,
        }
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir) / "tokens.json"
            with patch.object(youtube_auth, "TOKEN_CACHE_FILE", tmp_path), \
                 patch.object(youtube_auth, "STATE_DIR", Path(tmp_dir)), \
                 patch.object(youtube_auth, "get_client_credentials", return_value=("cid", "csec")), \
                 patch.object(youtube_auth.requests, "post", return_value=mock_resp):
                tokens = youtube_auth.exchange_code_for_tokens("test-code")

            self.assertEqual(tokens["access_token"], "acc-123")
            self.assertEqual(tokens["refresh_token"], "ref-456")
            self.assertTrue(tmp_path.exists())
            saved = json.loads(tmp_path.read_text())
            self.assertEqual(saved["access_token"], "acc-123")


class TestYouTubePublisher(unittest.TestCase):
    def test_prepare_metadata_shorts_appends_tag(self):
        meta = youtube_publisher.prepare_metadata(
            title="Crazy Queen Sacrifice in Blitz",
            description="Watch this incredible puzzle tactic.",
            is_short=True,
        )
        self.assertIn("#Shorts", meta["snippet"]["title"])
        self.assertEqual(meta["status"]["privacyStatus"], "public")
        self.assertFalse(meta["status"]["selfDeclaredMadeForKids"])

    def test_prepare_metadata_preserves_existing_shorts_tag(self):
        meta = youtube_publisher.prepare_metadata(
            title="Crazy Queen Sacrifice #Shorts",
            is_short=True,
        )
        # Should not double add #Shorts
        self.assertEqual(meta["snippet"]["title"], "Crazy Queen Sacrifice #Shorts")

    def test_prepare_metadata_scheduled_sets_privacy_to_private(self):
        meta = youtube_publisher.prepare_metadata(
            title="Full World Championship Game Analysis",
            publish_at="2026-12-01T15:00:00Z",
            is_short=False,
        )
        self.assertEqual(meta["status"]["privacyStatus"], "private")
        self.assertEqual(meta["status"]["publishAt"], "2026-12-01T15:00:00Z")

    def test_publish_video_dry_run_validates_without_upload(self):
        with tempfile.NamedTemporaryFile(suffix=".mp4") as tmp_vid:
            tmp_vid.write(b"fake-video-bytes")
            tmp_vid.flush()

            res = youtube_publisher.publish_video(
                video_path=tmp_vid.name,
                title="Grandmaster Blitz Highlights",
                is_short=True,
                dry_run=True,
            )

        self.assertTrue(res["dry_run"])
        self.assertEqual(res["kind"], "short")
        self.assertEqual(res["status"], "validated")
        self.assertIn("#Shorts", res["metadata"]["snippet"]["title"])

    def test_resumable_upload_and_chunking(self):
        init_resp = Mock(ok=True, status_code=200, headers={"Location": "https://upload.youtube.com/test-session"})
        chunk_resp = Mock(ok=True, status_code=200)
        chunk_resp.json.return_value = {
            "id": "new-vid-12345",
            "snippet": {"title": "Test Video"},
            "status": {"privacyStatus": "public"},
        }

        with tempfile.NamedTemporaryFile(suffix=".mp4") as tmp_vid:
            tmp_vid.write(b"x" * 1024)
            tmp_vid.flush()

            with patch.object(youtube_publisher.youtube_auth, "get_auth_headers", return_value={"Authorization": "Bearer tok"}), \
                 patch.object(youtube_publisher.requests, "request", side_effect=[init_resp, chunk_resp]):

                res = youtube_publisher.publish_video(
                    video_path=tmp_vid.name,
                    title="Epic Checkmate in 3",
                    is_short=False,
                    dry_run=False,
                )

        self.assertEqual(res["video_id"], "new-vid-12345")
        self.assertEqual(res["url"], "https://www.youtube.com/watch?v=new-vid-12345")
        self.assertEqual(res["shorts_url"], "https://www.youtube.com/shorts/new-vid-12345")
        self.assertEqual(res["status"], "published")


class TestYouTubeAnalytics(unittest.TestCase):
    def test_fetch_channel_overview_parses_rows_correctly(self):
        mock_resp = Mock(ok=True)
        mock_resp.json.return_value = {
            "columnHeaders": [
                {"name": "views"},
                {"name": "estimatedMinutesWatched"},
                {"name": "averageViewDuration"},
                {"name": "likes"},
                {"name": "comments"},
                {"name": "shares"},
                {"name": "subscribersGained"},
                {"name": "subscribersLost"},
            ],
            "rows": [
                [15000, 3200.5, 45.2, 450, 60, 35, 120, 10]
            ],
        }

        with patch.object(youtube_analytics.youtube_auth, "is_configured", return_value=True), \
             patch.object(youtube_analytics.youtube_auth, "get_auth_headers", return_value={"Authorization": "Bearer tok"}), \
             patch.object(youtube_analytics.requests, "get", return_value=mock_resp):
            res = youtube_analytics.fetch_channel_overview(days=28)

        self.assertTrue(res["available"])
        self.assertEqual(res["views"], 15000)
        self.assertEqual(res["estimated_minutes_watched"], 3200.5)
        self.assertEqual(res["avg_view_duration_seconds"], 45.2)
        self.assertEqual(res["likes"], 450)
        self.assertEqual(res["subscribers_gained"], 120)
        self.assertEqual(res["subscribers_lost"], 10)
        self.assertEqual(res["net_subscribers"], 110)

    def test_fetch_top_videos_parses_list(self):
        mock_resp = Mock(ok=True)
        mock_resp.json.return_value = {
            "columnHeaders": [
                {"name": "video"},
                {"name": "views"},
                {"name": "estimatedMinutesWatched"},
                {"name": "averageViewDuration"},
                {"name": "likes"},
                {"name": "comments"},
                {"name": "shares"},
            ],
            "rows": [
                ["shortVid123", 8500, 120.0, 28.5, 320, 15, 40],
                ["longVid4567", 6500, 950.0, 310.2, 210, 30, 18],
            ],
        }

        with patch.object(youtube_analytics.youtube_auth, "is_configured", return_value=True), \
             patch.object(youtube_analytics.youtube_auth, "get_auth_headers", return_value={"Authorization": "Bearer tok"}), \
             patch.object(youtube_analytics.requests, "get", return_value=mock_resp):
            videos = youtube_analytics.fetch_top_videos(limit=5)

        self.assertEqual(len(videos), 2)
        self.assertEqual(videos[0]["video_id"], "shortVid123")
        self.assertEqual(videos[0]["shorts_url"], "https://www.youtube.com/shorts/shortVid123")
        self.assertEqual(videos[0]["views"], 8500)
        self.assertEqual(videos[1]["video_id"], "longVid4567")
        self.assertEqual(videos[1]["views"], 6500)

    def test_integration_in_pipeline_analytics(self):
        mock_yt_report = {
            "available": True,
            "channel": {"title": "Web3Chess Official", "subscribers": 5200},
            "period": {"views": 25000, "net_subscribers": 150},
            "top_videos": [],
        }

        with tempfile.TemporaryDirectory() as temp_dir, \
             patch.object(analytics, "fetch_x_metrics", return_value={"account": {}, "recent_tweets": [], "error": "none", "available": False}), \
             patch.object(analytics, "fetch_telegram_metrics", return_value={"members": 1200, "configured": True, "available": True}), \
             patch.object(analytics, "fetch_youtube_metrics", return_value=mock_yt_report), \
             patch.object(analytics.queue, "all_entries", return_value=[]), \
             patch.object(analytics, "STATE_DIR", Path(temp_dir)), \
             patch.object(analytics, "REPORTS_DIR", Path(temp_dir)), \
             patch.object(analytics, "METRICS_FILE", Path(temp_dir) / "metrics.json"):
            report = analytics.audit_performance()

        self.assertIn("youtube_reach", report)
        self.assertTrue(report["youtube_reach"]["available"])
        self.assertEqual(report["youtube_reach"]["channel"]["title"], "Web3Chess Official")

    def test_sanitize_tags_strips_invalid_and_caps_budget(self):
        tags = youtube_publisher.sanitize_tags(["<chess>", "blitz", "Blitz", "x" * 495, "overflow"])
        self.assertEqual(tags[0], "chess")
        self.assertEqual(tags[1], "blitz")
        self.assertNotIn("overflow", tags)

    def test_build_and_post_creator_comment_matches_short_intent(self):
        elo_comment = youtube_publisher.build_creator_comment({
            "title": "Guess the Elo: 1200 or 2300? #Shorts",
            "category": "Psychology",
        })
        self.assertIn("What Elo did you guess", elo_comment)
        self.assertIn("@chess_matbot", elo_comment)

        acad_comment = youtube_publisher.build_creator_comment({
            "title": "Morphy's Opera Mate in 2 #Shorts",
            "category": "Academy",
        })
        self.assertIn("100 tactical levels", acad_comment)
        self.assertIn("@chess_matbot", acad_comment)

        mock_resp = Mock(ok=True, status_code=200)
        mock_resp.json.return_value = {"id": "UgxTestComment123"}
        with patch.object(youtube_publisher.youtube_auth, "get_auth_headers", return_value={"Authorization": "Bearer tok"}), \
             patch.object(youtube_publisher.requests, "request", return_value=mock_resp) as mocked_req:
            out = youtube_publisher.post_video_comment("vid123", acad_comment)
        self.assertTrue(out["ok"])
        self.assertEqual(out["comment_id"], "UgxTestComment123")
        self.assertEqual(mocked_req.call_args.args[0], "POST")

    def test_request_with_retry_retries_transient_503(self):
        err_resp = Mock(ok=False, status_code=503)
        ok_resp = Mock(ok=True, status_code=200)
        with patch.object(youtube_publisher.requests, "request", side_effect=[err_resp, ok_resp]) as req_mock, \
             patch.object(youtube_publisher.time, "sleep"):
            resp = youtube_publisher._request_with_retry("GET", "https://example.com", max_retries=2, backoff=0.01)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(req_mock.call_count, 2)

    def test_thumbnail_rejects_oversized_file(self):
        with tempfile.NamedTemporaryFile(suffix=".png") as tmp_img:
            tmp_img.write(b"0" * (youtube_publisher.MAX_THUMBNAIL_BYTES + 1))
            tmp_img.flush()
            self.assertFalse(youtube_publisher.set_custom_thumbnail("vid123", tmp_img.name))

    def test_fetch_content_type_breakdown(self):
        mock_resp = Mock(ok=True)
        mock_resp.json.return_value = {
            "columnHeaders": [
                {"name": "creatorContentType"},
                {"name": "views"},
                {"name": "estimatedMinutesWatched"},
                {"name": "averageViewDuration"},
                {"name": "likes"},
                {"name": "comments"},
                {"name": "shares"},
            ],
            "rows": [
                ["SHORTS", 12000, 300.0, 18.5, 400, 20, 15],
                ["VIDEO_ON_DEMAND", 3000, 2900.5, 185.0, 120, 40, 20],
            ],
        }
        with patch.object(youtube_analytics.youtube_auth, "is_configured", return_value=True), \
             patch.object(youtube_analytics.youtube_auth, "get_auth_headers", return_value={"Authorization": "Bearer tok"}), \
             patch.object(youtube_analytics.requests, "get", return_value=mock_resp):
            breakdown = youtube_analytics.fetch_content_type_breakdown(days=28)

        self.assertEqual(breakdown["shorts"]["views"], 12000)
        self.assertEqual(breakdown["long_videos"]["views"], 3000)
        self.assertEqual(breakdown["long_videos"]["estimated_minutes_watched"], 2900.5)

    def test_publish_entry_by_id_blocked_if_unapproved(self):
        fake_entry = {"id": "2099-05-10-yt-1", "kind": "youtube", "status": "draft", "date": "2099-05-10"}
        with patch.object(youtube_publisher.queue, "load", return_value=fake_entry):
            res = youtube_publisher.publish_entry_by_id("2099-05-10-yt-1", dry_run=True)
        self.assertFalse(res["ok"])
        self.assertEqual(res["status"], "blocked")

    def test_build_script_from_idea_verifies_legal_moves(self):
        script = shorts_renderer.build_script_from_idea("legals-mate")
        self.assertEqual(script["id"], "legals-mate")
        self.assertGreaterEqual(len(script["scenes"]), 4)
        self.assertEqual(script["scenes"][-1]["kind"], "cta")

    def test_split_subtitle_cues_produces_monotonic_ranges(self):
        cues = audio_studio.split_subtitle_cues("First, Bishop takes d7 check, forcing the Knight.", 0.2, 4.0)
        self.assertGreater(len(cues), 1)
        for idx, c in enumerate(cues):
            self.assertLess(c["start"], c["end"])
            if idx > 0:
                self.assertAlmostEqual(cues[idx - 1]["end"], c["start"], places=2)

    def test_strip_description_links_removes_all_urls(self):
        meta = youtube_publisher.prepare_metadata(
            title="Morphy Sacrifice",
            description="Play at https://web3chess.online or http://t.me/chess_matbot now!",
            is_short=True,
        )
        desc = meta["snippet"]["description"]
        self.assertNotIn("https://", desc)
        self.assertNotIn("http://", desc)
        self.assertNotIn("t.me/", desc)

    def test_build_seo_description_has_no_links_and_has_bio_cta(self):
        desc, tags = shorts_renderer.build_seo_description_and_tags(
            hook_summary="Morphy's 1858 Queen Sacrifice.",
            move_line="16.Qb8+!! Nxb8 17.Rd8#",
            theme="Queen Sacrifice",
        )
        self.assertNotIn("http", desc.lower())
        self.assertIn("link in the channel bio", desc.lower())
        self.assertIn("telegram", desc.lower())
        self.assertIn("chess tactics", tags)

    def test_black_to_move_video_flips_board_and_swatches(self):
        script = shorts_renderer.build_script_from_idea("guess-elo-black-smother-m3")
        scenes = []
        t = 0.0
        for s in script["scenes"]:
            scenes.append({**s, "start": t, "end": t + 2.0, "duration": 2.0})
            t += 2.0
        html_str = shorts_renderer._build_html_stage(script, scenes, [], aspect="9:16")
        self.assertIn("const FLIP = true;", html_str)
        self.assertIn('id="top-player">White</div>', html_str)
        self.assertIn('id="bottom-player">Black</div>', html_str)
        self.assertIn('<div class="swatch white"></div>', html_str)
        self.assertIn('<div class="swatch black"></div>', html_str)
        white_script = shorts_renderer.build_script_from_idea("product-academy-5-stages")
        w_scenes = [{**s, "start": i * 2.0, "end": (i + 1) * 2.0, "duration": 2.0} for i, s in enumerate(white_script["scenes"])]
        w_html = shorts_renderer._build_html_stage(white_script, w_scenes, [], aspect="9:16")
        self.assertIn("const FLIP = false;", w_html)

    def test_pronounce_for_tts_and_display_restore(self):
        spoken = audio_studio.pronounce_for_tts(
            "Kasparov's zugzwang at 1800 Elo on a2 — try 3+2 blitz at @chess_matbot or web3chess.online/academy"
        )
        # Preserve native spelling for multilingual neural voice (no hyphenated robotic hacks)
        self.assertIn("Kasparov's", spoken)
        self.assertIn("zugzwang", spoken)
        self.assertIn("Elo", spoken)
        self.assertIn("a2", spoken)
        self.assertNotIn("H-4", audio_studio.pronounce_for_tts("Play Queen to h4"))
        self.assertNotIn("underscore", spoken)
        self.assertNotIn("slash", spoken)
        self.assertIn("3 plus 2", spoken)
        self.assertIn("Web Three Chess", spoken)
        self.assertEqual(audio_studio.DEFAULT_EDGE_VOICE, "en-US-AndrewMultilingualNeural")
        self.assertEqual(audio_studio.DEFAULT_EDGE_PITCH, "+0Hz")

    def test_refresh_clears_stale_testing_expiry_when_omitted_by_google(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache_file = Path(tmp) / "youtube_tokens.json"
            cache_file.write_text(json.dumps({
                "client_id": "cid",
                "client_secret": "csec",
                "refresh_token": "rtok",
                "refresh_token_expires_in": 2348,
                "refresh_token_expires_at": 1700000000,
            }))
            mock_resp = Mock(ok=True)
            mock_resp.json.return_value = {"access_token": "fresh-tok", "expires_in": 3599, "scope": "https://www.googleapis.com/auth/youtube"}
            with patch.object(youtube_auth, "TOKEN_CACHE_FILE", cache_file), \
                 patch.object(youtube_auth.requests, "post", return_value=mock_resp):
                youtube_auth.refresh_access_token()
                health = youtube_auth.token_health()
            self.assertIsNone(health["refresh_expires_in_s"])
            self.assertFalse(health["refresh_expiring_soon"])
            self.assertIsNone(health["warning"])

    def test_publish_entry_keeps_approved_on_transient_network_error_until_max_attempts(self):
        import requests as _req
        with tempfile.TemporaryDirectory() as tmp:
            vid = Path(tmp) / "short.mp4"
            vid.write_bytes(b"mp4bytes")
            entry = {
                "id": "2099-05-10-yt-1",
                "kind": "youtube",
                "date": "2099-05-10",
                "format": "short",
                "status": "approved",
                "title": "Transient Test",
                "description": "Test desc",
                "video_path": str(vid),
                "scheduled_at": "2099-05-10T18:00:00Z",
            }
            with patch.object(youtube_publisher.queue, "QUEUE", Path(tmp)):
                youtube_publisher.queue.save(entry)
                with patch.object(youtube_publisher.gate, "blockers", return_value=[]), \
                     patch.object(youtube_publisher.youtube_auth, "get_access_token", return_value="tok"), \
                     patch.object(youtube_publisher, "publish_video", side_effect=_req.ConnectionError("write timeout")):
                    for expected_status in ("approved", "approved", "failed"):
                        with self.assertRaises(_req.ConnectionError):
                            youtube_publisher.publish_entry_by_id("2099-05-10-yt-1", dry_run=False, due=False)
                        self.assertEqual(youtube_publisher.queue.load("2099-05-10-yt-1")["status"], expected_status)

    def test_video_stage_castling_promotion_capture_knight_arrow_and_clock(self):
        import re as _re
        def _stamp(scenes):
            t = 0.0
            out = []
            for sc in scenes:
                d = float(sc.get("min_duration", 3.0))
                c = dict(sc); c["start"] = round(t, 2); c["end"] = round(t + d, 2); c["duration"] = round(d, 2)
                out.append(c); t += d
            return out

        def _payload(idea_id):
            script = shorts_renderer.build_script_from_idea(idea_id)
            scenes = _stamp(script["scenes"])
            html = shorts_renderer._build_html_stage(script, scenes, [])
            m = _re.search(r"const SCENES = (\[.*?\]);\n", html)
            self.assertIsNotNone(m)
            return script, scenes, json.loads(m.group(1)), html

        # 1. Castling animates the rook for both O-O-O and O-O
        _, _, p_halo, html_halo = _payload("halosar-trap")
        step1_halo = next(s for s in p_halo if s["move_badge"].startswith("O-O-O"))
        self.assertEqual(step1_halo["anim"]["rook_anim"]["to_sq"], "d1")
        self.assertIn('sc.kind === "hook" || sc.kind === "move"', html_halo)

        _, _, p_ugc, _ = _payload("ugc-300-trap-stream")
        step1_ugc = next(s for s in p_ugc if s["move_badge"].startswith("O-O"))
        self.assertEqual(step1_ugc["anim"]["rook_anim"]["to_sq"], "f1")

        # 2. Promotion morphs from pawn key
        _, _, p_promo, _ = _payload("endgame-knight-underpromo")
        promo_sc = next(s for s in p_promo if s.get("anim") and s["anim"].get("promote_from_key"))
        self.assertEqual(promo_sc["anim"]["promote_from_key"], "wP")

        # 3. Captures persist victim piece for fade-out during slide
        _, _, p_cap, _ = _payload("anastasia-mate")
        cap_sc = next(s for s in p_cap if s.get("captured_piece"))
        self.assertEqual(cap_sc["captured_piece"]["sq"], "h7")

        # 4. Knight arrow uses L-shaped SVG path (2 line segments)
        knight_arrow = shorts_renderer._build_arrow_payload("g1", "f3", 776, flip=False)
        self.assertTrue(knight_arrow["is_knight"])
        self.assertEqual(knight_arrow["d"].count(" L "), 2)

        # 5. Morphy Opera splits Bxd7+ and Nxd7 so arrow always matches move_anim
        morphy = shorts_renderer.build_morphy_opera_script()
        for sc in morphy["scenes"]:
            if sc.get("move_anim") and sc.get("arrow"):
                self.assertEqual(sc["arrow"], sc["move_anim"], f"mismatch in {sc['id']}")

        # 6. CTA clock never jumps upwards after final move
        for iid in ("story-tal-smyslov-1959", "guess-elo-greek-gift"):
            script = shorts_renderer.build_script_from_idea(iid)
            def _sec(clk):
                mm, ss = clk.split(":")
                return int(mm) * 60 + int(ss)
            self.assertLessEqual(_sec(script["scenes"][-1]["clock"]), _sec(script["scenes"][-2]["clock"]))

        # 7. Mate-in-N eval label credits the mating side using remaining_plies parity
        import chess as _chess
        from pipeline import chesscheck as _cc
        anastasia_after_rxh7 = _chess.Board("4r2k/4N1pR/5p2/8/8/8/5Q2/7K b - - 0 1")
        pct, lbl = _cc.evaluate_position_label(anastasia_after_rxh7, remaining_plies=2)
        self.assertEqual(lbl, "M1")
        self.assertGreater(pct, 80)

        # 8. Red check square highlight waits until moving piece lands
        self.assertIn("if (!sc.anim || slideP >= 0.72)", html_halo)


if __name__ == "__main__":
    unittest.main()
