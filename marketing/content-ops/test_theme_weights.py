"""Tests for analytics-driven idea ranking (pipeline/theme_weights.py)."""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from pipeline import idea_bank, shorts_renderer, theme_weights


def _obs(idea_id, views, dur):
    idea = next(i for i in idea_bank.IDEAS if i["id"] == idea_id)
    return {
        "idea_id": idea_id,
        "video_id": f"v-{idea_id}",
        "views": views,
        "avg_view_duration_seconds": dur,
        "features": theme_weights.idea_features(idea),
    }


class TestThemeWeights(unittest.TestCase):

    def test_features_bucket_claims(self):
        trap = next(i for i in idea_bank.IDEAS if i["id"] == "englund-gambit-mate")
        mate1 = next(i for i in idea_bank.IDEAS if i["id"] == "back-rank-ra8")
        self.assertIn("claim:line", theme_weights.idea_features(trap))
        self.assertIn("claim:mate_in_1", theme_weights.idea_features(mate1))
        self.assertIn("kind:trap", theme_weights.idea_features(trap))

    def test_empty_model_preserves_candidate_order(self):
        ids = ["scholars-mate", "legals-mate", "anastasia-mate", "fools-mate"]
        self.assertEqual(theme_weights.rank_candidates(ids, None), ids)

    def test_below_min_observations_does_not_exploit(self):
        obs = [_obs("legals-mate", 1000, 25.0), _obs("fools-mate", 5, 2.0)]
        model = theme_weights.build_model(obs)
        self.assertLess(model["n"], theme_weights.MIN_OBSERVATIONS)
        unseen = next(i for i in idea_bank.IDEAS if i["id"] == "ladder-mate")
        seen = next(i for i in idea_bank.IDEAS if i["id"] == "legals-mate")
        # Pure exploration: the idea whose features were never seen scores at least as high as the hit.
        self.assertGreaterEqual(theme_weights.score_idea(unseen, model), theme_weights.score_idea(seen, model) - 1e-9)

    def test_winning_theme_ranks_above_losing_theme_with_enough_data(self):
        winners = ["englund-gambit-mate", "lasker-trap-albin", "halosar-trap", "fishing-pole-trap"]
        losers = ["back-rank-ra8", "ladder-mate", "arabian-mate", "fools-mate"]
        obs = [_obs(i, 900, 26.0) for i in winners] + [_obs(i, 40, 4.0) for i in losers]
        model = theme_weights.build_model(obs)
        self.assertGreaterEqual(model["n"], theme_weights.MIN_OBSERVATIONS)
        ranked = theme_weights.rank_candidates(["ladder-mate", "elephant-trap-qgd"], model)
        self.assertEqual(ranked[0], "elephant-trap-qgd")  # a trap beats a mate-in-1 given learned lift

    def test_views_zero_rows_are_ignored(self):
        entries = [{"idea_id": "legals-mate", "published": {"video_id": "abc"}}]
        videos = [{"video_id": "abc", "views": 0, "avg_view_duration_seconds": 0}]
        self.assertEqual(theme_weights.collect_observations(entries, videos), [])

    def test_collect_joins_entry_to_analytics(self):
        entries = [
            {"idea_id": "legals-mate", "published": {"video_id": "abc"}},
            {"idea_id": "unknown-idea", "published": {"video_id": "zzz"}},
            {"idea_id": "fools-mate"},  # not published
        ]
        videos = [
            {"video_id": "abc", "views": 12, "avg_view_duration_seconds": 14.0},
            {"video_id": "zzz", "views": 99, "avg_view_duration_seconds": 30.0},
        ]
        obs = theme_weights.collect_observations(entries, videos)
        self.assertEqual([o["idea_id"] for o in obs], ["legals-mate"])
        self.assertEqual(obs[0]["views"], 12)

    def test_diversity_penalty_demotes_repeated_theme(self):
        trap_a = "englund-gambit-mate"
        trap_b = "lasker-trap-albin"       # same theme: opening trap
        other = "back-rank-ra8"            # different theme
        ranked = theme_weights.rank_candidates([trap_b, other], None, recent_ids=[trap_a, "halosar-trap"])
        self.assertEqual(ranked[0], other)

    def test_cache_ttl_and_failure_fallback(self):
        with tempfile.TemporaryDirectory() as d:
            cache = Path(d) / "tw.json"
            calls = []

            def fetcher():
                calls.append(1)
                return [{"video_id": "a", "views": 3, "avg_view_duration_seconds": 9.0}]

            first = theme_weights.load_videos(fetcher=fetcher, cache_file=cache, now=1000.0)
            second = theme_weights.load_videos(fetcher=fetcher, cache_file=cache, now=1000.0 + 60)
            self.assertEqual(first, second)
            self.assertEqual(len(calls), 1)  # second call served from cache

            stale = theme_weights.load_videos(fetcher=fetcher, cache_file=cache, now=1000.0 + 7 * 3600)
            self.assertEqual(len(calls), 2)  # TTL expired -> refetched
            self.assertEqual(stale[0]["video_id"], "a")

            def boom():
                raise RuntimeError("api down")

            cache.unlink()
            self.assertEqual(theme_weights.load_videos(fetcher=boom, cache_file=cache, now=5.0), [])

    def test_analytics_disabled_under_pytest(self):
        self.assertFalse(theme_weights.analytics_enabled())
        self.assertEqual(theme_weights.current_model()["n"], 0)

    def test_next_unposted_idea_id_uses_model_and_respects_exclusions(self):
        winners = ["englund-gambit-mate", "lasker-trap-albin", "halosar-trap", "fishing-pole-trap"]
        losers = ["back-rank-ra8", "ladder-mate", "arabian-mate", "fools-mate"]
        model = theme_weights.build_model(
            [_obs(i, 900, 26.0) for i in winners] + [_obs(i, 40, 4.0) for i in losers]
        )
        excluded = {i["id"] for i in idea_bank.IDEAS if i["id"] not in {"anastasia-mate", "elephant-trap-qgd"}}
        pick = shorts_renderer.next_unposted_idea_id(exclude_ids=excluded, model=model)
        self.assertEqual(pick, "elephant-trap-qgd")
        # Excluded ids are never returned while an eligible one exists.
        pick2 = shorts_renderer.next_unposted_idea_id(exclude_ids=excluded | {"elephant-trap-qgd"}, model=model)
        self.assertEqual(pick2, "anastasia-mate")


if __name__ == "__main__":
    unittest.main()
