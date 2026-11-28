"""Content Engine Orchestrator: Multi-Agent Workflow Coordinator.

Unifies CMO, Scraper, Audit, Planner, Chess Editor, SMM Copywriter, QA Compliance,
and Publisher agents into a high-performance content engine for Web3Chess (web3chess.online).
"""
from __future__ import annotations

import json
import logging
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from .cmo import CmoAgent, StrategicDirective, DATE_BADGE
from .scraper import ScraperAgent
from .audit import AuditAgent
from .planner import PlannerAgent
from .chess_editor import ChessEditorAgent
from .smm_copywriter import SmmCopywriterAgent
from .qa_compliance import QaComplianceAgent
from .publisher import PublisherAgent
from pipeline import queue, brand, renderer

logger = logging.getLogger(__name__)


def _settle(entry: Dict[str, Any], channel: str) -> Dict[str, Any]:
    """Review mode leaves a QA-passed post as a draft for a person; only auto mode lets the pipeline mark it approved."""
    if queue.CONFIG["mode"][channel] == "auto":
        return queue.set_status(entry, "approved", approved_by="cmo_orchestrator")
    return queue.set_status(entry, "draft")


def _render_and_gate(post: Dict[str, Any]) -> bool:
    """Render a creative and make the render result part of the publish gate.

    Copy QA alone cannot approve a post whose required image failed to render.
    Keeping this decision beside orchestration prevents a queue entry from looking
    healthy when Chromium, a template, or a dependency failed downstream.
    """
    renderer.render(post)
    creative_required = bool(post.get("creative"))
    render_result = post.get("render") or {}
    render_ok = bool(render_result.get("ok")) or not creative_required
    if render_ok:
        return True

    qa_result = dict(post.get("qa") or {})
    issues = list(qa_result.get("issues") or [])
    detail = str(render_result.get("error") or "required creative was not rendered").strip()
    issue = f"creative render failed: {detail[:300]}"
    if issue not in issues:
        issues.append(issue)
    qa_result["passed"] = False
    qa_result["issues"] = issues
    qa_result["checked_at"] = queue.iso(queue.utcnow())
    post["qa"] = qa_result
    post["status"] = "rejected"
    return False


# Formats of the old fixed six-slot day, in slot order: used when config.json predates `telegram.formats`.
# Statuses that record a send (or one a person must reconcile): never archived or rebuilt when the plan changes.
SENT_OR_SENDING = ("published", "publishing", "failed")
LEGACY_TG_FORMATS = ("tactics", "opening_trap", "mystery_drop", "academy_lesson", "friend_duel", "match_setup")
KNOWN_TG_FORMATS = (*LEGACY_TG_FORMATS, "youtube_event", "brand_spotlight")
WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")


def telegram_formats(known=None, day: Optional[date] = None) -> List[str]:
    """The post format for each configured Telegram slot. Fails loudly when the two lists drift apart, so a config
    edit can never silently drop or invent a slot. With `day`, `telegram.format_overrides` ({"sun": {"3": fmt}})
    swaps a slot's format on that weekday."""
    cfg = queue.CONFIG["telegram"]
    slots = cfg["slots_utc"]
    formats = list(cfg.get("formats") or LEGACY_TG_FORMATS[:len(slots)])
    if len(formats) != len(slots):
        raise ValueError(f"telegram.formats has {len(formats)} entries but telegram.slots_utc has {len(slots)}")
    overrides: Dict[str, Dict[str, str]] = {}
    for weekday, slot_formats in (cfg.get("format_overrides") or {}).items():
        if weekday not in WEEKDAYS:
            continue
        for slot, fmt in slot_formats.items():
            if str(slot).isdigit() and 1 <= int(slot) <= len(slots):
                overrides.setdefault(weekday, {})[str(slot)] = fmt
            else:  # the plan shrank under the override: skip it rather than stop every batch
                logger.warning("telegram.format_overrides.%s names slot %s, outside 1..%d; ignored", weekday, slot, len(slots))
    if day is not None:
        for slot, fmt in overrides.get(WEEKDAYS[day.weekday()], {}).items():
            formats[int(slot) - 1] = fmt
    used = set(formats) | {fmt for slot_formats in overrides.values() for fmt in slot_formats.values()}
    unknown = sorted(used - set(known or KNOWN_TG_FORMATS))
    if unknown:
        raise ValueError(f"unknown telegram.formats: {', '.join(unknown)}")
    return formats


class ContentEngineOrchestrator:
    """Master orchestrator managing autonomous and supervised content flows."""

    def __init__(self, plan_date: Optional[date] = None, primary_domain: str = "web3chess.online"):
        self.plan_date = plan_date or queue.utcnow().date()
        self.primary_domain = primary_domain
        self.cmo = CmoAgent(directive=StrategicDirective(primary_domain=self.primary_domain))
        self.scraper = ScraperAgent()
        self.audit = AuditAgent()
        self.planner = PlannerAgent(self.plan_date)
        self.chess_editor = ChessEditorAgent()
        self.copywriter = SmmCopywriterAgent(primary_domain=self.primary_domain)
        self.qa = QaComplianceAgent()
        self.publisher = PublisherAgent()

    def run_strategy_and_audit(self) -> Dict[str, Any]:
        """Runs CMO strategy alignment and competitive audit research."""
        strategy = self.cmo.get_strategy_brief()
        trends = self.scraper.get_curated_trend_signals()
        guardrails = self.audit.get_guardrails()
        return {
            "strategy": strategy,
            "trending_topics": trends,
            "guardrails": guardrails,
        }

    def plan_day(self, target_date: Optional[date] = None) -> List[Dict[str, Any]]:
        """Invokes Planner to structure the day's slots."""
        d = target_date or self.plan_date
        return self.planner.generate_daily_plan(d)

    def create_first_flagship_post(self) -> Dict[str, Any]:
        """Creates and validates the first flagship viral FOMO post and paired blog article for web3chess.online.

        Topic: Smothered Mate & The 3-Second Blitz Scramble
        Hook: 'White to move. One knight move. Black's own rook closes the door.'
        Pillar: Tactics & Speed Chess Mastery
        """
        today_str = self.plan_date.isoformat()
        slot_id = f"{today_str}-tg-1"

        # 1. Chess verification via Chess Editor
        tactics_spec = self.chess_editor.get_stock_viral_position("smothered_mate")
        verification = self.chess_editor.verify_position_and_solution(
            tactics_spec["fen"], tactics_spec["solution"], tactics_spec["claim"]
        )
        if not verification["valid"]:
            raise RuntimeError(f"Chess editor failed verification: {verification['issues']}")

        # 2. Draft Telegram post via Copywriter Agent
        tg_post = self.copywriter.draft_viral_telegram_post(
            slot_id=slot_id,
            category="Tactics",
            hook="White to move. One knight move ends the game on the spot",
            body=(
                "Black's king on h8 is boxed in by its own rook on g8 and pawns on g7 and h7.\n\n"
                "Pick the winning move and react below:\n"
                "❤ Nf7#   🔥 Nxh7   👏 Ne6\n\n"
                "A knight check cannot be blocked. Answer reveal lands in replies at 14:30 UTC."
            ),
            cta="play",
            fen=tactics_spec["fen"],
            solution=tactics_spec["solution"],
            claim=tactics_spec["claim"],
            reveal_text=(
                "<b>Solved: Nf7#.</b>\n\n"
                "The king on h8 has no flight square: g8 holds its own rook, g7 and h7 hold its own pawns.\n"
                "A knight check cannot be blocked, and nothing on the board can capture on f7.\n\n"
                "Nxh7 fails to Kxh7, and Ne6 allows Black to untangle. The smothered mate is the ultimate lesson in luft."
            ),
        )

        # 3. Deterministic QA check
        qa_result = self.qa.inspect_telegram_post(tg_post)
        if not qa_result["passed"]:
            raise RuntimeError(f"QA inspection failed: {qa_result['issues']}")

        # 4. Attach and save into queue
        entry = queue.load(slot_id) if queue.path_for(slot_id).exists() else tg_post
        entry.update({
            k: v for k, v in tg_post.items()
            if k in {"hook", "text", "cta", "creative", "chess", "sources", "format", "reveal", "category"}
        })
        entry["qa"] = {**qa_result, "checked_at": queue.iso(queue.utcnow())}
        _settle(entry, "telegram")
        queue.save(entry)

        # 5. Draft and stage the paired high-converting Blog article for web3chess.online
        art_id = f"{today_str}-art-1"
        existing_art_entry = queue.load(art_id) if queue.path_for(art_id).exists() else None
        
        if existing_art_entry and existing_art_entry.get("article"):
            blog_article = existing_art_entry["article"]
        else:
            article_slug = "smothered-mate-king-boxed-in-by-its-own-pieces"
            article_takeaways = [
                "List every check first. Here, the knight has exactly one, and it is mate.",
                "A king in the corner has three neighbouring squares. If its own pieces fill them, a knight check ends the game.",
                "A knight check cannot be blocked, which is why this pattern is so hard to defend once it appears.",
                "A forcing sacrifice can drag an enemy piece into the last empty square next to the king.",
                "Check your own corner king too: give it luft before a rook and pawns box it in.",
            ]
            article_blocks = [
                {
                    "type": "paragraph",
                    "text": "Most kings are chased into trouble. A few build the trouble themselves. In the position below, Black has a rook and two pawns against a lone knight, and White to move still ends the game at once. Give it a minute before you read on."
                },
                {
                    "type": "chess_position",
                    "fen": "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
                    "caption": "White to move. Black's king on h8 is surrounded by its own rook on g8 and pawns on g7 and h7. Find the only checking move."
                },
                {
                    "type": "heading",
                    "text": "Checks first, then the only check"
                },
                {
                    "type": "paragraph",
                    "text": "In any forcing position, list the checks before anything else. White's knight on g5 has exactly one checking move: Nf7+. Captures such as Nxh7 look greedy and fail to Kxh7, which leaves White a piece down for nothing. Quiet knight moves hand Black a free turn to untangle. The check is the one move that asks a question Black has to answer."
                },
                {
                    "type": "paragraph",
                    "text": "Now ask how Black could answer it. A king in check has three options: capture the checking piece, block the line, or step away. After Nf7+, none of them exists."
                },
                {
                    "type": "list",
                    "items": [
                        "Capture: the king on h8 is two files from f7, so it cannot take the knight. The rook on g8 moves along its rank and file, and f7 sits on a diagonal from it. The pawns on g7 and h7 capture towards f6 and h6, never f7.",
                        "Block: a knight jumps over everything in between, so there is no line to block.",
                        "Step away: the king's only neighbouring squares are g8, g7 and h7, and Black's own rook and pawns occupy every one of them."
                    ]
                },
                {
                    "type": "paragraph",
                    "text": "That is checkmate, written 1.Nf7#. The final position is below."
                },
                {
                    "type": "chess_position",
                    "fen": "6rk/5Npp/8/8/8/8/8/6K1 b - - 1 1",
                    "moves": ["Nf7#"],
                    "caption": "After 1.Nf7#. The king has no square, the knight cannot be captured and cannot be blocked.",
                    "initialFen": "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1"
                },
                {
                    "type": "heading",
                    "text": "The pattern: a king boxed in by its own pieces"
                },
                {
                    "type": "paragraph",
                    "text": "A king in the corner has only three neighbouring squares. When friendly pieces fill all three, the king has no flight square, and the attacker needs just one check that cannot be captured or blocked. Knights are ideal for the job because they jump the wall. The mate has a name that explains itself: smothered, because the king is smothered by its own army."
                },
                {
                    "type": "list",
                    "items": [
                        "Is the enemy king on the edge, ideally in a corner, with three or fewer neighbouring squares?",
                        "Are those squares occupied by its own rook, queen or pawns?",
                        "Can a knight reach a checking square where it cannot be captured?"
                    ]
                },
                {
                    "type": "paragraph",
                    "text": "The scan works in reverse as well. If your own king sits in the corner with a rook beside it and pawns in front, you have built the same box. One pawn move that gives the king a flight square, usually called luft, can turn a deadly pattern into an ordinary position. It costs a tempo and saves games."
                },
                {
                    "type": "heading",
                    "text": "A second board: build the box with a sacrifice"
                },
                {
                    "type": "paragraph",
                    "text": "Sometimes the box has one missing wall, and you can force your opponent to fill it. Look at the next position. Black's king on h8 has pawns on g7 and h7, but g8 is empty and the rook stands on f8. White has a queen on b3 and knights on e7 and g5."
                },
                {
                    "type": "chess_position",
                    "fen": "5r1k/4N1pp/8/6N1/8/1Q6/8/6K1 w - - 0 1",
                    "caption": "White to move and mate in two. The knight on e7 guards g8, and the queen on b3 aims along the diagonal at the same square."
                },
                {
                    "type": "paragraph",
                    "text": "The idea is 1.Qg8+. The queen lands next to the king, and Black has exactly one legal reply, 1...Rxg8. The king cannot capture the queen because the knight on e7 protects it, and every other square is blocked. That capture finishes the box: Black's rook now stands on g8, exactly where White wanted it. Then 2.Nf7# is the same smothered mate as before."
                },
                {
                    "type": "chess_position",
                    "fen": "6rk/4NNpp/8/8/8/8/8/6K1 b - - 1 2",
                    "moves": ["Qg8+", "Rxg8", "Nf7#"],
                    "caption": "After 1.Qg8+ Rxg8 2.Nf7#. Black's own rook supplied the last wall.",
                    "initialFen": "5r1k/4N1pp/8/6N1/8/1Q6/8/6K1 w - - 0 1"
                },
                {
                    "type": "heading",
                    "text": "Practise it"
                },
                {
                    "type": "list",
                    "items": [
                        "Set up the first position on a board and play 1.Nf7# until the picture is automatic.",
                        "In your next few games, pause before each knight move and count the enemy king's free neighbouring squares.",
                        "Check your own corner king the same way before you place a rook beside it. If it has no free neighbour, give it luft."
                    ]
                },
                {
                    "type": "callout",
                    "text": "Smothered mate in one sentence: if a king's neighbours are all its own pieces, a knight check ends the game."
                }
            ]
            blog_article = {
                "slug": article_slug,
                "title": "Smothered Mate: When a King Is Boxed In by Its Own Pieces",
                "subtitle": "A knight check cannot be blocked. Add a king with no free square and the game is over.",
                "excerpt": "Learn the smothered mate with two verified positions: how a corner king gets boxed in by its own rook and pawns, and how a queen sacrifice builds the box.",
                "metaDescription": "Learn the smothered mate with two verified positions. See how a king boxed in by its own pieces falls to a knight check, and how a sacrifice builds the trap.",
                "category": "Tactics",
                "author": {
                    "name": "Web3Chess Editorial",
                    "role": "Chess and product editorial",
                    "avatar": "",
                    "kind": "Organization"
                },
                "publishedAt": self.plan_date.isoformat(),
                "readingTime": "4 min read",
                "takeaways": article_takeaways,
                "content": article_blocks,
                "relatedSlugs": [
                    "opening-mastery-tactics",
                    "the-3-minute-blitz-blueprint-tactics-time-management"
                ],
                "sources": [
                    {
                        "title": "Smothered mate, definition and Philidor's legacy (Wikipedia)",
                        "url": "https://en.wikipedia.org/wiki/Smothered_mate"
                    },
                    {
                        "title": "Back-rank checkmate and luft (Wikipedia)",
                        "url": "https://en.wikipedia.org/wiki/Back-rank_checkmate"
                    }
                ],
                "cta": {
                    "label": "Practise tactics in the Academy",
                    "href": "/academy"
                }
            }

        # QA check on article
        art_qa = self.qa.inspect_blog_article(blog_article)
        if not art_qa["passed"]:
            raise RuntimeError(f"Article QA failed: {art_qa['issues']}")

        # Save article to queue and stage to blog
        art_entry = existing_art_entry or {
            "id": art_id, "kind": "article", "date": today_str, "slot": 1, "category": "Tactics",
            "scheduled_at": f"{today_str}T05:00:00Z", "status": "draft"
        }
        art_entry["article"] = blog_article
        art_entry["qa"] = {**art_qa, "checked_at": queue.iso(queue.utcnow())}
        queue.set_status(art_entry, "approved", approved_by="cmo_orchestrator")
        queue.save(art_entry)

        # Stage to website blog directory
        stage_result = self.publisher.stage_article_to_blog(art_entry)

        return {
            "status": "success",
            "telegram_post": {
                "id": slot_id,
                "hook": tg_post["hook"],
                "text": tg_post["text"],
                "cta": tg_post["cta"],
                "status": entry["status"],
            },
            "blog_article": {
                "id": art_id,
                "slug": blog_article.get("slug"),
                "title": blog_article["title"],
                "staged_path": stage_result.get("staged_path"),
            },
            "qa_summary": {
                "telegram_passed": qa_result["passed"],
                "article_passed": art_qa["passed"],
            },
        }

    def generate_full_daily_batch(self, target_date: Optional[date] = None) -> Dict[str, Any]:
        """Generates, verifies, approves and stages the complete 5 Telegram posts and 5 Blog articles for the day."""
        d = target_date or self.plan_date
        today_str = d.isoformat()
        self.plan_day(d)

        # -------------------------------------------------------------
        # 1. THE 5 TELEGRAM POSTS
        # -------------------------------------------------------------
        tg_specs = [
            # S1: Tactics - Arabian Mate
            {
                "slot": 1,
                "category": "Tactics",
                "hook": "White to move. The knight guards the escape squares. Find the mate",
                "body": (
                    "Black's king on h8 is locked down by White's knight on f6.\n"
                    "One rook move delivers instant checkmate.\n\n"
                    "Pick the winning move and react below:\n"
                    "❤ Rh7#   🔥 Ra8+   👏 Ne8\n\n"
                    "The king cannot capture what is protected. Full tactical breakdown lands at 14:30 UTC."
                ),
                "cta": "play",
                "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
                "solution": ["Rh7#"],
                "claim": "mate_in_1",
                "reveal_text": (
                    "<b>Solved: Rh7#. The Arabian Mate.</b>\n\n"
                    "The knight on f6 covers g8 and h7, preventing the king from stepping away while simultaneously defending the rook on h7.\n"
                    "Because the rook is defended, the king cannot capture it.\n"
                    "Ra8+ fails to allow escape or lacks protection. In the corner, a rook and knight form an inescapable net."
                ),
            },
            # S2: Chess News - Digital Clock Scramble
            {
                "slot": 2,
                "category": "Chess News",
                "hook": "3 seconds on the digital clock. That was the margin between a win and a flag fall",
                "body": (
                    "Speed chess in 2026 is decided in the final five moves of the scramble.\n"
                    "When clocks dip under 10 seconds, calculation gives way to muscle memory and premove discipline.\n\n"
                    "Three golden rules for time trouble:\n"
                    "• Stop looking for perfection; find the forcing check.\n"
                    "• Never premove recaptures when your opponent has a check.\n"
                    "• Keep pawns connected so you never lose on pre-click lag.\n\n"
                    "The server validates moves and keeps the authoritative match state while the board stays inside the Mini App."
                ),
                "cta": "play",
                "fen": None,
                "solution": None,
                "claim": None,
                "reveal_text": None,
            },
            # S3: Academy / Openings - Blackburne-Shilling Trap
            {
                "slot": 3,
                "category": "Openings",
                "hook": "White grabbed the free pawn on e5. Seven moves later, checkmate arrived on f3",
                "body": (
                    "The Blackburne-Shilling Gambit looks like a beginner blunder when Black plays 3...Nd4.\n"
                    "White thought: \"A free pawn on e5 with an attack on f7!\"\n"
                    "Then came 4.Nxe5? Qg5! and White's king never saw move 8.\n\n"
                    "Greedy play in the opening gets punished fast.\n"
                    "The refutation is simple: 4.Nxd4! exd4 5.O-O, leaving White with superior development and complete center control.\n\n"
                    "Review the full refutation and trap defense inside the Academy."
                ),
                "cta": "academy",
                "fen": None,
                "solution": None,
                "claim": None,
                "reveal_text": None,
            },
            # S4: Chess Culture - Zwischenzug / Premove Delusion
            {
                "slot": 4,
                "category": "Chess Culture",
                "hook": "You premoved a recapture. Your opponent played an in-between check. Familiar pain?",
                "body": (
                    "The German masters named it a century ago: <i>Zwischenzug</i> (the in-between move).\n"
                    "In blitz, automatic recaptures fail when a forcing check changes the expected move order.\n\n"
                    "Before you snatch a bishop back, ask:\n"
                    "Does my opponent have a forcing check first?\n\n"
                    "If they do, your premove just gave away a rook.\n"
                    "Train your eye to spot intermediate moves before your opponent spots them for you."
                ),
                "cta": "play",
                "fen": None,
                "solution": None,
                "claim": None,
                "reveal_text": None,
            },
            # S5: Product - match setup explainer
            {
                "slot": 5,
                "category": "Product",
                "hook": "Before a USDT match, check the setup shown on screen",
                "body": (
                    "Confirm the stake, displayed payout, and time control before matching.\n\n"
                    "USDT matches are for adults (18+) where permitted. You can lose your stake."
                ),
                "cta": "arena",
                "fen": None,
                "solution": None,
                "claim": None,
                "reveal_text": None,
            },
        ]

        tg_results = []
        for s in tg_specs:
            slot_id = f"{today_str}-tg-{s['slot']}"
            if s["category"] == "Product":
                post = self.copywriter.draft_fomo_arena_alert(
                    slot_id=slot_id,
                    tournament_name="Competitive match setup",
                    start_time_utc="20:00 UTC",
                    minutes_remaining=15,
                )
            else:
                post = self.copywriter.draft_viral_telegram_post(
                    slot_id=slot_id,
                    category=s["category"],
                    hook=s["hook"],
                    body=s["body"],
                    cta=s["cta"],
                    fen=s["fen"],
                    solution=s["solution"],
                    claim=s["claim"],
                    reveal_text=s["reveal_text"],
                )
            qa_res = self.qa.inspect_telegram_post(post)
            if not qa_res["passed"]:
                raise RuntimeError(f"Post {slot_id} QA failed: {qa_res['issues']}")

            entry = queue.load(slot_id) if queue.path_for(slot_id).exists() else post
            entry.update({k: v for k, v in post.items() if k in {"hook", "text", "cta", "creative", "chess", "sources", "format", "reveal", "category"}})
            entry["qa"] = {**qa_res, "checked_at": queue.iso(queue.utcnow())}
            _settle(entry, "telegram")
            queue.save(entry)
            tg_results.append({"id": slot_id, "hook": post["hook"], "status": entry["status"]})

        # -------------------------------------------------------------
        # 2. THE 5 BLOG ARTICLES FOR AUMERA.TOP
        # -------------------------------------------------------------
        article_specs = [
            # Art 1: Tactics - Arabian Mate
            {
                "slot": 1,
                "slug": "arabian-mate-rook-and-knight-coordination",
                "title": "The Arabian Mate: Ancient Geometry and Modern Speed Chess Finish",
                "subtitle": "The knight covers the flight squares while defending the rook on the edge.",
                "excerpt": "Master the Arabian mate with verified positions. Discover how the rook and knight coordinate to deliver inescapable checkmate against a cornered king.",
                "category": "Tactics",
                "reading_time": "4 min read",
                "cta_href": "/play",
                "cta_label": "Practice in Free A.I. Arena",
                "takeaways": [
                    "The knight and rook coordinate to form a complete mating net against a corner king.",
                    "A knight on the sixth rank (f6 or c6) covers both escape squares in the corner.",
                    "Because the knight directly protects the rook, the defender cannot capture the checking piece.",
                    "The pattern originated over 1,200 years ago in Shatranj and remains one of the most common blitz endings today.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "Few tactical geometries possess the longevity and lethal simplicity of the Arabian mate. Dating back over a millennium to Arabic Shatranj manuscripts from the 8th century, this two-piece combination remains one of the most decisive finishing weapons in modern 3-minute blitz. When a king is cornered, the board contracts into a tiny box where escaping squares are scarce and every tempo counts double."
                    },
                    {
                        "type": "chess_position",
                        "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
                        "caption": "White to move. The knight on f6 seals the escape squares while defending the h7 outpost. Find the finishing strike."
                    },
                    {
                        "type": "heading",
                        "text": "The Geometry of the Escape Denial"
                    },
                    {
                        "type": "paragraph",
                        "text": "To execute the Arabian mate, an attacking knight establishes a dominant post on f6. From f6, the knight attacks g8 and h7. This dual-square coverage accomplishes two simultaneous tactical objectives: it deprives the Black king on h8 of its only legal diagonal escape square (g8), and it creates a protected landing strip for the white rook on h7. Because the knight directly guards h7, the Black king cannot capture the checking piece."
                    },
                    {
                        "type": "paragraph",
                        "text": "When White plays 1.Rh7#, the check is terminal. The rook attacks the king along the h-file. The king cannot step to g8 because the knight controls that square. The king cannot capture the rook on h7 because the knight directly defends it. And because a rook check is linear and delivered from point-blank range, no black piece can interpose. The game concludes in a textbook mating net."
                    },
                    {
                        "type": "heading",
                        "text": "Creating the Setup with Forcing Moves"
                    },
                    {
                        "type": "paragraph",
                        "text": "In practical play, the enemy king rarely walks into the corner voluntarily. Attackers must use forcing checks and piece sacrifices to herd the king toward the rim. A common tactical theme involves checking on the eighth rank to force the king into the corner, followed by transferring a rook along the seventh rank. Because the seventh rank is a natural highway for rooks, combining a seventh-rank rook with an advanced knight creates constant tactical threats that defenders struggle to neutralize."
                    },
                    {
                        "type": "paragraph",
                        "text": "In fast speed chess inside the Web3Chess Mini App, players often miss the setup because they search for complex queen combinations. The Arabian mate requires only two minor pieces operating in harmony. When you notice an enemy king isolated in a corner, immediately calculate whether your knight can reach the f6 or f3 outpost with tempo."
                    },
                    {
                        "type": "heading",
                        "text": "Step-by-Step Calculation Protocol"
                    },
                    {
                        "type": "list",
                        "items": [
                            "Step 1: Identify whether the opponent king is restricted to the corner h8 square or adjacent edge squares.",
                            "Step 2: Maneuver your knight to f6 to control both the escape square (g8) and the mate square (h7).",
                            "Step 3: Transfer your rook to the open seventh rank and deliver Rh7# with zero defensive interposition.",
                            "Step 4: Check for defensive resources such as back-rank checks before launching the final rook leap."
                        ]
                    },
                    {
                        "type": "callout",
                        "text": "Core Rule: A cornered king cannot survive against a coordinated rook and knight once the knight controls the escape flight squares."
                    }
                ],
            },
            # Art 2: Openings - Blackburne-Shilling Trap
            {
                "slot": 2,
                "slug": "survive-the-blackburne-shilling-gambit-trap",
                "title": "Survive the Blackburne-Shilling Gambit: Punish Greedy Blitz Traps",
                "subtitle": "When Black plays 3...Nd4 in the Italian Game, grabbing the e5 pawn walks straight into disaster.",
                "excerpt": "Learn how to spot and punish the Blackburne-Shilling Gambit. See why grabbing the e5 pawn fails and how 4.Nxd4 neutralizes Black trap.",
                "category": "Openings",
                "reading_time": "5 min read",
                "cta_href": "/academy",
                "cta_label": "Explore Opening Academy",
                "takeaways": [
                    "Black move 3...Nd4 violates opening principles by moving the same piece twice, but sets a deadly trap.",
                    "Grabbing the free e5 pawn with 4.Nxe5 walks directly into 4...Qg5, threatening both the knight and the g2 pawn.",
                    "Greedy play on f7 allows Black to deliver a smothered checkmate with 7...Nf3#.",
                    "White completely refutes the gambit by playing 4.Nxd4! exd4 5.O-O, maintaining superior development and control.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "The Italian Game (1.e4 e5 2.Nf3 Nc6 3.Bc4) is one of the most popular chess openings in history. However, blitz tournaments on Telegram are filled with speculative gambiteers looking for instant knockouts. One of the most famous traps is the Blackburne-Shilling Gambit, where Black plays 3...Nd4. This move openly defies classical opening principles by moving the same minor piece twice in the first three turns."
                    },
                    {
                        "type": "chess_position",
                        "fen": "r1bqkbnr/pppp1ppp/8/4N3/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 4",
                        "caption": "After White greedy 4.Nxe5?. The e5 pawn is poisoned, and Black queen counterattack is decisive."
                    },
                    {
                        "type": "heading",
                        "text": "How the Trap Snaps Shut"
                    },
                    {
                        "type": "paragraph",
                        "text": "Unprepared White players look at 3...Nd4 and assume Black made an elementary beginner mistake. The pawn on e5 appears undefended, and taking it with 4.Nxe5 attacks the vulnerable f7 square. But Black real idea is 4...Qg5! Suddenly, Black attacks White knight on e5 and the undefended pawn on g2. The white pieces are overextended, and the king remains uncastled in the center of the board."
                    },
                    {
                        "type": "paragraph",
                        "text": "If White continues greedily with 5.Nxf7, hoping for a royal fork of Black queen and rook, Black replies 5...Qxg2. White rook on h1 is trapped and cannot escape without heavy losses. After 6.Rf1 Qxe4+ 7.Be2, Black delivers the stunning smothered finish 7...Nf3#. White is checkmated with almost all pieces still on their starting squares, demonstrating how quickly early pawn greed can prove fatal."
                    },
                    {
                        "type": "heading",
                        "text": "The Correct Refutation: Play for Development"
                    },
                    {
                        "type": "paragraph",
                        "text": "Refuting opening traps does not require tactical wizardry; it requires discipline. When Black plays 3...Nd4, White simply trades off the jumping knight: 4.Nxd4! exd4 5.O-O. Black has spent two valuable tempi to trade their knight for White, leaving White safely castled with rapid development, open diagonals for bishops, and natural control of the central files."
                    },
                    {
                        "type": "paragraph",
                        "text": "Another completely playable alternative is 4.c3, kicking the knight back immediately and preparing to claim the center with d2-d4. By refusing to accept the bait on e5, White ensures that Black strange opening experiment results only in backward development and a weakened pawn structure on d4."
                    },
                    {
                        "type": "heading",
                        "text": "Why Central Control Trumps Material in Blitz"
                    },
                    {
                        "type": "paragraph",
                        "text": "Speed chess encourages impulsive pawn grabs because players believe an extra pawn guarantees an endgame win. In reality, opening initiatives are far more potent in 3-minute blitz than a solitary pawn advantage. When Black plays an offbeat sideline like 3...Nd4, do not try to punish them on the spot by force. Punish them positionally: complete king safety, open files for your rooks, and let their uncoordinated pieces collapse under natural pressure."
                    },
                    {
                        "type": "heading",
                        "text": "Key Defensive Principles Against Early Traps"
                    },
                    {
                        "type": "list",
                        "items": [
                            "Never grab central pawns without verifying your opponent queen activity and potential counter-forks.",
                            "When an opponent moves the same minor piece twice in the opening, look to trade it or castle safely.",
                            "Remember that 4.Nxd4 leaves Black with doubled d-pawns and zero tactical counterplay across the board."
                        ]
                    },
                    {
                        "type": "callout",
                        "text": "A tactical trap is only dangerous if you accept the bait. Trade off the active attacker and win on positional superiority."
                    }
                ],
            },
            # Art 3: Academy - The Art of Zwischenzug
            {
                "slot": 3,
                "slug": "the-art-of-the-in-between-move-zwischenzug",
                "title": "The Art of the In-Between Move: How Zwischenzug Wins Blitz Games",
                "subtitle": "Recapturing automatically is the fastest way to lose rating. Find the intermediate check first.",
                "excerpt": "Break the autopilot recapture habit. Learn how intermediate moves and forcing in-between checks turn lost positions into tactical brilliancies.",
                "category": "Academy",
                "reading_time": "5 min read",
                "cta_href": "/play",
                "cta_label": "Sharpen Your Tactics in Play",
                "takeaways": [
                    "Automatic recapturing is the most common tactical failure mode in 3-minute blitz.",
                    "A Zwischenzug (in-between move) disrupts the opponent expected exchange sequence.",
                    "Checks and captures take absolute priority over passive recaptures.",
                    "Pausing for two seconds before an obvious recapture can discover game-winning tactical intermediate moves.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "In competitive speed chess, human intuition operates on momentum. When your opponent captures your bishop, your brain automatically fires a reflex: capture them back immediately. This autopilot instinct is responsible for thousands of lost games every single day across all skill ratings. Breaking this cognitive habit is one of the quickest paths to gaining tactical rating points."
                    },
                    {
                        "type": "chess_position",
                        "fen": "r1bqkb1r/pppp1ppp/2n5/4P3/4n3/5N2/PPP2PPP/RNBQKB1R w KQkq - 1 5",
                        "caption": "White to move. Look for forcing intermediate ideas rather than routine passive defensive moves."
                    },
                    {
                        "type": "heading",
                        "text": "What is an In-Between Move?"
                    },
                    {
                        "type": "paragraph",
                        "text": "In German chess literature, this concept is called a Zwischenzug—an in-between move. Instead of playing the anticipated continuation, a player inserts a forcing check, threat, or capture that alters the evaluation of the board before resolving the original exchange. Because the intermediate move is forcing, the opponent cannot proceed with their original plan and is forced onto the defensive."
                    },
                    {
                        "type": "paragraph",
                        "text": "Consider a standard piece trade. If White takes Black knight on c6, Black natural reply is bxc6. But what if Black first plays ...Qh4+, forcing White king into the center or ruining their pawn structure, before recapturing on c6? That intermediate check completely changes the outcome of the game, turning a quiet exchange into a dynamic winning advantage for Black."
                    },
                    {
                        "type": "heading",
                        "text": "The Hierarchy of Forcing Moves"
                    },
                    {
                        "type": "paragraph",
                        "text": "Finding a Zwischenzug under clock pressure requires an established calculation filter. When looking at candidate moves during an opponent offensive, evaluate choices in strict order: checks come first, followed by direct captures of undefended pieces, followed by threats against high-value queens or rooks. Only after exhausting these forcing options should you settle for an automatic recapture."
                    },
                    {
                        "type": "heading",
                        "text": "Intermediate Moves in the Endgame"
                    },
                    {
                        "type": "paragraph",
                        "text": "Zwischenzugs are not restricted to complex middlegames; they decide simplified king and pawn endings with ruthless finality. An in-between check can deflect an enemy king away from defending a key pawn, or an intermediate pawn advance can cut off an opposing rook file before a promotion square is claimed. In fast endgames, inserting one single checking move often determines whether a pawn promotes with tempo or falls one square short of a queen."
                    },
                    {
                        "type": "paragraph",
                        "text": "When calculating forcing lines in blitz, remember that every threat limits the opponent choices. A quiet move allows them complete freedom of action, but an intermediate check forces their king to move, often stepping into a pin or blocking their own rooks. Practice recognizing intermediate checks during your daily puzzle training sessions."
                    },
                    {
                        "type": "heading",
                        "text": "The 3-Second Calculation Protocol"
                    },
                    {
                        "type": "paragraph",
                        "text": "To integrate the in-between move into your blitz instincts, build a strict two-step habit whenever an opponent initiates an exchange:"
                    },
                    {
                        "type": "list",
                        "items": [
                            "Step 1: Do not touch the mouse or screen immediately after a capture occurs.",
                            "Step 2: Ask: Do I have a forcing check that the opponent cannot ignore?",
                            "Step 3: Ask: Can I attack a higher-value piece (such as the queen) before taking back?",
                            "Step 4: Execute the intermediate move with confidence when the calculation confirms safety."
                        ]
                    },
                    {
                        "type": "callout",
                        "text": "Grandmasters do not calculate deeper than club players; they calculate forcing in-between moves that club players assume do not exist."
                    }
                ],
            },
            # Art 4: Chess News / Trends - Digital Clock Psychology
            {
                "slot": 4,
                "slug": "digital-clock-psychology-flagging-vs-increment-in-online-blitz",
                "title": "Digital Clock Psychology: Flagging, Delay, and Time Scramble Strategy",
                "subtitle": "In 3-minute blitz, seconds are as valuable as pawns. Master clock management and latency.",
                "excerpt": "Understand the mathematics and psychology of digital chess clocks. Discover how top blitz players manage the final 10 seconds and avoid flagging.",
                "category": "Chess News",
                "reading_time": "5 min read",
                "cta_href": "/play",
                "cta_label": "Test Your Speed on the Board",
                "takeaways": [
                    "In 3-minute blitz without increment, clock time is a physical piece on the board.",
                    "Pre-moving during a scramble carries severe risks if the opponent possesses intermediate checks.",
                    "Maintaining a 15-second time advantage forces the defender to commit tactical blunders.",
                    "Server latency compensation ensures Web3Chess matches are decided by calculation, not packet delay.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "In tournament chess, Garry Kasparov once famously noted that time is the third dimension of the board alongside space and material. In modern online blitz, time is often the only dimension that matters when the digital clock drops below twenty seconds. Players who dominate fast speed chess understand that the clock is not merely a referee; it is a tactical weapon."
                    },
                    {
                        "type": "heading",
                        "text": "The Mathematics of the Scramble"
                    },
                    {
                        "type": "paragraph",
                        "text": "In a 3+0 time control (3 minutes with zero increment per move), each player has exactly 180 seconds to complete the entire game. If an average blitz contest lasts 40 moves, each decision must be finalized in approximately 4.5 seconds. Spending 30 seconds on an opening novelty leaves you with less than two seconds per move for the endgame, virtually guaranteeing a time scramble blunder."
                    },
                    {
                        "type": "paragraph",
                        "text": "Top blitz tacticians practice time banking: they blitz out verified opening theory in the first ten moves, banking a 20-to-30 second surplus over their opponent. When tactical complications arrive on move 20, they can invest precious seconds while the opponent panics under the ticking red clock. This psychological imbalance forces the opponent to play hastily and blunder material."
                    },
                    {
                        "type": "heading",
                        "text": "The Psychology of Time Trouble Allocation"
                    },
                    {
                        "type": "paragraph",
                        "text": "A reliable pacing model divides your 180 seconds into three distinct phases: allocate 35 seconds to reach move 12 in the opening, 85 seconds to navigate middlegame complications up to move 30, and reserve 60 seconds for precision endgame play. If you find yourself spending more than 15 seconds on a single decision outside of a forced combination, make a solid practical move and preserve clock balance."
                    },
                    {
                        "type": "heading",
                        "text": "The Hidden Danger of Pre-moves"
                    },
                    {
                        "type": "paragraph",
                        "text": "Pre-moving is essential in bullet and sudden-death scrambles, but careless pre-moves lose hundreds of games every hour. A pre-moved recapture fails disastrously when the opponent plays an unexpected check or an in-between pawn push. The cardinal rule of pre-moving is simple: only pre-move when the opponent response is completely forced, such as responding to a double check or an inescapable checkmate sequence."
                    },
                    {
                        "type": "heading",
                        "text": "Sub-50ms Latency and Fair Speed Play"
                    },
                    {
                        "type": "paragraph",
                        "text": "Lag has historically ruined speed chess on mobile devices. The Web3Chess Telegram Mini App features authoritative clock synchronization with WebSocket ping compensation, ensuring that player moves register with zero local execution delay and fair time accounting across all devices."
                    },
                    {
                        "type": "list",
                        "items": [
                            "Never drop below 15 seconds unless you have a completely forced winning sequence on the board.",
                            "In dead-drawn endgames, play active moves with tempo rather than passive defense to maintain initiative.",
                            "Use premoves only when the opponent reply is strictly forced and cannot diverge from the expected path."
                        ]
                    },
                    {
                        "type": "callout",
                        "text": "A master player with 5 seconds will beat a beginner with 2 minutes. But two equal players will always be decided by who respects the digital clock."
                    }
                ],
            },
            # Art 5: Chess Culture - Synchronous Arena Matchmaking
            {
                "slot": 5,
                "slug": "synchronous-arena-matchmaking-vs-stale-queues",
                "title": "Synchronous Tournament Matchmaking: Why Scheduled Game Drops Beat Dead Queues",
                "subtitle": "Concentrating player liquidity into four global daily windows creates peak competition and fair pairings.",
                "excerpt": "Explore the architecture of synchronous chess arenas. See why daily scheduled tournament drops deliver faster matchmaking, tighter ratings, and higher stakes.",
                "category": "Chess Culture",
                "reading_time": "5 min read",
                "cta_href": "/play",
                "cta_label": "Join Today Arena Window",
                "takeaways": [
                    "Asynchronous matchmaking often leads to long wait times and rating mismatches.",
                    "Synchronized daily arena windows concentrate thousands of active players simultaneously.",
                    "Scheduled tournament drops create authentic FOMO and spectator community excitement.",
                    "Double-elimination formats guarantee that bad luck in one game does not eliminate a strong player.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "Online gaming has long struggled with the empty lobby dilemma: players log in at random hours, wait two minutes in a matchmaking queue, face an opponent 300 rating points away, and log off frustrated. In Q4 2026, competitive speed gaming has evolved toward synchronous event drops that concentrate audience attention into high-energy windows."
                    },
                    {
                        "type": "heading",
                        "text": "The Four Global Liquidity Windows"
                    },
                    {
                        "type": "paragraph",
                        "text": "Instead of diluting player activity across 24 hours, Web3Chess anchors global matchmaking to four daily tournament windows: 02:00, 08:00, 14:00, and 20:00 UTC. By synchronizing start times across Europe, Asia, and the Americas, thousands of players enter the matchmaking queue at the exact same second, creating instant game pairings with near-zero waiting time."
                    },
                    {
                        "type": "paragraph",
                        "text": "The result is instant pairings, tightly matched Elo ratings, and a lively community spectator lounge where eliminated players watch the quarter-finals and finals live in real time. Because the pool is dense, rating inflation and smurfing are substantially reduced compared to fragmented random matching."
                    },
                    {
                        "type": "heading",
                        "text": "Anti-Collusion and Rating Integrity"
                    },
                    {
                        "type": "paragraph",
                        "text": "In open 24-hour queues, bad actors can attempt to synchronize button clicks to match against colluding accounts or burner bots. Synchronous tournament brackets completely eliminate this vulnerability. Pairings are generated deterministically by the matchmaking server using Swiss and double-elimination seedings, preventing players from handpicking their opponents or farming artificial rating gains."
                    },
                    {
                        "type": "paragraph",
                        "text": "Player ratings in synchronous arenas reflect genuine head-to-head performance under uniform time controls. By competing against a broad cross-section of active tacticians in scheduled rounds, players receive an accurate rating calibration that measures speed, tactical sharpness, and competitive composure under real tournament pressure."
                    },
                    {
                        "type": "heading",
                        "text": "Community Spectating and Social Proof"
                    },
                    {
                        "type": "paragraph",
                        "text": "Chess is as thrilling to watch as it is to play. During live tournament windows, top-board matches broadcast to Telegram group chats and channel feeds, creating social proof and genuine excitement around the best tactical players on the leaderboard. Spectators can follow every brilliancy and blunder with real-time evaluation graphs."
                    },
                    {
                        "type": "heading",
                        "text": "Competitive Integrity and Transparent Settlement"
                    },
                    {
                        "type": "paragraph",
                        "text": "Transparent rules ensure player trust. In decided matches, the pot is settled transparently with 95% awarded to the victor, 3% retained for platform maintenance, and 2% allocated to community referral pools. USDT matches are for adults (18+) where permitted. You can lose your stake. Having verifiable rules guarantees that competitive integrity remains paramount."
                    },
                    {
                        "type": "list",
                        "items": [
                            "02:00 UTC: Asia-Pacific speed chess primetime and early tactical blitz.",
                            "08:00 UTC: European morning blitz & warm-up arena tournament bracket.",
                            "14:00 UTC: Global midday masterclass tournament with high-density matchmaking.",
                            "20:00 UTC: Americas evening championship and high-stakes prize vault action."
                        ]
                    },
                    {
                        "type": "callout",
                        "text": "True competitive integrity requires real competition. Scheduled arenas bring the world best speed chess minds to the same board at the same time."
                    }
                ],
            },
        ]

        art_results = []
        for a in article_specs:
            slot_id = f"{today_str}-art-{a['slot']}"
            article_doc = self.copywriter.draft_seo_blog_article(
                slug=a["slug"],
                title=a["title"],
                subtitle=a["subtitle"],
                excerpt=a["excerpt"],
                category=a["category"],
                takeaways=a["takeaways"],
                content_blocks=a["content"],
                reading_time=a["reading_time"],
                cta_href=a["cta_href"],
                cta_label=a["cta_label"],
            )
            qa_res = self.qa.inspect_blog_article(article_doc)
            if not qa_res["passed"]:
                raise RuntimeError(f"Article {a['slug']} QA failed: {qa_res['issues']}")

            entry = queue.load(slot_id) if queue.path_for(slot_id).exists() else {
                "id": slot_id, "kind": "article", "date": today_str, "slot": a["slot"], "category": a["category"],
                "scheduled_at": f"{today_str}T{queue.CONFIG['site']['slots_utc'][a['slot']-1]}:00Z", "status": "draft"
            }
            entry["article"] = article_doc
            entry["qa"] = {**qa_res, "checked_at": queue.iso(queue.utcnow())}
            queue.set_status(entry, "approved", approved_by="cmo_orchestrator")
            queue.save(entry)

            # Stage into website/src/content/articles/
            stage_res = self.publisher.stage_article_to_blog(entry)
            art_results.append({
                "id": slot_id,
                "slug": a["slug"],
                "title": a["title"],
                "staged_path": stage_res.get("staged_path"),
            })

        return {
            "status": "success",
            "date": today_str,
            "telegram_posts_created": len(tg_results),
            "blog_articles_created": len(art_results),
            "telegram_posts": tg_results,
            "blog_articles": art_results,
        }

    def generate_telegram_daily_batch(self, target_date: Optional[date] = None, render_images: bool = True) -> Dict[str, Any]:
        """Generates, verifies, renders, and stages one Telegram post per configured slot.

        Slots (`telegram.slots_utc`) and the post format for each (`telegram.formats`) come from pipeline/config.json.
        Each post requires original chess or product value and passes QA before review.
        """
        d = target_date or self.plan_date
        d_str = d.isoformat()
        results: List[Dict[str, Any]] = []

        slots_utc = queue.CONFIG["telegram"]["slots_utc"]
        date_badge = d.strftime("%b %d")

        # Collect previously used hooks to guarantee zero Telegram duplicates across days
        used_tg_hooks = set()
        for existing in queue.all_entries():
            if existing.get("kind") == "telegram" and existing.get("date") != d_str:
                if existing.get("hook"):
                    used_tg_hooks.add(existing["hook"].strip().lower())

        tg_tactics_pool = [
            {
                "tactic_name": "Back Rank Corridor",
                "fen": "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
                "solution": ["Ra8#"],
                "claim": "mate_in_1",
                "hook": "White to move. Black's king is boxed in. Spot the 1-move mate",
                "body": (
                    "Black's king on g8 has three pawns acting as walls.\n"
                    "One rook move delivers instant checkmate.\n\n"
                    "❤ Ra8#   🔥 Rd1   👏 f4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Smothered Mate",
                "fen": "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
                "solution": ["Nf7#"],
                "claim": "mate_in_1",
                "hook": "White to move. Black's rook and pawns cage their own king",
                "body": (
                    "Black's king on h8 has no flight squares remaining.\n"
                    "Find the leaping knight check that seals the smothered mate.\n\n"
                    "❤ Nf7#   🔥 Nxf7+   👏 Nh7\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Anastasia's Mate",
                "fen": "5r2/4Nppk/8/8/8/4R3/5PPP/6K1 w - - 0 1",
                "solution": ["Rh3#"],
                "claim": "mate_in_1",
                "hook": "White to move. The knight on e7 locks down g8 and g6",
                "body": (
                    "Black's king on h7 is boxed against the edge.\n"
                    "One rook move finishes the corridor mate.\n\n"
                    "❤ Rh3#   🔥 Re4   👏 f4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Boden's Mate",
                "fen": "2kr1b1r/p2npppp/1pp5/8/5B2/2N5/PPP1BPPP/2KR3R w - - 0 1",
                "solution": ["Ba6#"],
                "claim": "mate_in_1",
                "hook": "White to move. Criss-crossing bishops slice the king's castle",
                "body": (
                    "The dark-square bishop holds the flight line.\n"
                    "Deliver the light-square bishop strike for instant checkmate.\n\n"
                    "❤ Ba6#   🔥 Bb5   👏 Rd4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Epaulette Mate",
                "fen": "3rkr2/8/3Q4/8/8/8/5PPP/6K1 w - - 0 1",
                "solution": ["Qe6#"],
                "claim": "mate_in_1",
                "hook": "White to move. Flanked by two rooks, the king cannot move",
                "body": (
                    "Black's own rooks on d8 and f8 block any escape.\n"
                    "Spot the central queen mate in 1.\n\n"
                    "❤ Qe6#   🔥 Qd7+   👏 Qf6\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Lolli's Mate",
                "fen": "5rk1/5p1p/5PpQ/8/8/8/5PPP/6K1 w - - 0 1",
                "solution": ["Qg7#"],
                "claim": "mate_in_1",
                "hook": "White to move. Pawn on f6 guards the decisive blow",
                "body": (
                    "Dark square invasion: Black cannot defend g7.\n"
                    "Execute the 1-move finish.\n\n"
                    "❤ Qg7#   🔥 Qh4   👏 g4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Morphy's Opera Mate",
                "fen": "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
                "solution": ["Qb8+", "Nxb8", "Rd8#"],
                "claim": "mate_in_2",
                "hook": "White to move. Paul Morphy's classical queen deflection sacrifice",
                "body": (
                    "Black's king on e8 is pinned down.\n"
                    "Calculate the forced mate in 2.\n\n"
                    "❤ Qb8+   🔥 Rd8+   👏 Bxf7+\n"
                    "Answer reveals in 6 hours."
                ),
            },
        ]

        tg_traps_pool = [
            {
                "trap_name": "Blackburne-Shilling Gambit",
                "hook": "White grabbed the free pawn on e5. Seven moves later, checkmate arrived on f3",
                "body": (
                    "Greedy play in the opening gets punished fast in speed chess.\n"
                    "When Black plays 3...Nd4, White thinks: 'A free pawn with an f7 attack!'\n"
                    "Then came 4.Nxe5? Qg5! and White's king never survived past move 7.\n\n"
                    "The refutation: 4.Nxd4! exd4 5.O-O, leaving White with superior development and complete center control."
                ),
                "fen": "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
                "solution": ["Bxf7+"],
            },
            {
                "trap_name": "Stafford Gambit",
                "hook": "Why 2000-Elo players still fall for the Stafford Gambit in 3-minute blitz",
                "body": (
                    "Greedy opening captures without king development lead directly to devastating tactical refutations.\n"
                    "When White takes on e5 and holds material, Black's pieces unleash a devastating barrage.\n\n"
                    "Spot the master refutation: neutralize the dark-squared bishop early and castle immediately."
                ),
                "fen": "r1bBk2r/ppp2ppp/2p5/2b5/4n3/3P4/PPP2PPP/RN1QKB1R b KQkq - 0 7",
                "solution": ["Bxf2+", "Ke2", "Bg4#"],
            },
            {
                "trap_name": "Legal's Trap",
                "hook": "Black thought they won White's queen. Two moves later, checkmate landed on d5",
                "body": (
                    "The most famous minor-piece queen sacrifice in chess history.\n"
                    "When Black pins the knight with Bg4, White calculates: 5.Nxe5! Bxd1 6.Bxf7+ Ke7 7.Nd5#.\n\n"
                    "The lesson: Never capture an undefended queen without calculating forcing king checks first."
                ),
                "fen": "rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6",
                "solution": ["Bxf7+", "Ke7", "Nd5#"],
            },
            {
                "trap_name": "Fishing Pole Trap",
                "hook": "Never take the knight on g4 when the h-file opens against your castled king",
                "body": (
                    "The Fishing Pole trap catches players who play h3 automatically in the Ruy Lopez or Italian.\n"
                    "Black plays h5! After hxg4? hxg4, the open h-file and queen invasion on h4 force checkmate in 3.\n\n"
                    "The defense: Ignore the g4 bait or challenge Black's center immediately with d4."
                ),
                "fen": "r1bq1rk1/pppp1ppp/5n2/4p3/2B1P3/3P1N2/PPP2PPP/RN1Q1RK1 b - - 0 6",
                "solution": ["Ng4"],
            },
            {
                "trap_name": "Noah's Ark Trap",
                "hook": "Greedy bishop pushes in the Ruy Lopez get trapped on b3 every time",
                "body": (
                    "In the Spanish opening, White's light-squared bishop on b3 seems powerful.\n"
                    "Black plays a6, b5, and c4, locking the bishop in a wooden box with no escape.\n\n"
                    "The defense: White must preserve an escape route with a4 or c3 before pushing the d-pawn."
                ),
                "fen": "r1bqk2r/2ppbppp/p1n5/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 b kq - 0 7",
                "solution": ["d6"],
            },
            {
                "trap_name": "Elephant Gambit",
                "hook": "White grabs central space early. Black's bishop counter-strike flips the board",
                "body": (
                    "1.e4 e5 2.Nf3 d5!? Black sacrifices a central pawn to open diagonals for both bishops.\n"
                    "Unprepared players get suffocated before reaching move 10.\n\n"
                    "Review the complete refutation line inside the free Web3Chess Academy."
                ),
                "fen": "rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3",
                "solution": ["Nxe5"],
            },
            {
                "trap_name": "Halosar Trap",
                "hook": "The Blackmar-Diemer trap that punishes passive pawn captures in under 8 moves",
                "body": (
                    "White sacrifices the e-pawn for rapid open-file development.\n"
                    "When Black greedily grabs on d4, White's bishop sacrifice on f7 tears off the king's shield.\n\n"
                    "Speed chess rule: Lead in development is worth more than a single flank pawn in blitz."
                ),
                "fen": "rnbqk1nr/ppp1ppbp/6p1/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 4",
                "solution": ["e4"],
            },
        ]

        tg_evening_pool = [
            {
                "tactic_name": "Arabian Mate",
                "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
                "solution": ["Rh7#"],
                "claim": "mate_in_1",
                "hook": "White to move. The knight guards the escape squares. Find the mate",
                "body": (
                    "Black's king on h8 is locked down by White's knight on f6.\n"
                    "One rook move delivers instant checkmate.\n\n"
                    "❤ Rh7#   🔥 Ra8+   👏 Ne8\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Ladder Mate",
                "fen": "7k/1R6/8/8/8/8/8/R5K1 w - - 0 1",
                "solution": ["Ra8#"],
                "claim": "mate_in_1",
                "hook": "White to move. Two rooks seal every flight square on the back rank",
                "body": (
                    "Black's king on h8 is trapped behind the 7th-rank barrier.\n"
                    "Spot the 1-move ladder mate.\n\n"
                    "❤ Ra8#   🔥 Rb8+   👏 Kg2\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Damiano's Bishop Mate",
                "fen": "6k1/5ppp/8/8/8/8/1B3PPP/R5K1 w - - 0 1",
                "solution": ["Ra8#"],
                "claim": "mate_in_1",
                "hook": "White to move. The bishop on b2 snipes the flight square on f8",
                "body": (
                    "Black's king on g8 cannot step onto f8 because of the long diagonal.\n"
                    "Spot the 1-move checkmate.\n\n"
                    "❤ Ra8#   🔥 Rd1   👏 f4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Lolli's Mate",
                "fen": "5rk1/5p1p/5PpQ/8/8/8/5PPP/6K1 w - - 0 1",
                "solution": ["Qg7#"],
                "claim": "mate_in_1",
                "hook": "White to move. Pawn on f6 guards the decisive blow",
                "body": (
                    "Dark square invasion: Black cannot defend g7.\n"
                    "Execute the 1-move finish.\n\n"
                    "❤ Qg7#   🔥 Qh4   👏 g4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Anastasia's Mate",
                "fen": "5r2/4Nppk/8/8/8/4R3/5PPP/6K1 w - - 0 1",
                "solution": ["Rh3#"],
                "claim": "mate_in_1",
                "hook": "White to move. The knight on e7 locks down g8 and g6",
                "body": (
                    "Black's king on h7 is boxed against the edge.\n"
                    "One rook move finishes the corridor mate.\n\n"
                    "❤ Rh3#   🔥 Re4   👏 f4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Boden's Mate",
                "fen": "2kr1b1r/p2npppp/1pp5/8/5B2/2N5/PPP1BPPP/2KR3R w - - 0 1",
                "solution": ["Ba6#"],
                "claim": "mate_in_1",
                "hook": "White to move. Criss-crossing bishops slice the king's castle",
                "body": (
                    "The dark-square bishop holds the flight line.\n"
                    "Deliver the light-square bishop strike for instant checkmate.\n\n"
                    "❤ Ba6#   🔥 Bb5   👏 Rd4\n"
                    "Answer reveals in 6 hours."
                ),
            },
            {
                "tactic_name": "Epaulette Mate",
                "fen": "3rkr2/8/3Q4/8/8/8/5PPP/6K1 w - - 0 1",
                "solution": ["Qe6#"],
                "claim": "mate_in_1",
                "hook": "White to move. Flanked by two rooks, the king cannot move",
                "body": (
                    "Black's own rooks on d8 and f8 block any escape.\n"
                    "Spot the central queen mate in 1.\n\n"
                    "❤ Qe6#   🔥 Qd7+   👏 Qf6\n"
                    "Answer reveals in 6 hours."
                ),
            },
        ]

        def _pick_tg_unique(pool: List[Dict[str, Any]], seed_offset: int) -> Dict[str, Any]:
            start_idx = (d.toordinal() + seed_offset) % len(pool)
            for i in range(len(pool)):
                candidate = dict(pool[(start_idx + i) % len(pool)])
                if candidate["hook"].strip().lower() not in used_tg_hooks:
                    return candidate
            fallback = dict(pool[start_idx])
            fallback["hook"] = f"{fallback['hook']} ({date_badge})"
            return fallback

        # One builder per post format; `telegram.formats` in pipeline/config.json picks the format for each slot.
        from pipeline import library  # local: keeps the module's import block untouched
        history = library.history()

        def _tactics(slot_id: str) -> Dict[str, Any]:
            banked = library.pick_puzzle(d, slot_id, history)
            if banked:  # a never-used position from a real game, with copy that clears the repeat review
                post = self.copywriter.draft_interactive_academy_drill(
                    slot_id=slot_id, fen=banked["fen"], solution=banked["solution"], tactic_name=banked["tactic_name"],
                    claim=banked["claim"], hook=banked["hook"], body=banked["body"], reveal_text=banked["reveal_text"],
                )
                post["creative"].update(banked["creative"])
                post["chess"]["bank_id"] = banked["bank_id"]
                post["quiz"] = banked["quiz"]  # sent as a native Telegram quiz right after the puzzle image
                return post
            spec = _pick_tg_unique(tg_tactics_pool, 0)
            return self.copywriter.draft_interactive_academy_drill(
                slot_id=slot_id, fen=spec["fen"], solution=spec["solution"], tactic_name=spec["tactic_name"],
                claim=spec["claim"], hook=spec["hook"], body=spec["body"],
            )

        def _opening_trap(slot_id: str) -> Dict[str, Any]:
            spec = _pick_tg_unique(tg_traps_pool, 1)
            return self.copywriter.draft_opening_trap_telegram_post(
                slot_id=slot_id, trap_name=spec["trap_name"], hook=spec["hook"], body=spec["body"],
                fen=spec["fen"], solution=spec["solution"],
            )

        def _mystery_drop(slot_id: str) -> Dict[str, Any]:
            return self.copywriter.draft_mystery_box_drop(
                slot_id=slot_id, box_tier="Epic" if d.weekday() % 2 == 0 else "Legendary",
            )

        academy_topics = [
            ("Candidate Moves", "Stop looking for the best move before you calculate all forcing checks",
             "In 3-minute blitz, players jump at the first plausible recapture.\n\n"
             "Master players scan three things in under 2 seconds:\n"
             "1. Checks (every check must be calculated)\n"
             "2. Captures (every piece tension)\n"
             "3. Threats (forcing queen or rook moves)\n\n"
             "Review candidate calculation inside the free Web3Chess Academy."),
            ("Prophylaxis", "Ask what your opponent wants before you calculate your own attack",
             "In blitz scrambles, overlooked counter-threats often decide the position.\n\n"
             "Before committing an attacking piece, take 1 second to spot their best reply.\n\n"
             "Study prophylactic thinking inside the Web3Chess Academy."),
            ("Piece Activity", "An active knight in the center out-evaluates a passive rook on the rim",
             "Material count is deceptive in 3-minute blitz. Piece mobility wins games.\n\n"
             "Keep pieces pointing at the enemy king and control open outposts.\n\n"
             "Sharpen your piece activity in our free Academy."),
            ("Rook Endgames", "Activate your rook behind enemy passed pawns, never in front of them",
             "Tarrasch's classic rule holds true in 2026 digital blitz:\n\n"
             "A rook behind a passed pawn controls the entire promotion file.\n\n"
             "Master practical endgame technique in the Web3Chess Academy."),
        ]

        def _academy_lesson(slot_id: str) -> Dict[str, Any]:
            lesson = library.pick_lesson(d, slot_id, history)
            if lesson:  # the written lesson library; each lesson runs once per repeat window
                post = self.copywriter.draft_academy_lesson_telegram_post(
                    slot_id=slot_id, topic=lesson["topic"], hook=lesson["hook"], body=lesson["body"])
                post["creative"]["subhead"] = lesson["subhead"]
                post["creative"]["steps"] = lesson["steps"]
                history.append(post)  # a video slot that falls back to a lesson later today must not repeat this one
                return post
            topic, hook, body = academy_topics[d.weekday() % len(academy_topics)]
            return self.copywriter.draft_academy_lesson_telegram_post(slot_id=slot_id, topic=topic, hook=hook, body=body)

        def _friend_duel(slot_id: str) -> Dict[str, Any]:
            return self.copywriter.draft_viral_friend_duel(slot_id=slot_id)

        def _match_setup(slot_id: str) -> Dict[str, Any]:  # evergreen, factual match setup explainer
            return self.copywriter.draft_fomo_arena_alert(
                slot_id=slot_id, tournament_name="Competitive match setup", start_time_utc="18:00 UTC",
                minutes_remaining=15, wager_entry=5,
            )

        def _youtube_event(slot_id: str) -> Dict[str, Any]:
            # A real, currently viral chess video posted with Telegram's inline player (pipeline/videos.py). Every
            # fact comes from discovery or oEmbed; no invented timestamps, positions or lessons (2026-11-27).
            from pipeline import videos
            post = videos.draft(d, slot_id, history)
            if post:
                history.append(post)  # so the day's second video slot never picks the same video or game
                return post
            # Nothing verifiable right now (YouTube unreachable, or every candidate already posted): an Academy
            # lesson keeps the slot honest instead of a video post we cannot stand behind.
            return _academy_lesson(slot_id)

        def _brand_spotlight(slot_id: str) -> Dict[str, Any]:
            # One true product fact a week (pipeline/spotlight.py), drawn with the Studio's big-number or phone layout.
            from pipeline import spotlight
            fact = spotlight.pick(d, slot_id, history)
            if not fact:  # every fact ran inside the repeat window: a lesson keeps the slot useful
                return _academy_lesson(slot_id)
            post = spotlight.build_post(slot_id, fact)
            history.append(post)
            return post

        builders = {"tactics": _tactics, "opening_trap": _opening_trap, "mystery_drop": _mystery_drop,
                    "academy_lesson": _academy_lesson, "friend_duel": _friend_duel, "match_setup": _match_setup,
                    "youtube_event": _youtube_event, "brand_spotlight": _brand_spotlight}
        formats = telegram_formats(builders, day=d)
        posts = []
        for idx, (hhmm, fmt) in enumerate(zip(slots_utc, formats), start=1):
            post = builders[fmt](f"{d_str}-tg-{idx}")
            post["scheduled_at"] = f"{d_str}T{hhmm}:00Z"
            posts.append(post)

        from pipeline import ai_refill, hygiene  # local: keeps the module's import block untouched

        for p in posts:
            existing = queue.load(p["id"]) if queue.path_for(p["id"]).exists() else None
            if (existing and existing.get("status") not in SENT_OR_SENDING and existing.get("status") != "planned"
                    and not hygiene.in_current_plan(existing)):
                # The slot plan changed (time or format) since this draft was made: archive it and build the slot afresh.
                hygiene.archive(existing, "slot plan changed; rebuilt for the current plan")
                existing = None
            if (existing and existing.get("status") == "draft" and ai_refill.repeat_refusal(existing)
                    and existing.get("hook") != p.get("hook")
                    and existing.get("scheduled_at", "") > queue.iso(queue.utcnow())):  # a passed slot cannot ship
                # The CMO refused it as a repeat. The rebuilt post comes from the library, which never reuses a
                # position or hook, so archive the refused draft and stage the fresh one in its place.
                hygiene.archive(existing, "CMO refused it as a repeat; rebuilt from the content library")
                existing = None
            if existing and existing.get("status") != "planned":
                if render_images and existing.get("creative") and not (existing.get("render") or {}).get("ok"):
                    _render_and_gate(existing)
                    queue.save(existing)
                results.append({"id": p["id"], "category": existing.get("category"),
                                "scheduled_at": existing.get("scheduled_at"),
                                "qa_passed": (existing.get("qa") or {}).get("passed", False),
                                "render_ok": (existing.get("render") or {}).get("ok") if render_images else None,
                                "image": existing.get("image"), "preserved": True})
                continue
            qa_res = self.qa.inspect_telegram_post(p)
            if not qa_res["passed"]:
                raise RuntimeError(f"Post {p['id']} QA failed: {qa_res['issues']}")
            p["qa"] = {**qa_res, "checked_at": queue.iso(queue.utcnow())}
            p["status"] = "approved" if queue.CONFIG["mode"]["telegram"] == "auto" else "draft"

            if render_images:
                _render_and_gate(p)

            queue.save(p)
            results.append({
                "id": p["id"],
                "category": p["category"],
                "scheduled_at": p["scheduled_at"],
                "qa_passed": (p.get("qa") or {}).get("passed", False),
                "render_ok": (p.get("render") or {}).get("ok") if render_images else None,
                "image": p.get("image"),
            })

        return {
            "status": "success" if all(item["qa_passed"] for item in results) else "needs_attention",
            "date": d_str,
            "posts_created": len(results),
            "posts": results,
        }

    def generate_x_daily_batch(
        self,
        target_date: Optional[date] = None,
        render_images: bool = False,
    ) -> Dict[str, Any]:
        """Generate six distinct, QA-gated X drafts at configured three-hour slots."""
        d = target_date or self.plan_date
        d_str = d.isoformat()
        results: List[Dict[str, Any]] = []

        # Reserve recent committed/drafted hooks; abandoned old drafts do not exhaust the pool.
        used_hooks = set()
        for existing in queue.all_entries():
            if (existing.get("kind") == "x_post"
                    and (d - timedelta(days=7)).isoformat() <= existing.get("date", "") <= d_str
                    and existing.get("status") in {"draft", "approved", "publishing", "published"}):
                if existing.get("hook"):
                    used_hooks.add(DATE_BADGE.sub("", existing["hook"]).strip().lower())

        tactics_pool = [
            {
                "theme": "Ladder Mate",
                "fen": "7k/1R6/8/8/8/8/8/R5K1 w - - 0 1",
                "solution": ["Ra8#"],
                "claim": "mate_in_1",
                "hook": "White to move. Two rooks seal every flight square",
                "body": (
                    "Black's king on h8 is trapped behind the 7th-rank barrier.\n\n"
                    "Spot the 1-move finish ♟️"
                ),
                "reply": (
                    "Solution: 1. Ra8# (Ladder Mate).\n"
                    "One rook holds the 7th rank while the second delivers checkmate on the 8th.\n\n"
                    f"Practise this pattern in our free Academy:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "LADDER MATE\n*SEAL THE 8TH RANK*",
                "subhead": "White to move • Mate in 1",
            },
            {
                "theme": "Legal's Mate",
                "fen": "rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6",
                "solution": ["Bxf7+", "Ke7", "Nd5#"],
                "claim": "mate_in_2",
                "hook": "Black just grabbed White's queen on d1. Punish it in 2 moves",
                "body": (
                    "Taking the queen looks winning, but Black's king has only one flight square.\n\n"
                    "Spot the forced mate in 2 ♟️"
                ),
                "reply": (
                    "Solution: 1. Bxf7+ Ke7 2. Nd5# (Legal's Mate).\n"
                    "Three minor pieces weave an inescapable mating net in the center.\n\n"
                    f"Master opening traps in our free Academy:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "LEGAL'S MATE\n*QUEEN SACRIFICE*",
                "subhead": "White to move • Forced Mate in 2",
            },
            {
                "theme": "Opera Mate",
                "fen": "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
                "solution": ["Qb8+", "Nxb8", "Rd8#"],
                "claim": "mate_in_2",
                "hook": "Morphy's Opera House finish: White to move and mate in 2",
                "body": (
                    "Black's king on e8 is pinned down by the d1 rook and g5 bishop.\n\n"
                    "Find the queen sacrifice that forces mate ♟️"
                ),
                "reply": (
                    "Solution: 1. Qb8+! Nxb8 2. Rd8# (The Opera Mate).\n"
                    "The queen deflection drags the b8 knight away from defending d8.\n\n"
                    f"Study classical combinations at:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "OPERA MATE\n*DEFLECTION SAC*",
                "subhead": "White to move • Forced Mate in 2",
            },
            {
                "theme": "Philidor's Legacy",
                "fen": "5r1k/4N1pp/8/6N1/8/1Q6/8/6K1 w - - 0 1",
                "solution": ["Qg8+", "Rxg8", "Nf7#"],
                "claim": "mate_in_2",
                "hook": "White to move. Force Black's rook to build the smothered mate box",
                "body": (
                    "The g8 square is covered by both White's queen on b3 and knight on e7.\n\n"
                    "Calculate the 2-move finish ♟️"
                ),
                "reply": (
                    "Solution: 1. Qg8+! Rxg8 2. Nf7# (Philidor's Legacy).\n"
                    "Black's king cannot take on g8 because e7 guards it, forcing Rxg8.\n\n"
                    f"Train tactical vision at:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "PHILIDOR'S LEGACY\n*QUEEN SAC IN 2*",
                "subhead": "White to move • Forced Mate in 2",
            },
            {
                "theme": "Anastasia's Mate",
                "fen": "5r2/4Nppk/8/8/8/4R3/5PPP/6K1 w - - 0 1",
                "solution": ["Rh3#"],
                "claim": "mate_in_1",
                "hook": "White to move. The knight on e7 seals g8 and g6",
                "body": (
                    "Black's own f7 pawn blocks the king while the knight locks the escape squares.\n\n"
                    "Find the 1-move checkmate ♟️"
                ),
                "reply": (
                    "Solution: 1. Rh3# (Anastasia's Mate).\n"
                    "The knight on e7 and rook on the h-file form a lethal vertical corridor.\n\n"
                    f"Practise blitz finishes at:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "ANASTASIA'S MATE\n*H-FILE CORRIDOR*",
                "subhead": "White to move • Mate in 1",
            },
            {
                "theme": "Boden's Mate",
                "fen": "2kr1b1r/p2npppp/1pp5/8/5B2/2N5/PPP1BPPP/2KR3R w - - 0 1",
                "solution": ["Ba6#"],
                "claim": "mate_in_1",
                "hook": "White to move. Criss-cross bishops slice the queenside castle",
                "body": (
                    "The f4 bishop controls b8 and d6. One diagonal strike ends the game.\n\n"
                    "Spot the winning bishop move ♟️"
                ),
                "reply": (
                    "Solution: 1. Ba6# (Boden's Mate).\n"
                    "Two crisscrossing bishops lock down every queenside escape square.\n\n"
                    f"Sharpen your pattern recognition at:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "BODEN'S MATE\n*TWO BISHOPS NET*",
                "subhead": "White to move • Mate in 1",
            },
            {
                "theme": "Epaulette Mate",
                "fen": "3rkr2/8/3Q4/8/8/8/5PPP/6K1 w - - 0 1",
                "solution": ["Qe6#"],
                "claim": "mate_in_1",
                "hook": "White to move. Black's rooks on d8 and f8 trap their own king",
                "body": (
                    "The king on e8 is flanked by two friendly rooks blocking sideways flight.\n\n"
                    "Find the queen mate in 1 ♟️"
                ),
                "reply": (
                    "Solution: 1. Qe6# (Epaulette Mate).\n"
                    "The queen covers d7, e7, and f7 while Black's rooks block d8 and f8.\n\n"
                    f"Explore mating motifs in our free Academy:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "EPAULETTE MATE\n*TRAPPED BY ROOKS*",
                "subhead": "White to move • Mate in 1",
            },
            {
                "theme": "Lolli's Mate",
                "fen": "5rk1/5p1p/5PpQ/8/8/8/5PPP/6K1 w - - 0 1",
                "solution": ["Qg7#"],
                "claim": "mate_in_1",
                "hook": "White to move. An advanced f6 pawn turns g7 into checkmate",
                "body": (
                    "Dark-square holes around a castled king are fatal once the queen enters.\n\n"
                    "Deliver the 1-move finish ♟️"
                ),
                "reply": (
                    "Solution: 1. Qg7# (Lolli's Mate).\n"
                    "The pawn on f6 defends the queen at point-blank range.\n\n"
                    f"Train dark-square attacks at:\nhttps://{self.primary_domain}/academy"
                ),
                "headline": "LOLLI'S MATE\n*DARK SQUARE STRIKE*",
                "subhead": "White to move • Mate in 1",
            },
        ]

        culture_pool = [
            {
                "category": "Chess Culture",
                "hook": "You premoved a recapture. Your opponent played an in-between check",
                "body": (
                    "The masters call it Zwischenzug.\n\n"
                    "In blitz, automatic recaptures fail when a forcing check changes the move order."
                ),
                "reply": (
                    "Before snatching a piece back, always ask: do they have a forcing check first?\n\n"
                    f"Test your blitz reflexes inside Telegram:\n{brand.TG_APP}"
                ),
            },
            {
                "category": "Psychology",
                "hook": "Save clock time early so the sharp position gets your attention",
                "body": (
                    "A long think in a familiar opening leaves less time for the first new position.\n\n"
                    "Move by principle early, then spend time where the board changes."
                ),
                "reply": (
                    "Time on the digital clock is a physical piece on the board.\n\n"
                    f"Play a 3+0 game inside Telegram:\n{brand.TG_APP}"
                ),
                "headline": "THE 6-SECOND TILT\n*ADRENALINE OVERLOAD*",
                "subhead": "Why tunnel vision breaks calculation",
            },
            {
                "category": "Chess Debate",
                "hook": "Endgame technique beats opening memory under a 3-minute clock",
                "body": (
                    "Opening memory expires as soon as the position leaves your notes.\n\n"
                    "Endgame patterns still help when the clock is low and the board is simplified."
                ),
                "reply": (
                    "Do you study openings or endgame patterns more for blitz?\n\n"
                    f"Sharpen your practical conversion at:\nhttps://{self.primary_domain}/academy"
                ),
            },
            {
                "category": "Engineering",
                "hook": "Why the server, not the browser, owns the match clock",
                "body": (
                    "A browser can pause or reconnect. The server keeps the authoritative match state and validates each move.\n\n"
                    "That makes reconnect and timing behavior easier to audit."
                ),
                "reply": (
                    "Read our engineering breakdown and test the real-time board:\n"
                    f"https://{self.primary_domain}/blog"
                ),
            },
            {
                "category": "Tactical Matrix",
                "hook": "Checks. Captures. Threats. The 2-second scan that stops blunders",
                "body": (
                    "Before committing to a move, check your opponent's forcing replies.\n\n"
                    "Look for checks, captures, and threats on both sides."
                ),
                "reply": (
                    "Drill candidate move selection in the free Web3Chess Academy:\n"
                    f"https://{self.primary_domain}/academy"
                ),
            },
            {
                "category": "Chess Culture",
                "hook": "Up +5.0 on the eval bar with 3 seconds left on the clock",
                "body": (
                    "In sudden-death blitz, a complex win is harder than a simple draw.\n\n"
                    "When the clock turns red, trade queens and simplify."
                ),
                "reply": (
                    "Can you hold your nerve under the 10-second countdown?\n\n"
                    f"Launch a 3-minute match in Telegram:\n{brand.TG_APP}"
                ),
            },
        ]

        arena_pool = [
            {
                "category": "Product",
                "hook": "Choose the match setup before Web3Chess starts matching",
                "body": (
                    "Select the wager and time control, then confirm the options shown in the matching flow.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
                "reply": (
                    "Open the Mini App and review the match setup:\n"
                    f"{brand.TG_ARENA}"
                ),
            },
            {
                "category": "Product",
                "hook": "Read the payout preview before you start a USDT match",
                "body": (
                    "The match setup shows the selected stake and winner payout before play begins.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
                "reply": (
                    "Review our transparent match rules and fair-play architecture:\n"
                    f"https://{self.primary_domain}/wagers"
                ),
            },
            {
                "category": "Product",
                "hook": "A faster match still needs a deliberate setup",
                "body": (
                    "Check the time control, stake, and displayed payout before entering matching.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
                "reply": (
                    "Review the match rules before opening the Arena:\n"
                    f"{brand.TG_ARENA}"
                ),
            },
            {
                "category": "Product",
                "hook": "From match setup to the board in one Mini App flow",
                "body": (
                    "Choose the options, enter matching, and keep the selected terms visible before play.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
                "reply": (
                    "Open Free Coach practice or review the competitive match setup:\n"
                    f"{brand.TG_APP}"
                ),
            },
            {
                "category": "Product",
                "hook": "What to check before tapping Start Game",
                "body": (
                    "Confirm the wager, time control, and displayed winner payout in the setup modal.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
                "reply": (
                    "Step onto the board inside Telegram:\n"
                    f"{brand.TG_ARENA}"
                ),
            },
            {
                "category": "Product",
                "hook": "Fair play starts with server-validated legal moves",
                "body": (
                    "The game service validates legal moves and keeps the authoritative match state.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
                "reply": (
                    "Read how we protect competitive integrity at:\n"
                    f"https://{self.primary_domain}/wagers"
                ),
                "tag": "Fair play",
                "headline": "LEGAL MOVES\n*SERVER CHECKED*",
                "subhead": "Authoritative match state",
                "steps": [
                    "Server receives the move",
                    "Legal move is validated",
                    "Match state updates",
                ],
            },
        ]

        def _pick_unique(pool: List[Dict[str, Any]], seed_offset: int) -> Optional[Dict[str, Any]]:
            start_idx = (d.toordinal() + seed_offset) % len(pool)
            for i in range(len(pool)):
                candidate = dict(pool[(start_idx + i) % len(pool)])
                if candidate["hook"].strip().lower() not in used_hooks:
                    return candidate
            # Leave exhausted slots for the editorial desk instead of disguising repeats.
            return None

        slots = queue.CONFIG["x"]["slots_utc"]
        families = ("tactics", "culture", "arena", "culture", "tactics", "arena")
        pools = {"tactics": tactics_pool, "culture": culture_pool, "arena": arena_pool}
        for idx, (hhmm, family) in enumerate(zip(slots, families), start=1):
            post_id = f"{d_str}-x-{idx}"
            if queue.path_for(post_id).exists() and queue.load(post_id).get("status") != "planned":
                existing = queue.load(post_id)
                if render_images and existing.get("creative") and not (existing.get("render") or {}).get("ok"):
                    _render_and_gate(existing)
                    queue.save(existing)
                results.append({"id": post_id, "pillar": existing.get("category"),
                                "scheduled_at": existing.get("scheduled_at"), "qa_passed": (existing.get("qa") or {}).get("passed", False),
                                "render_ok": (existing.get("render") or {}).get("ok") if render_images else None,
                                "image": existing.get("image"), "preserved": True})
                continue
            spec = _pick_unique(pools[family], idx)
            if spec is None:
                results.append({"id": post_id, "qa_passed": False, "reason": "fresh editorial copy needed"})
                continue
            used_hooks.add(spec["hook"].strip().lower())
            kwargs = {"slot_id": post_id, "category": "Tactics" if family == "tactics" else spec["category"],
                      "hook": spec["hook"], "body": spec["body"], "docked_reply_text": spec["reply"], "size": "square"}
            if family == "tactics":
                kwargs.update(fen=spec["fen"], solution=spec["solution"], claim=spec["claim"])
            post = self.copywriter.draft_x_single_post(**kwargs)
            if spec.get("headline"):
                post["creative"]["headline"] = spec["headline"]
            if spec.get("subhead"):
                post["creative"]["subhead"] = spec["subhead"]
            if spec.get("tag"):
                post["creative"]["tag"] = spec["tag"]
            if spec.get("steps"):
                post["creative"]["steps"] = spec["steps"]
            post["scheduled_at"] = f"{d_str}T{hhmm}:00Z"
            qa_res = self.qa.inspect_x_post(post)
            if not qa_res["passed"]:
                raise RuntimeError(f"X-{idx} QA failed: {qa_res['issues']}")
            post["qa"] = {**qa_res, "checked_at": queue.iso(queue.utcnow())}
            post["status"] = "approved" if queue.CONFIG["mode"]["x"] == "auto" else "draft"
            if render_images:
                _render_and_gate(post)
            queue.save(post)
            results.append({"id": post_id, "pillar": post["category"], "scheduled_at": post["scheduled_at"],
                            "qa_passed": (post.get("qa") or {}).get("passed", False),
                            "render_ok": (post.get("render") or {}).get("ok") if render_images else None,
                            "image": post.get("image")})

        return {
            "status": "success" if all(item["qa_passed"] for item in results) else "needs_attention",
            "date": d_str,
            "posts_created": len(results),
            "posts": results,
        }

    def create_flagship_x_thread(self, target_date: Optional[date] = None) -> Dict[str, Any]:
        """Creates, validates, and queues the flagship 5-tweet viral manifesto thread on X."""
        d = target_date or self.plan_date
        d_str = d.isoformat()
        thread_id = f"{d_str}-x-thread-flagship"

        thread = self.copywriter.draft_x_thread(
            thread_id=thread_id,
            topic="How a Telegram chess match moves from setup to the board",
            category="Product",
            hook_tweet_text=(
                "A good chess flow makes the important choices visible before the clock starts.\n\n"
                "Here is how Web3Chess moves from match setup to the board inside Telegram: 🧵"
            ),
            body_tweets=[
                (
                    "First, choose how to play and review the time control.\n\n"
                    "The selected match options remain visible before matching."
                ),
                (
                    "Next, matching finds an opponent and carries the selected options into the game.\n\n"
                    "The server keeps the authoritative match state and validates each legal move."
                ),
                (
                    "Before starting a USDT match, read the rules and confirm every number shown in the setup.\n\n"
                    "USDT matches: adults (18+) only. You can lose your stake."
                ),
            ],
            cta_tweet_text=(
                "Whether you want free daily grandmaster tactical drills or competitive blitz matches, the board is waiting.\n\n"
                "Play free on web or launch inside Telegram in one tap:"
            ),
            cta_link_url=f"https://{self.primary_domain}",
        )

        qa_res = self.qa.inspect_x_thread(thread)
        if not qa_res["passed"]:
            raise RuntimeError(f"X Thread QA failed: {qa_res['issues']}")

        thread["qa"] = {**qa_res, "checked_at": queue.iso(queue.utcnow())}
        _settle(thread, "x")
        queue.save(thread)

        return {
            "status": "success",
            "thread_id": thread_id,
            "tweets_count": len(thread["tweets"]),
            "qa_passed": True,
            "thread": thread,
        }

    def generate_x_reply_sniper_kit(self) -> Dict[str, Any]:
        """Generates high-leverage comment scripts for top chess & TON ecosystem accounts."""
        targets = [
            {
                "account": "Hikaru Nakamura",
                "handle": "@Hikaru",
                "context": "Post-match blitz review or stream recap",
                "comment": (
                    "When the clock drops below five seconds, simple forcing moves become easier to execute than a complex advantage. "
                    "Checks, captures, and safe king moves deserve the first scan."
                ),
            },
            {
                "account": "GothamChess (Levy Rozman)",
                "handle": "@GothamChess",
                "context": "Blunder recap or 'guess the elo' post",
                "comment": (
                    "The most dangerous illusion in amateur blitz is thinking you are attacking when your king has no luft. "
                    "Back-rank checkmates never happen because of bad luck; they happen because players forget air."
                ),
            },
            {
                "account": "TON Blockchain",
                "handle": "@ton_blockchain",
                "context": "Telegram Mini Apps or Web3 gaming announcement",
                "comment": (
                    "Telegram Mini Apps can shorten the route from a shared challenge to a playable board. "
                    "The product question is whether setup, matching, and reconnect behavior stay clear on mobile."
                ),
            },
            {
                "account": "Magnus Carlsen",
                "handle": "@MagnusCarlsen",
                "context": "Speed chess or freestyle chess discussion",
                "comment": (
                    "Intuition in time scrambles is just pattern recognition compressed into subconscious reflex. "
                    "The clock tests instinct more than raw calculation."
                ),
            },
        ]

        kit = []
        for t in targets:
            item = self.copywriter.draft_x_reply_sniper(
                target_account=t["account"],
                target_handle=t["handle"],
                trigger_context=t["context"],
                sniper_comment=t["comment"],
            )
            kit.append(item)

        return {
            "status": "success",
            "sniper_targets_count": len(kit),
            "targets": kit,
        }

    def generate_player_spotlight_batch(
        self,
        target_date: Optional[date] = None,
        player_name: str = "@grandmaestro",
        streak_count: int = 9,
        rating_gain: int = 65,
        winnings_usdt: float = 190.0,
        fen: Optional[str] = None,
        solution: Optional[List[str]] = None,
        time_control: str = "3+0 Blitz",
        verified_source_url: Optional[str] = None,
        render_images: bool = True,
    ) -> Dict[str, Any]:
        """Generates, QA-gates, renders creatives, and queues a multi-platform Player Spotlight campaign."""
        if not verified_source_url:
            raise ValueError("verified_source_url is required for player spotlight campaigns")
        d = target_date or self.plan_date
        d_str = d.isoformat()
        clean_fen = fen or "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1"
        clean_sol = solution or ["Ra8#"]

        # 1. Telegram Spotlight Post
        tg_slot = f"{d_str}-tg-spotlight"
        tg_post = self.copywriter.draft_player_spotlight_post(
            slot_id=tg_slot,
            player_name=player_name,
            streak_count=streak_count,
            rating_gain=rating_gain,
            winnings_usdt=winnings_usdt,
            fen=clean_fen,
            solution=clean_sol,
            time_control=time_control,
            platform="telegram",
            verified_source_url=verified_source_url,
        )
        tg_qa = self.qa.inspect_telegram_post(tg_post)
        if not tg_qa["passed"]:
            raise RuntimeError(f"Telegram Spotlight QA failed: {tg_qa['issues']}")
        tg_post["qa"] = {**tg_qa, "checked_at": queue.iso(queue.utcnow())}
        tg_post["status"] = "approved"

        if render_images:
            renderer.render(tg_post)
        queue.save(tg_post)

        # 2. X Spotlight Post
        x_slot = f"{d_str}-x-spotlight"
        x_post = self.copywriter.draft_player_spotlight_post(
            slot_id=x_slot,
            player_name=player_name,
            streak_count=streak_count,
            rating_gain=rating_gain,
            winnings_usdt=winnings_usdt,
            fen=clean_fen,
            solution=clean_sol,
            time_control=time_control,
            platform="x",
            verified_source_url=verified_source_url,
        )
        x_qa = self.qa.inspect_x_post(x_post)
        if not x_qa["passed"]:
            raise RuntimeError(f"X Spotlight QA failed: {x_qa['issues']}")
        x_post["qa"] = {**x_qa, "checked_at": queue.iso(queue.utcnow())}
        x_post["status"] = "approved"

        if render_images:
            renderer.render(x_post)
        queue.save(x_post)

        return {
            "status": "success",
            "campaign": "Player Spotlight",
            "player": player_name,
            "streak": streak_count,
            "rating_gain": rating_gain,
            "telegram_post_id": tg_slot,
            "x_post_id": x_slot,
        }

    def generate_viral_showcase_batch(
        self,
        target_date: Optional[date] = None,
        render_images: bool = True,
    ) -> Dict[str, Any]:
        """Generates, QA-gates, renders, and stages 4 cutting-edge viral engagement formats.

        1. Guess The ELO / Blunder Roast (Kramnik 2006 blindspot)
        2. 3-Second Scramble Instinct Test (Morphy Opera sacrifice)
        3. Contrarian Anti-Tap Manifesto (Ideological debate)
        4. Group Chat 1v1 PvP Challenge (Direct Telegram challenge loop)
        """
        d = target_date or self.plan_date
        d_str = d.isoformat()
        posts: List[Dict[str, Any]] = []

        # 1. Guess the Elo: Kramnik Blunder Mate
        p1 = self.copywriter.draft_guess_the_elo_post(
            slot_id=f"{d_str}-x-viral-guess-elo",
            fen="5N1k/6p1/7p/4P3/pp2Q3/4q3/1P4PP/2b4K w - - 1 35",
            move_played="Qh7#",
            options=["900 Blitz Hallucination", "1600 Time-Scramble Tilt", "2780 World Champion Blindspot"],
            actual_rating_context="Vladimir Kramnik vs Deep Fritz (2006). A 2780-rated World Champion overlooked mate in 1 in a drawn endgame.",
        )
        p1["scheduled_at"] = f"{d_str}T04:00:00Z"

        # 2. 3-Second Scramble Instinct Dilemma
        p2 = self.copywriter.draft_scramble_instinct_post(
            slot_id=f"{d_str}-x-viral-scramble",
            fen="4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
            seconds_left=3,
            solution=["Qb8+", "Nxb8", "Rd8#"],
            claim="mate_in_2",
        )
        p2["scheduled_at"] = f"{d_str}T10:00:00Z"

        # 3. Contrarian Manifesto
        p3 = self.copywriter.draft_contrarian_manifesto_post(
            slot_id=f"{d_str}-x-viral-manifesto",
            hook="Tap-to-earn was an illusion. 100M clicked coins for dust",
            body=(
                "The next wave of Web3 is intellectual speed chess.\n\n"
                "Rating cannot be bought. Every win is calculated under a 3-minute clock."
            ),
        )
        p3["scheduled_at"] = f"{d_str}T14:00:00Z"

        # 4. Group Chat 1v1 PvP Challenge
        p4 = self.copywriter.draft_group_pvp_challenge_post(
            slot_id=f"{d_str}-x-viral-group-duel",
            fen="7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
            solution=["Rh7#"],
            claim="mate_in_1",
        )
        p4["scheduled_at"] = f"{d_str}T18:00:00Z"

        results = []
        for p in [p1, p2, p3, p4]:
            qa_res = self.qa.inspect_x_post(p)
            if not qa_res["passed"]:
                raise RuntimeError(f"Viral showcase post {p['id']} QA failed: {qa_res['issues']}")
            p["qa"] = {**qa_res, "checked_at": queue.iso(queue.utcnow())}
            p["status"] = "approved"
            if render_images:
                renderer.render(p)
            queue.save(p)
            results.append({
                "id": p["id"],
                "hook": p["hook"],
                "category": p["category"],
                "qa_passed": True,
                "image": p.get("image"),
            })

        return {
            "status": "success",
            "campaign": "Viral Engagement Showcase",
            "date": d_str,
            "posts_created": len(results),
            "posts": results,
        }

    def draft_rag_grounded_articles(
        self,
        target_date: Optional[date] = None,
        stage_to_blog: bool = False,
    ) -> Dict[str, Any]:
        """CMO RAG-grounded editorial builder: uses the 150 audited organic keywords (EN/RU/ES) and KnowledgeBaseRAG
        to produce viral, informative articles about the Web3Chess project and the global chess industry."""
        d = target_date or self.plan_date
        d_str = d.isoformat()

        project_brief = self.cmo.get_rag_article_brief(
            "Telegram chess Mini App server validated clock play chess with friends",
            category="Product",
            language="en",
        )
        industry_brief = self.cmo.get_rag_article_brief(
            "FIDE World Chess Championship Speed Chess Championship tactical analysis blitz",
            category="Chess News",
            language="en",
        )

        specs = [
            {
                "slot": 1,
                "slug": "telegram-chess-mini-app-server-authoritative-speed-chess",
                "title": "Play Chess on Telegram: How Server-Authoritative Mini Apps Work",
                "subtitle": "Zero app downloads, 1-tap friend duel links, and monotonic server clocks inside Telegram.",
                "excerpt": "See how Web3Chess turns any Telegram chat into a server-validated speed chess board with Free Coach practice, 100 Academy levels, and transparent match rules.",
                "category": "Product",
                "reading_time": "5 min read",
                "cta_href": "/play",
                "cta_label": "Launch Web3Chess in Telegram",
                "rag_brief": project_brief,
                "takeaways": [
                    "Players launch 3-minute blitz or rapid games directly inside Telegram via Bot API 8.0 fullscreen mode without installing a separate mobile app.",
                    "The FastAPI and Socket.IO backend keeps the authoritative match state, validates every legal move on the server, and prevents client-side clock manipulation.",
                    "Free Coach AI practice and the 100-level Academy let players train tactics, opening traps, and endgames at zero cost.",
                    "Completing the first three qualifying practice games unlocks the Home Mystery Box reward with no deposit or stake required.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "Across English, Russian, and Spanish search markets—from 'play chess on Telegram' to 'шахматы в телеграме с другом' and 'jugar ajedrez en Telegram'—players ask the same practical question: how do you challenge a friend in chat without forcing them through an app store download or account registration wall? Web3Chess solves that friction by bringing a full speed-chess board directly into Telegram."
                    },
                    {
                        "type": "heading",
                        "text": "Why the Server, Not the Browser, Owns the Board and Clock"
                    },
                    {
                        "type": "paragraph",
                        "text": "Mobile messaging apps experience frequent network handoffs between Wi-Fi and cellular connections. In basic client-side games, a browser tab pause or brief disconnect can distort the clock or desynchronize move order. In Web3Chess, the FastAPI and Socket.IO game server holds the single source of truth. Every move is checked for legality on the server before the board state advances, and monotonic server timestamps govern both players' clocks."
                    },
                    {
                        "type": "paragraph",
                        "text": "When a player switches between Telegram chats or briefly locks their phone screen, the client reconnects seamlessly using session resumption tokens. The server detects the reconnect, transmits the exact board position and remaining clock seconds down to the millisecond, and resumes the match without dropping moves or leaving either player stranded in a frozen state."
                    },
                    {
                        "type": "paragraph",
                        "text": "This server-authoritative architecture also underpins competitive integrity. Because move validation occurs in the backend engine, malicious clients cannot execute illegal piece teleportation, capture shielded pieces, or manipulate local timers. Match moves are permanently committed in sequence, creating a deterministic record that can be reviewed move by move in post-game analysis."
                    },
                    {
                        "type": "chess_position",
                        "fen": "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
                        "caption": "White to move. Even in a 1-second scramble inside Telegram, server-validated legal moves ensure 1.Nf7# registers cleanly."
                    },
                    {
                        "type": "heading",
                        "text": "From Free Coach Practice to 1-Tap Group Chat Duels"
                    },
                    {
                        "type": "paragraph",
                        "text": "New players do not need a stake or wallet connection to play. Opening the Mini App gives immediate access to Free Coach AI practice across adjustable strength tiers and the structured Web3Chess Academy, where players drill smothered mates, Arabian mates, zwischenzugs, and opening trap refutations. Finishing the first three qualifying practice games fills the Home challenge meter and opens an in-app Mystery Box containing XP, a 24-hour XP boost, or a gold profile border."
                    },
                    {
                        "type": "paragraph",
                        "text": "This practice-first architecture gives beginners and club players a zero-risk sandbox to warm up before competing. Whether you are analyzing a sharp Sicilian Defense variation or testing your endgame conversion in a king-and-pawn race, the AI engine evaluates your moves in real time with tactical hints and instant post-game accuracy breakdowns."
                    },
                    {
                        "type": "paragraph",
                        "text": "The Academy curriculum is divided into progressive tiers that teach foundational geometry before complex tactical combinations. Beginners start by mastering back-rank weakness, pins, and skewers before progressing to knight forks, pawn breakthroughs, and complex clearance sacrifices. Each solved puzzle reinforces pattern recognition so players spot winning lines automatically under time pressure."
                    },
                    {
                        "type": "list",
                        "items": [
                            "1-Tap Friend Invites: Share a direct match link in any Telegram DM or group chat to settle chess debates on a 3+0 board.",
                            "Multilingual Global Reach: Built for speed-chess communities across English, Russian, and Spanish-speaking Telegram channels.",
                            "Transparent Adult Match Setup: Eligible adults (18+) who choose optional USDT matches see the stake, time control, and 95% winner payout split before matching begins."
                        ]
                    },
                    {
                        "type": "paragraph",
                        "text": "When players opt into competitive arena matches, the setup screen displays every parameter up front. In a decided match, 95% of the pot goes to the winner, 3% supports platform operations, and 2% funds the referral pool. USDT matches are for adults (18+) where permitted. You can lose your stake."
                    },
                    {
                        "type": "callout",
                        "text": "From chat challenge to the first move in seconds: open Web3Chess in Telegram, verify your time control, and let the board decide."
                    }
                ],
            },
            {
                "slot": 2,
                "slug": "speed-chess-industry-2026-world-championship-tactics-and-time-scrambles",
                "title": "The 2026 Speed Chess Boom: World Championship Tactics & Clock Discipline",
                "subtitle": "How FIDE World Championship tiebreaks, Total Chess, and viral YouTube breakdowns reshaped amateur blitz.",
                "excerpt": "Explore how the 2026 chess calendar—from FIDE World Championship clashes and Total Chess Armageddon to Speed Chess Championship scrambles—teaches practical blitz survival.",
                "category": "Chess News",
                "reading_time": "5 min read",
                "cta_href": "/academy",
                "cta_label": "Train World-Title Tactics in Academy",
                "rag_brief": industry_brief,
                "takeaways": [
                    "Modern championship chess is increasingly decided in rapid, blitz, and Armageddon tiebreaks where clock management equals material.",
                    "Viral YouTube breakdowns from GothamChess, GMHikaru, ChessBase India, Agadmator, and Rey Enigma turn Grandmaster blunders into repeatable amateur lessons.",
                    "Scanning checks, captures, and threats before any automatic recapture eliminates the most common blitz blunder.",
                    "Pairing tournament spectacle with interactive board verification turns passive video watching into measurable rating gains.",
                ],
                "content": [
                    {
                        "type": "paragraph",
                        "text": "The global chess industry in 2026 has shifted decisively toward high-tempo formats. Across the FIDE World Championship cycle, the Total Chess Pilot finals featuring Alireza Firouzja and Anish Giri, Magnus Carlsen's Armageddon comebacks, and the Speed Chess Championship (SCC), classical draws frequently give way to 3-minute blitz and sudden-death tiebreaks. Millions of viewers follow these moments within minutes on YouTube and Telegram, dissecting every tactical blunder and brilliant defensive resource."
                    },
                    {
                        "type": "heading",
                        "text": "What Grandmaster Time Scrambles Teach Club Players"
                    },
                    {
                        "type": "paragraph",
                        "text": "Watching a super-grandmaster navigate fifteen seconds on the digital clock reveals a clear pattern: elite players do not calculate ten-move quiet variations when the clock turns red. Instead, they rely on forcing geometric motifs—back-rank deflections, sixth-rank knight outposts, and intermediate checks (Zwischenzug) that punish automatic premoves."
                    },
                    {
                        "type": "paragraph",
                        "text": "Under extreme time pressure, psychology and instinct take precedence over deep calculation. Grandmasters keep candidate moves narrow and force their opponent to solve concrete problems on every turn. By constantly posing threats that require accurate single-reply defense, the attacker forces the defender to spend precious tenths of a second verifying king safety, ultimately triggering the decisive tactical slip."
                    },
                    {
                        "type": "chess_position",
                        "fen": "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16",
                        "caption": "White to move and mate in two. The deflection sacrifice 1.Qb8+! Nxb8 2.Rd8# remains the blueprint for back-rank finishes under time pressure."
                    },
                    {
                        "type": "heading",
                        "text": "The Psychology of Time Pressure and Clock Asymmetry"
                    },
                    {
                        "type": "paragraph",
                        "text": "When the clock drops below thirty seconds, players frequently experience tunnel vision. Instead of scanning all active enemy pieces, attention narrows to the local skirmish around the king. High-level blitz competitors exploit this psychological asymmetry by creating distractions on the opposite wing. Sacrificing a minor piece to blow open the enemy castled shelter immediately shifts cognitive load onto the defender, who must confirm every king escape under severe time scarcity."
                    },
                    {
                        "type": "heading",
                        "text": "Turning Viral Chess Videos into Active Calculation"
                    },
                    {
                        "type": "paragraph",
                        "text": "A common trap for improving players across English, Russian ('чемпионат мира по шахматам ФИДЕ разбор партий'), and Spanish ('análisis del Campeonato Mundial de Ajedrez FIDE') communities is consuming hours of tournament recaps without setting up a single position. Passive entertainment feels like study, but pattern recognition only sticks when you calculate candidate moves yourself before seeing the engine evaluation."
                    },
                    {
                        "type": "paragraph",
                        "text": "Top chess content creators often emphasize the beauty of combinations, but the real secret to rating gains lies in deliberate practice. When you pause the video at each turning point, physically or digitally play through alternative refutations, and understand why secondary defenses fail, your subconscious mind begins recognizing those exact geometric triggers during live 3-minute blitz duels."
                    },
                    {
                        "type": "list",
                        "items": [
                            "Pause on the critical swing move: before the creator shows the winning combination, list every legal check on the board.",
                            "Count the enemy king's flight squares: cornered kings behind friendly rooks or pawns are prime targets for smothered and Arabian mates.",
                            "Replay the refutation in the Web3Chess Academy: test the exact tactical motif against Free Coach AI until the geometry becomes automatic."
                        ]
                    },
                    {
                        "type": "paragraph",
                        "text": "That bridge between chess culture and active play powers the Web3Chess Content Engine: every major YouTube event spotlight pairs the tournament story with a verified, playable tactical diagram and a one-tap link into the Academy. Players transition from passive spectators into active solvers who test variations, compare move evaluations, and sharpen their instincts for their next online blitz match."
                    },
                    {
                        "type": "callout",
                        "text": "Spectators watch the clock run out; tacticians spot the forcing check two moves earlier."
                    }
                ],
            },
        ]

        created_articles = []
        for s in specs:
            slot_id = f"{d_str}-art-rag-{s['slot']}"
            doc = self.copywriter.draft_seo_blog_article(
                slug=s["slug"],
                title=s["title"],
                subtitle=s["subtitle"],
                excerpt=s["excerpt"],
                category=s["category"],
                takeaways=s["takeaways"],
                content_blocks=s["content"],
                reading_time=s["reading_time"],
                cta_href=s["cta_href"],
                cta_label=s["cta_label"],
            )
            doc["rag_keywords"] = s["rag_brief"]["organic_keywords"]
            if s["rag_brief"].get("related_slugs"):
                valid_related = [slug for slug in s["rag_brief"]["related_slugs"] if slug != s["slug"]]
                if valid_related:
                    doc["relatedSlugs"] = valid_related[:2]

            qa_res = self.qa.inspect_blog_article(doc)
            if not qa_res["passed"]:
                raise RuntimeError(f"RAG Article {s['slug']} QA failed: {qa_res['issues']}")

            entry = {
                "id": slot_id,
                "kind": "article",
                "date": d_str,
                "slot": s["slot"],
                "category": s["category"],
                "scheduled_at": f"{d_str}T05:00:00Z",
                "status": "approved",
                "approved_by": "agent:cmo",
                "article": doc,
                "rag_brief": s["rag_brief"],
                "qa": {**qa_res, "checked_at": queue.iso(queue.utcnow())},
            }
            queue.save(entry)
            staged_path = None
            if stage_to_blog:
                stage_res = self.publisher.stage_article_to_blog(entry)
                staged_path = stage_res.get("staged_path")
            created_articles.append({
                "id": slot_id,
                "slug": s["slug"],
                "title": s["title"],
                "category": s["category"],
                "rag_keywords": s["rag_brief"]["organic_keywords"],
                "staged_path": staged_path,
            })

        return {
            "status": "success",
            "date": d_str,
            "articles_created": len(created_articles),
            "articles": created_articles,
        }



