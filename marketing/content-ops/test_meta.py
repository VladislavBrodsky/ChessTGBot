"""Unit tests for Meta Graph API Auth, Publisher (FB & IG), Analytics, and Community Handling."""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import analytics, meta_analytics, meta_auth, meta_community, meta_publisher


class TestMetaAuth(unittest.TestCase):
    def test_get_authorization_url_constructs_valid_url_with_and_without_messaging(self):
        with patch.object(meta_auth, "get_app_credentials", return_value=("app-123", "sec-456")):
            url_default = meta_auth.get_authorization_url()
            url_msg = meta_auth.get_authorization_url(include_messaging=True, state="csrf-1")

        self.assertIn("https://www.facebook.com/v25.0/dialog/oauth", url_default)
        self.assertIn("client_id=app-123", url_default)
        self.assertIn("pages_manage_posts", url_default)
        self.assertIn("instagram_content_publish", url_default)
        self.assertNotIn("pages_messaging", url_default)

        self.assertIn("pages_messaging", url_msg)
        self.assertIn("instagram_manage_messages", url_msg)
        self.assertIn("state=csrf-1", url_msg)

    def test_compute_appsecret_proof_matches_hmac_sha256(self):
        expected = hmac.new(b"my-secret", b"my-token", hashlib.sha256).hexdigest()
        proof = meta_auth.compute_appsecret_proof("my-token", app_secret="my-secret")
        self.assertEqual(proof, expected)

    def test_is_configured_checks_local_credentials_only(self):
        with patch.object(
            meta_auth,
            "get_page_credentials",
            return_value={"page_id": None, "page_access_token": None, "ig_user_id": None},
        ):
            self.assertFalse(meta_auth.is_configured())
            self.assertFalse(meta_auth.is_configured(require_ig=True))

        with patch.object(
            meta_auth,
            "get_page_credentials",
            return_value={"page_id": "111", "page_access_token": "tok", "ig_user_id": None},
        ):
            self.assertTrue(meta_auth.is_configured())
            self.assertFalse(meta_auth.is_configured(require_ig=True))

        with patch.object(
            meta_auth,
            "get_page_credentials",
            return_value={"page_id": "111", "page_access_token": "tok", "ig_user_id": "222"},
        ):
            self.assertTrue(meta_auth.is_configured(require_ig=True))

    def test_complete_oauth_flow_exchanges_and_discovers_page_and_ig(self):
        short_resp = Mock(ok=True)
        short_resp.json.return_value = {"access_token": "short-user-tok"}

        long_resp = Mock(ok=True)
        long_resp.json.return_value = {"access_token": "long-user-tok", "expires_in": 5184000}

        accounts_resp = Mock(ok=True)
        accounts_resp.json.return_value = {
            "data": [
                {"id": "page-no-ig", "name": "Other Page", "access_token": "tok-other"},
                {
                    "id": "page-w3c",
                    "name": "Web3Chess",
                    "username": "web3chess",
                    "access_token": "page-tok-forever",
                    "tasks": ["MANAGE", "CREATE_CONTENT", "MODERATE"],
                    "instagram_business_account": {
                        "id": "ig-w3c-999",
                        "username": "web3chess_official",
                        "name": "Web3Chess",
                        "followers_count": 420,
                    },
                },
            ]
        }

        with tempfile.TemporaryDirectory() as tmp_dir:
            cache_file = Path(tmp_dir) / "meta_tokens.json"
            with patch.object(meta_auth, "STATE_DIR", Path(tmp_dir)), \
                 patch.object(meta_auth, "TOKEN_CACHE_FILE", cache_file), \
                 patch.object(meta_auth, "get_app_credentials", return_value=("app-1", "sec-1")), \
                 patch.dict(os.environ, {"META_PAGE_ID": ""}, clear=False), \
                 patch.object(meta_auth.requests, "get", side_effect=[short_resp, long_resp, accounts_resp]):
                bundle = meta_auth.complete_oauth_flow("auth-code-xyz")

            self.assertEqual(bundle["page_id"], "page-w3c")
            self.assertEqual(bundle["page_access_token"], "page-tok-forever")
            self.assertEqual(bundle["ig_user_id"], "ig-w3c-999")
            self.assertEqual(bundle["ig_username"], "web3chess_official")
            self.assertTrue(cache_file.exists())
            saved = json.loads(cache_file.read_text())
            self.assertEqual(saved["page_id"], "page-w3c")

    def test_bootstrap_from_user_token_upgrades_and_discovers(self):
        long_resp = Mock(ok=True)
        long_resp.json.return_value = {"access_token": "long-tok", "expires_in": 5184000}
        accounts_resp = Mock(ok=True)
        accounts_resp.json.return_value = {
            "data": [
                {
                    "id": "page-1",
                    "name": "Web3Chess",
                    "access_token": "page-tok-1",
                    "instagram_business_account": {"id": "ig-1", "username": "web3chess"},
                }
            ]
        }
        with tempfile.TemporaryDirectory() as tmp_dir:
            cache_file = Path(tmp_dir) / "meta_tokens.json"
            with patch.object(meta_auth, "STATE_DIR", Path(tmp_dir)), \
                 patch.object(meta_auth, "TOKEN_CACHE_FILE", cache_file), \
                 patch.object(meta_auth, "get_app_credentials", return_value=("app-1", "sec-1")), \
                 patch.dict(os.environ, {"META_PAGE_ID": ""}, clear=False), \
                 patch.object(meta_auth.requests, "get", side_effect=[long_resp, accounts_resp]):
                bundle = meta_auth.bootstrap_from_user_token("explorer-short-tok")
        self.assertEqual(bundle["page_id"], "page-1")
        self.assertEqual(bundle["ig_user_id"], "ig-1")

    def test_bootstrap_from_user_token_falls_back_for_system_user_token(self):
        fail_exchange = Mock(ok=False, status_code=400)
        fail_exchange.json.return_value = {"error": {"code": 1, "message": "Cannot exchange system user token"}}
        accounts_resp = Mock(ok=True)
        accounts_resp.json.return_value = {
            "data": [
                {
                    "id": "page-sys",
                    "name": "Web3Chess",
                    "access_token": "page-tok-sys",
                    "instagram_business_account": {"id": "ig-sys", "username": "web3chess"},
                }
            ]
        }
        with tempfile.TemporaryDirectory() as tmp_dir:
            cache_file = Path(tmp_dir) / "meta_tokens.json"
            with patch.object(meta_auth, "STATE_DIR", Path(tmp_dir)), \
                 patch.object(meta_auth, "TOKEN_CACHE_FILE", cache_file), \
                 patch.object(meta_auth, "get_app_credentials", return_value=("app-1", "sec-1")), \
                 patch.dict(os.environ, {"META_PAGE_ID": ""}, clear=False), \
                 patch.object(meta_auth.requests, "get", side_effect=[fail_exchange, accounts_resp]):
                bundle = meta_auth.bootstrap_from_user_token("system-user-never-expiring-tok")
        self.assertEqual(bundle["page_id"], "page-sys")
        self.assertEqual(bundle["ig_user_id"], "ig-sys")
        self.assertNotIn("user_token_expires_at", bundle)


class TestMetaPublisher(unittest.TestCase):
    def _mock_creds(self):
        return {
            "page_id": "page-123",
            "page_access_token": "page-tok",
            "ig_user_id": "ig-456",
        }

    def test_publish_facebook_text_and_scheduled_validation(self):
        with self.assertRaises(ValueError):
            meta_publisher.publish_facebook_text(
                message="Too soon",
                publish_at=int(time.time()) + 60,
                dry_run=True,
            )

        future_ts = int(time.time()) + 3600
        dry = meta_publisher.publish_facebook_text(
            message="Play live blitz on TON",
            link="https://web3chess.online",
            publish_at=future_ts,
            dry_run=True,
        )
        self.assertTrue(dry["dry_run"])
        self.assertEqual(dry["payload"]["published"], "false")
        self.assertEqual(dry["payload"]["scheduled_publish_time"], future_ts)

        post_resp = Mock(ok=True)
        post_resp.json.return_value = {"id": "page-123_987"}
        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.requests, "post", return_value=post_resp):
            res = meta_publisher.publish_facebook_text(message="Hello chess!", link="https://web3chess.online")
        self.assertEqual(res["post_id"], "page-123_987")
        self.assertEqual(res["status"], "published")

    def test_publish_facebook_photo_url_and_local_file(self):
        resp_url = Mock(ok=True)
        resp_url.json.return_value = {"id": "photo-1", "post_id": "page-123_111"}
        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.requests, "post", return_value=resp_url) as mock_post:
            res_url = meta_publisher.publish_facebook_photo(
                image="https://web3chess.online/og.png",
                caption="Daily tactic",
            )
        self.assertEqual(res_url["post_id"], "page-123_111")
        self.assertEqual(mock_post.call_args.kwargs["data"]["url"], "https://web3chess.online/og.png")

        with tempfile.NamedTemporaryFile(suffix=".png") as tmp_img:
            tmp_img.write(b"\x89PNG\r\n\x1a\n")
            tmp_img.flush()
            resp_local = Mock(ok=True)
            resp_local.json.return_value = {"id": "photo-2", "post_id": "page-123_222"}
            with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
                 patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
                 patch.object(meta_publisher.requests, "post", return_value=resp_local) as mock_post:
                res_local = meta_publisher.publish_facebook_photo(image=tmp_img.name, caption="Local board")
        self.assertEqual(res_local["post_id"], "page-123_222")
        self.assertIn("source", mock_post.call_args.kwargs["files"])

    def test_publish_facebook_carousel(self):
        up1 = Mock(ok=True)
        up1.json.return_value = {"id": "m1"}
        up2 = Mock(ok=True)
        up2.json.return_value = {"id": "m2"}
        feed = Mock(ok=True)
        feed.json.return_value = {"id": "page-123_carousel"}

        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.requests, "post", side_effect=[up1, up2, feed]) as mock_post:
            res = meta_publisher.publish_facebook_carousel(
                images=["https://web3chess.online/1.png", "https://web3chess.online/2.png"],
                message="Carousel moves",
            )
        self.assertEqual(res["media_ids"], ["m1", "m2"])
        self.assertEqual(res["post_id"], "page-123_carousel")
        final_data = mock_post.call_args_list[-1].kwargs["data"]
        self.assertEqual(json.loads(final_data["attached_media[0]"])["media_fbid"], "m1")

    def test_publish_instagram_image_and_container_polling(self):
        container_resp = Mock(ok=True)
        container_resp.json.return_value = {"id": "ig-cont-1"}
        status_in_progress = Mock(ok=True)
        status_in_progress.json.return_value = {"status_code": "IN_PROGRESS"}
        status_finished = Mock(ok=True)
        status_finished.json.return_value = {"status_code": "FINISHED"}
        publish_resp = Mock(ok=True)
        publish_resp.json.return_value = {"id": "ig-media-777"}

        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.time, "sleep"), \
             patch.object(meta_publisher.requests, "post", side_effect=[container_resp, publish_resp]), \
             patch.object(meta_publisher.requests, "get", side_effect=[status_in_progress, status_finished]):
            res = meta_publisher.publish_instagram_image(
                image_url="https://web3chess.online/puzzle.png",
                caption="White to move and win!",
            )
        self.assertEqual(res["media_id"], "ig-media-777")
        self.assertEqual(res["status"], "published")

    def test_wait_for_ig_container_raises_on_error_or_expired(self):
        err_resp = Mock(ok=True)
        err_resp.json.return_value = {"status_code": "ERROR", "status": "Invalid media format"}
        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.requests, "get", return_value=err_resp):
            with self.assertRaises(RuntimeError):
                meta_publisher.wait_for_ig_container("ig-cont-bad", poll_interval=0.01, timeout=1.0)

        exp_resp = Mock(ok=True)
        exp_resp.json.return_value = {"status_code": "EXPIRED"}
        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.requests, "get", return_value=exp_resp):
            with self.assertRaises(RuntimeError):
                meta_publisher.wait_for_ig_container("ig-cont-exp", poll_interval=0.01, timeout=1.0)

    def test_publish_instagram_carousel_and_reel_local_resumable(self):
        c1 = Mock(ok=True)
        c1.json.return_value = {"id": "child-1"}
        c2 = Mock(ok=True)
        c2.json.return_value = {"id": "child-2"}
        parent = Mock(ok=True)
        parent.json.return_value = {"id": "parent-1"}
        pub = Mock(ok=True)
        pub.json.return_value = {"id": "ig-car-99"}
        ok_status = Mock(ok=True)
        ok_status.json.return_value = {"status_code": "FINISHED"}

        with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_publisher.requests, "post", side_effect=[c1, c2, parent, pub]), \
             patch.object(meta_publisher.requests, "get", return_value=ok_status):
            res_car = meta_publisher.publish_instagram_carousel(
                ["https://web3chess.online/a.png", "https://web3chess.online/b.png"],
                caption="2-move combo",
            )
        self.assertEqual(res_car["media_id"], "ig-car-99")
        self.assertEqual(res_car["child_container_ids"], ["child-1", "child-2"])

        with tempfile.NamedTemporaryFile(suffix=".mp4") as tmp_vid:
            tmp_vid.write(b"fake-mp4-data")
            tmp_vid.flush()
            init_resp = Mock(ok=True)
            init_resp.json.return_value = {
                "id": "reel-cont-1",
                "uri": "https://rupload.facebook.com/ig-api-upload/v25.0/reel-cont-1",
            }
            rupload_resp = Mock(ok=True)
            rupload_resp.json.return_value = {"success": True}
            pub_reel_resp = Mock(ok=True)
            pub_reel_resp.json.return_value = {"id": "ig-reel-888"}

            with patch.object(meta_auth, "get_page_credentials", return_value=self._mock_creds()), \
                 patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
                 patch.object(meta_publisher.requests, "post", side_effect=[init_resp, rupload_resp, pub_reel_resp]) as mock_post, \
                 patch.object(meta_publisher.requests, "get", return_value=ok_status):
                res_reel = meta_publisher.publish_instagram_reel(video=tmp_vid.name, caption="Blitz mate!")
        self.assertEqual(res_reel["media_id"], "ig-reel-888")
        self.assertIn("rupload.facebook.com", mock_post.call_args_list[1].args[0])

    def test_publish_crosspost_both_dry_run(self):
        res = meta_publisher.publish_crosspost(
            platform="both",
            text="Check out Web3Chess!",
            image="https://web3chess.online/og.png",
            dry_run=True,
        )
        self.assertTrue(res["results"]["facebook"]["dry_run"])
        self.assertTrue(res["results"]["instagram"]["dry_run"])

        text_only = meta_publisher.publish_crosspost(platform="both", text="Text only", dry_run=True)
        self.assertTrue(text_only["results"]["facebook"]["dry_run"])
        self.assertTrue(text_only["results"]["instagram"]["skipped"])


class TestMetaAnalytics(unittest.TestCase):
    def test_unconfigured_short_circuits_without_http_calls(self):
        with patch.object(meta_auth, "is_configured", return_value=False), \
             patch.object(meta_analytics.requests, "get") as mock_get:
            res = meta_analytics.get_full_meta_analytics()
        self.assertFalse(res["available"])
        self.assertEqual(res["error"], "not_configured")
        mock_get.assert_not_called()

    def test_fetch_facebook_and_instagram_analytics_uses_v25_metrics(self):
        creds = {"page_id": "page-1", "page_access_token": "tok-1", "ig_user_id": "ig-1"}

        fb_prof = Mock(ok=True)
        fb_prof.json.return_value = {"id": "page-1", "name": "Web3Chess", "followers_count": 350}
        fb_ins = Mock(ok=True)
        fb_ins.json.return_value = {
            "data": [
                {"name": "page_media_view", "values": [{"value": 1200}, {"value": 800}]},
                {"name": "page_post_engagements", "values": [{"value": 95}]},
                {"name": "page_views_total", "values": [{"value": 140}]},
                {"name": "page_follows", "values": [{"value": 18}]},
            ]
        }
        fb_posts = Mock(ok=True)
        fb_posts.json.return_value = {
            "data": [
                {
                    "id": "page-1_post-1",
                    "message": "Mate in 2!",
                    "created_time": "2026-11-29T12:00:00+0000",
                    "permalink_url": "https://facebook.com/page-1/posts/1",
                    "shares": {"count": 4},
                    "reactions": {"summary": {"total_count": 25}},
                    "comments": {"summary": {"total_count": 6}},
                }
            ]
        }
        fb_post_ins = Mock(ok=True)
        fb_post_ins.json.return_value = {"data": [{"name": "post_media_view", "values": [{"value": 640}]}]}

        ig_prof = Mock(ok=True)
        ig_prof.json.return_value = {"id": "ig-1", "username": "web3chess", "followers_count": 510, "media_count": 22}
        ig_ins = Mock(ok=True)
        ig_ins.json.return_value = {
            "data": [
                {"name": "views", "total_value": {"value": 4500}},
                {"name": "reach", "total_value": {"value": 3100}},
                {"name": "accounts_engaged", "total_value": {"value": 240}},
                {"name": "total_interactions", "total_value": {"value": 380}},
            ]
        }
        ig_media = Mock(ok=True)
        ig_media.json.return_value = {
            "data": [
                {
                    "id": "ig-m-1",
                    "media_type": "REELS",
                    "media_product_type": "REELS",
                    "permalink": "https://instagram.com/reel/abc",
                    "timestamp": "2026-11-29T15:00:00+0000",
                    "caption": "Fastest trap",
                    "like_count": 120,
                    "comments_count": 14,
                }
            ]
        }
        ig_m_ins = Mock(ok=True)
        ig_m_ins.json.return_value = {
            "data": [
                {"name": "views", "values": [{"value": 2200}]},
                {"name": "reach", "values": [{"value": 1800}]},
                {"name": "saved", "values": [{"value": 35}]},
                {"name": "shares", "values": [{"value": 19}]},
                {"name": "total_interactions", "values": [{"value": 188}]},
            ]
        }

        with patch.object(meta_auth, "is_configured", return_value=True), \
             patch.object(meta_auth, "get_page_credentials", return_value=creds), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(
                 meta_analytics.requests,
                 "get",
                 side_effect=[fb_prof, fb_ins, fb_posts, fb_post_ins, ig_prof, ig_ins, ig_media, ig_m_ins],
             ) as mock_get:
            full = meta_analytics.get_full_meta_analytics(days=28)

        self.assertTrue(full["available"])
        self.assertEqual(full["facebook"]["period"]["media_views"], 2000)
        self.assertEqual(full["facebook"]["period"]["page_follows"], 18)
        self.assertEqual(full["facebook"]["recent_posts"][0]["media_views"], 640)
        self.assertEqual(full["instagram"]["period"]["views"], 4500)
        self.assertEqual(full["instagram"]["recent_media"][0]["saved"], 35)

        requested_metrics = [
            call.kwargs["params"].get("metric", "")
            for call in mock_get.call_args_list
            if "params" in call.kwargs
        ]
        joined = " ".join(requested_metrics)
        self.assertNotIn("page_impressions", joined)
        self.assertNotIn("page_fans", joined)
        self.assertNotIn("impressions", joined)
        self.assertNotIn("plays", joined)

    def test_integration_in_pipeline_analytics(self):
        mock_meta = {
            "available": True,
            "facebook": {"available": True, "page": {"followers": 350}},
            "instagram": {"available": True, "account": {"followers": 510}},
        }
        with tempfile.TemporaryDirectory() as temp_dir, \
             patch.object(analytics, "fetch_x_metrics", return_value={"account": {}, "recent_tweets": [], "available": False}), \
             patch.object(analytics, "fetch_telegram_metrics", return_value={"members": 1200, "available": True}), \
             patch.object(analytics, "fetch_youtube_metrics", return_value={"available": False, "error": "not_configured"}), \
             patch.object(analytics, "fetch_meta_metrics", return_value=mock_meta), \
             patch.object(analytics.queue, "all_entries", return_value=[]), \
             patch.object(analytics, "STATE_DIR", Path(temp_dir)), \
             patch.object(analytics, "METRICS_FILE", Path(temp_dir) / "metrics.json"):
            report = analytics.audit_performance()

        self.assertIn("meta_reach", report)
        self.assertTrue(report["meta_reach"]["available"])
        self.assertEqual(report["meta_reach"]["instagram"]["account"]["followers"], 510)


class TestMetaCommunity(unittest.TestCase):
    def test_classify_comment_categories(self):
        self.assertEqual(meta_community.classify_comment("Free USDT airdrop DM me!")["category"], "spam")
        self.assertTrue(meta_community.classify_comment("Free USDT airdrop DM me!")["is_spam"])
        self.assertEqual(meta_community.classify_comment("How do I join a TON match?")["category"], "question")
        self.assertEqual(meta_community.classify_comment("Great queen sacrifice in the Sicilian!")["category"], "chess_discussion")
        self.assertEqual(meta_community.classify_comment("Awesome play!")["category"], "positive")

    def test_fetch_unanswered_inbox_filters_brand_and_replied_comments(self):
        creds = {
            "page_id": "page-1",
            "page_access_token": "tok-1",
            "ig_user_id": "ig-1",
            "ig_username": "web3chess",
        }
        fb_posts = Mock(ok=True)
        fb_posts.json.return_value = {"data": [{"id": "fbp-1", "permalink_url": "https://fb.com/1"}]}
        fb_comments = Mock(ok=True)
        fb_comments.json.return_value = {
            "data": [
                {"id": "fc-self", "message": "Self reply", "from": {"id": "page-1", "name": "Web3Chess"}},
                {
                    "id": "fc-answered",
                    "message": "Already replied",
                    "from": {"id": "u1", "name": "Alice"},
                    "comments": {"data": [{"id": "r1", "from": {"id": "page-1"}}]},
                },
                {
                    "id": "fc-open",
                    "message": "What time control is this?",
                    "from": {"id": "u2", "name": "Bob"},
                    "created_time": "2026-11-30T10:00:00Z",
                },
            ]
        }

        ig_media = Mock(ok=True)
        ig_media.json.return_value = {"data": [{"id": "igm-1", "permalink": "https://ig.com/p/1"}]}
        ig_comments = Mock(ok=True)
        ig_comments.json.return_value = {
            "data": [
                {"id": "ic-self", "text": "Own comment", "username": "web3chess"},
                {
                    "id": "ic-open",
                    "text": "Free crypto airdrop claim now!",
                    "username": "spammer",
                    "timestamp": "2026-11-30T11:00:00Z",
                },
            ]
        }

        with tempfile.TemporaryDirectory() as tmp_dir:
            state_file = Path(tmp_dir) / "meta_community_state.json"
            with patch.object(meta_community, "STATE_DIR", Path(tmp_dir)), \
                 patch.object(meta_community, "COMMUNITY_STATE_FILE", state_file), \
                 patch.object(meta_auth, "get_page_credentials", return_value=creds), \
                 patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
                 patch.object(meta_community.requests, "get", side_effect=[fb_posts, fb_comments, ig_media, ig_comments]):
                inbox = meta_community.fetch_unanswered_inbox(platform="both")

        self.assertEqual(inbox["total_comments"], 2)
        ids = {c["comment_id"] for c in inbox["comments"]}
        self.assertEqual(ids, {"fc-open", "ic-open"})

    def test_reply_hide_delete_and_auto_moderate_spam(self):
        creds = {"page_id": "page-1", "page_access_token": "tok-1", "ig_user_id": "ig-1", "ig_username": "web3chess"}
        ok_reply = Mock(ok=True)
        ok_reply.json.return_value = {"id": "reply-99"}
        ok_bool = Mock(ok=True)
        ok_bool.json.return_value = {"success": True}

        with tempfile.TemporaryDirectory() as tmp_dir:
            state_file = Path(tmp_dir) / "meta_community_state.json"
            with patch.object(meta_community, "STATE_DIR", Path(tmp_dir)), \
                 patch.object(meta_community, "COMMUNITY_STATE_FILE", state_file), \
                 patch.object(meta_auth, "get_page_credentials", return_value=creds), \
                 patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
                 patch.object(meta_community.requests, "post", side_effect=[ok_reply, ok_bool, ok_bool]), \
                 patch.object(meta_community.requests, "delete", return_value=ok_bool):
                r_ig = meta_community.reply_instagram_comment("ic-1", "Play 3+0 blitz in Telegram!")
                h_fb = meta_community.hide_facebook_comment("fc-1", hidden=True)
                h_ig = meta_community.hide_instagram_comment("ic-2", hidden=False)
                d_fb = meta_community.delete_facebook_comment("fc-2")

            self.assertEqual(r_ig["reply_id"], "reply-99")
            self.assertTrue(h_fb["success"])
            self.assertEqual(h_ig["action"], "unhide")
            self.assertTrue(d_fb["success"])
            saved = json.loads(state_file.read_text())
            self.assertIn("ic-1", saved["replied_ids"])
            self.assertIn("fc-1", saved["hidden_ids"])
            self.assertIn("fc-2", saved["deleted_ids"])

            mock_inbox = {
                "platform": "both",
                "total_comments": 2,
                "comments": [
                    {"platform": "facebook", "comment_id": "fc-spam", "text": "Free USDT airdrop!", "is_hidden": False, "classification": {"is_spam": True}},
                    {"platform": "instagram", "comment_id": "ic-ok", "text": "Nice tactic", "is_hidden": False, "classification": {"is_spam": False}},
                ],
            }
            with patch.object(meta_community, "fetch_unanswered_inbox", return_value=mock_inbox), \
                 patch.object(meta_community.requests, "post") as mock_post:
                dry_mod = meta_community.auto_moderate_spam(platform="both", dry_run=True)
                self.assertEqual(dry_mod["spam_detected"], 1)
                self.assertTrue(dry_mod["actions"][0]["dry_run"])
                mock_post.assert_not_called()

                ok_hide = Mock(ok=True)
                ok_hide.json.return_value = {"success": True}
                mock_post.return_value = ok_hide
                with patch.object(meta_auth, "get_page_credentials", return_value=creds), \
                     patch.object(meta_auth, "get_app_credentials", return_value=(None, None)):
                    live_mod = meta_community.auto_moderate_spam(platform="both", dry_run=False)
                self.assertEqual(live_mod["spam_detected"], 1)
                mock_post.assert_called_once()

    def test_fetch_conversations_handles_missing_permission(self):
        creds = {"page_id": "page-1", "page_access_token": "tok-1", "ig_user_id": "ig-1"}
        perm_err = Mock(ok=False, status_code=403)
        perm_err.json.return_value = {"error": {"code": 200, "message": "Requires pages_messaging permission"}}

        with patch.object(meta_auth, "get_page_credentials", return_value=creds), \
             patch.object(meta_auth, "get_app_credentials", return_value=(None, None)), \
             patch.object(meta_community.requests, "get", return_value=perm_err):
            res = meta_community.fetch_conversations(platform="messenger")

        self.assertFalse(res["available"])
        self.assertEqual(res["error"], "missing_messaging_permission")

    def test_build_meta_reel_caption_injects_clickable_facebook_links(self):
        acad_entry = {
            "title": "Morphy's Opera Mate in 2 #Shorts",
            "category": "Academy",
            "description": "Sacrifice the queen on b8!\n\nPractice 100 levels inside @chess_matbot — link in the channel bio\n\n#Shorts",
        }
        fb_acad = meta_publisher.build_meta_reel_caption(acad_entry, platform="facebook")
        self.assertIn("https://web3chess.online/academy?utm_source=facebook", fb_acad)
        self.assertNotIn("#Shorts", fb_acad)
        self.assertIn("#Reels", fb_acad)

        play_entry = {
            "title": "Guess the Elo: 1200 or 2300? #Shorts",
            "category": "Psychology",
            "description": "Drop your Elo guess!\n\nChallenge real players inside @chess_matbot — link in the channel bio\n\n#Shorts",
        }
        fb_play = meta_publisher.build_meta_reel_caption(play_entry, platform="facebook")
        self.assertIn("https://web3chess.online/fb", fb_play)
        ig_play = meta_publisher.build_meta_reel_caption(play_entry, platform="instagram")
        self.assertIn("web3chess.online/ig", ig_play)


if __name__ == "__main__":
    unittest.main()
