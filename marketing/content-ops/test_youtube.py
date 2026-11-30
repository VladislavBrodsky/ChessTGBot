"""Unit tests for YouTube OAuth 2.0 Auth, Video Publisher (Shorts & Long), and Analytics."""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import analytics, youtube_auth, youtube_publisher, youtube_analytics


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
                 patch.object(youtube_publisher.requests, "post", return_value=init_resp), \
                 patch.object(youtube_publisher.requests, "put", return_value=chunk_resp):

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
             patch.object(analytics, "METRICS_FILE", Path(temp_dir) / "metrics.json"):
            report = analytics.audit_performance()

        self.assertIn("youtube_reach", report)
        self.assertTrue(report["youtube_reach"]["available"])
        self.assertEqual(report["youtube_reach"]["channel"]["title"], "Web3Chess Official")


if __name__ == "__main__":
    unittest.main()
