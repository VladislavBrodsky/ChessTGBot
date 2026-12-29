"""SMM & Copywriter Agent.

Produces high-converting Telegram channel broadcasts and comprehensive SEO blog articles
tailored for web3chess.online. Adheres to strict character limits, Bot API 8.0 HTML,
anti-brainrot tone, and deterministic conversion architecture.
"""
from __future__ import annotations

import json
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone

from pipeline import brand, queue


class SmmCopywriterAgent:
    """Specialist writer for viral speed chess copy, tactical hooks, and SEO articles."""

    def __init__(self, primary_domain: str = "web3chess.online"):
        self.primary_domain = primary_domain

    @staticmethod
    def _format_numbered_solution(fen: str, solution: List[str]) -> str:
        """Format SAN solution list with move numbers based on side to move in FEN."""
        if not solution:
            return ""
        parts = fen.split() if fen else []
        is_white = (parts[1] == "w") if len(parts) > 1 else True
        move_no = int(parts[5]) if len(parts) > 5 and parts[5].isdigit() else 1
        tokens: List[str] = []
        for idx, san in enumerate(solution):
            if is_white:
                tokens.append(f"{move_no}. {san}")
                is_white = False
            else:
                if idx == 0:
                    tokens.append(f"{move_no}... {san}")
                else:
                    tokens.append(san)
                move_no += 1
                is_white = True
        return " ".join(tokens)

    def draft_viral_telegram_post(
        self,
        slot_id: str,
        category: str,
        hook: str,
        body: str,
        cta: str = "play",
        fen: Optional[str] = None,
        solution: Optional[List[str]] = None,
        claim: Optional[str] = None,
        reveal_text: Optional[str] = None,
        options: Optional[List[str]] = None,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Crafts a verified Telegram broadcast dictionary ready for QA gates.
        
        Canvas format is strictly 1:1 ('square': 1080x1080) or 16:9 ('wide': 1280x720).
        """
        canvas_size = size if size in ("square", "wide") else "square"
        post: Dict[str, Any] = {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10] if len(slot_id) >= 10 else queue.utcnow().date().isoformat(),
            "category": category,
            "format": "puzzle" if fen and solution else "product" if category == "Product" else "news",
            "hook": hook.strip(),
            "cta": cta,
            "text": f"<b>{hook.strip()}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
        }

        if fen:
            post["chess"] = {
                "fen": fen,
                "solution": solution or [],
                "claim": claim,
            }
            post["creative"] = {
                "template": "puzzle",
                "size": canvas_size,
                "tag": claim.replace("_", " ").title() if claim else "Tactics Challenge",
                "headline": "White to play\n*One decisive move*",
                "subhead": "Can you spot the tactical finish?",
                "fen": fen,
                "cta_label": "Solve in Mini App",
                "footer": "Answer with reactions or in replies.",
            }

        if reveal_text:
            post["reveal"] = {
                "after_hours": 7,
                "text": reveal_text.strip(),
                "creative": {
                    "template": "puzzle",
                    "size": canvas_size,
                    "reveal": True,
                    "moves": solution or [],
                    "tag": "Solved",
                    "headline": "Winning Line\n*Forced Finish*",
                    "subhead": "Full calculation below",
                    "fen": fen or "5r1k/4N1pp/8/6N1/8/1Q6/8/6K1 w - - 0 1",
                    "cta_label": "Play Next Puzzle",
                },
            }

        return post

    def draft_fomo_arena_alert(
        self,
        slot_id: str,
        tournament_name: str = "Competitive match setup",
        start_time_utc: str = "20:00 UTC",
        minutes_remaining: int = 15,
        wager_entry: int = 5,
        size: str = "square",
        hook: Optional[str] = None,
        body: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts an evergreen, factual match-setup explainer.

        Live prize pools and countdowns belong in a verified campaign record; this default
        deliberately avoids manufacturing urgency from the legacy method parameters.
        """
        canvas_size = size if size in ("square", "wide") else "square"
        hook_text = (hook or "Before a USDT match, check these three numbers").rstrip(".")
        if body:
            body_text = body.strip()
            if brand.WAGER_DISCLOSURE not in body_text:
                body_text = f"{body_text}\n\n{brand.WAGER_DISCLOSURE}"
        else:
            body_text = (
                f"Choose the stake, confirm the displayed payout, and check the time control before matching. "
                f"A {wager_entry} USDT selection is only an example; the selector shows the available options.\n\n"
                f"{brand.WAGER_DISCLOSURE}"
            )
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Match Rules",
            "format": "rules",
            "hook": hook_text[:110],
            "cta": "rules",
            "text": f"<b>{hook_text}</b>\n\n{body_text}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/wagers"}],
            "creative": {
                "template": "rules",
                "size": canvas_size,
                "tag": "Match setup",
                "headline": "CHECK THE MATCH\n*BEFORE YOU JOIN*",
                "subhead": "Stake · displayed payout · time control",
                "cta_label": "Read Match Rules",
                "steps": [
                    "Choose the stake",
                    "Confirm the displayed payout",
                    "Check the time control",
                ],
                "footer": "USDT matches · 18+ where permitted · You can lose your stake",
            },
        }

    def draft_opening_trap_telegram_post(
        self,
        slot_id: str,
        trap_name: str,
        hook: str,
        body: str,
        fen: Optional[str] = None,
        solution: Optional[List[str]] = None,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts an opening trap Telegram post with visual board and Academy CTA."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        clean_fen = fen or "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4"
        trap_moves = solution if (solution and len(solution) >= 2) else ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nd4"]
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Openings",
            "format": "trap",
            "hook": clean_hook[:110],
            "cta": "academy_app",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/academy"}],
            "chess": {
                "fen": clean_fen,
                "solution": solution or ["Bxf7+"],
                "claim": "line_legal",
            },
            "creative": {
                "template": "trap",
                "size": canvas_size,
                "tag": f"Trap Breakdown: {trap_name}",
                "headline": f"{trap_name.upper()}\n*PUNISH GREED*",
                "subhead": "Can you spot the refutation line?",
                "fen": clean_fen,
                "moves": trap_moves,
                "cta_label": "Learn in Academy",
                "footer": "Study full lines in the Web3Chess Academy.",
            },
        }

    def draft_blitz_culture_telegram_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        left_label: str = "Premove Recapture",
        right_label: str = "In-Between Check",
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts a Telegram speed chess culture post with visual comparison panels."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Chess Culture",
            "format": "news",
            "hook": clean_hook[:110],
            "cta": "play",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
            "creative": {
                "template": "culture",
                "size": canvas_size,
                "tag": "Blitz Culture",
                "headline": "SPEED SCRAMBLE\n*PREMOVE TILT*",
                "subhead": "Under 5 seconds, calculation collapses into survival",
                "cta_label": "Challenge a Friend",
                "panels": [
                    {"label": "Mistake", "text": left_label, "piece": "K"},
                    {"label": "Counter", "text": right_label, "piece": "Q"},
                ],
            },
        }

    def draft_academy_lesson_telegram_post(
        self,
        slot_id: str,
        topic: str,
        hook: str,
        body: str,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts a Pro Tip Telegram post with Academy deep linking."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Academy",
            "format": "news",
            "hook": clean_hook[:110],
            "cta": "academy_app",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/academy"}],
            "creative": {
                "template": "tip",
                "size": canvas_size,
                "tag": f"Pro Tip: {topic}",
                "headline": f"{topic.upper()}\n*MASTER PATTERN*",
                "subhead": "Three candidate moves before any capture",
                "cta_label": "Open Academy",
                "steps": [
                    "Scan every check first",
                    "List all direct captures",
                    "Calculate forcing threats",
                ],
                "footer": "Free structured lessons inside Web3Chess Academy.",
            },
        }

    def draft_academy_progression_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        tag: str = "5-Stage Academy",
        headline: str = "100 TACTICAL LEVELS\n*START FREE TODAY*",
        subhead: str = "Levels 1-10 free · 11-29 unlock via XP",
        steps: Optional[List[str]] = None,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts an Academy progression post highlighting real free-to-mastery benefits."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Academy",
            "format": "news",
            "hook": clean_hook[:110],
            "cta": "academy_app",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/academy"}],
            "creative": {
                "template": "tip",
                "size": canvas_size,
                "tag": tag,
                "headline": headline,
                "subhead": subhead,
                "cta_label": "Start Academy Free",
                "steps": steps or [
                    "Levels 1-10 open free",
                    "Earn XP to unlock 11-29",
                    "GM theory + instant move check",
                ],
                "footer": "Open Web3Chess Academy inside Telegram",
            },
        }

    def draft_free_coach_spotlight(
        self,
        slot_id: str,
        hook: str,
        body: str,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts a Free Coach AI practice + Stockfish post-game review post."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Academy",
            "format": "product",
            "hook": clean_hook[:110],
            "cta": "practice",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/academy"}],
            "creative": {
                "template": "product",
                "size": canvas_size,
                "art": "academy",
                "tag": "Free Coach + Review",
                "headline": "UNLIMITED AI PRACTICE\n*FREE IN TELEGRAM*",
                "subhead": "Play Free Coach · review every blunder after",
                "cta_label": "Play Free Coach",
                "steps": [
                    "Pick Easy, Medium, or Hard",
                    "Play right inside Telegram",
                    "Review moves with Stockfish",
                ],
                "footer": "Unlimited free computer practice inside @chess_matbot",
            },
        }

    def draft_weekly_tournament_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts a factual Weekly Tournament & live speed-chess leaderboard post."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Product",
            "format": "product",
            "hook": clean_hook[:110],
            "cta": "play",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/play"}],
            "creative": {
                "template": "product",
                "size": canvas_size,
                "art": "clock",
                "tag": "Weekly Tournament",
                "headline": "CLIMB THE WEEKLY\n*CHESS LEADERBOARD*",
                "subhead": "Fast Telegram blitz · live standings",
                "cta_label": "Play a Match",
                "steps": [
                    "Open @chess_matbot",
                    "Choose your time control",
                    "Climb the weekly standings",
                ],
                "footer": "Play directly inside Telegram · no app install",
            },
        }

    def draft_match_rules_telegram_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts an educational 18+ compliant Match Rules post for Telegram."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        # Ensure compliance disclaimer is present
        disclosure = brand.WAGER_DISCLOSURE
        full_text = f"<b>{clean_hook}</b>\n\n{body.strip()}\n\n{disclosure}"
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Match Rules",
            "format": "rules",
            "hook": clean_hook[:110],
            "cta": "rules",
            "text": full_text,
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/wagers"}],
            "creative": {
                "template": "rules",
                "size": canvas_size,
                "tag": "PvP Match Integrity",
                "headline": "*FAIR PLAY RULES*",
                "subhead": "95% of pot goes to the winner.",
                "stake": 5,
                "cta_label": "Read Full Rules",
                "footer": f"18+ only · You can lose your stake · web3chess.online/wagers",
            },
        }

    def draft_engineering_telegram_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Drafts a factual product-flow post without unsupported latency claims."""
        canvas_size = size if size in ("square", "wide") else "square"
        clean_hook = hook.rstrip(".")
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Engineering",
            "format": "news",
            "hook": clean_hook[:110],
            "cta": "play",
            "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
            "creative": {
                "template": "news",
                "size": canvas_size,
                "tag": "Matching flow",
                "headline": "FROM PLAY\n*TO THE BOARD*",
                "subhead": "Choose the match options before matching",
                "cta_label": "Open the Mini App",
                "source": "Web3Chess Core Engineering",
                "steps": ["Choose match options", "Choose a time control", "Enter matching"],
                "footer": "One reviewed flow from match setup to the board",
            },
        }

    def draft_mystery_box_drop(
        self,
        slot_id: str,
        box_tier: str = "Epic",
        value_hint: str = "Rare piece skins, rating shields, and XP multipliers",
        expires_hours: int = 24,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Explains the current first-three-game mystery box mechanics."""
        canvas_size = size if size in ("square", "wide") else "square"
        hook = "Finish three practice games to open your mystery box"
        body = (
            "🎁 <b>Your first three qualifying practice games fill the box meter.</b>\n\n"
            "Open the box for one in-app reward: XP, a 24-hour XP boost, or a gold profile border.\n\n"
            "No deposit and no wager are required for this practice challenge."
        )
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Product",
            "format": "product",
            "hook": hook[:110],
            "cta": "mystery_box",
            "text": body,
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
            "creative": {
                "template": "product",
                "size": canvas_size,
                "tag": "First-three challenge",
                "headline": "THREE GAMES\n*ONE MYSTERY BOX*",
                "subhead": "Complete the practice challenge on Home",
                "cta_label": "Open the Challenge",
                "steps": [
                    "Finish three practice games",
                    "Fill the challenge meter",
                    "Open one in-app reward",
                ],
                "footer": "Possible reward · XP, 24h XP boost, or gold profile border",
            },
        }

    def draft_viral_friend_duel(
        self,
        slot_id: str,
        challenger_angle: str = "speed",
        size: str = "square",
        hook: Optional[str] = None,
        body: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts a factual Telegram share prompt for inviting a friend to play."""
        canvas_size = size if size in ("square", "wide") else "square"
        hook_text = (hook or "Challenge a Friend: Settle your chess debates in 3 minutes").rstrip(".")
        body_text = (body or (
            "⚡ <b>Stop arguing about chess in group chats.</b>\n\n"
            "Share Web3Chess with a friend or group chat. Both players can open the Mini App, choose how to play, and meet on the board.\n\n"
            "Pick the same time control before you start the challenge."
        )).strip()
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Chess Culture",
            "format": "product",
            "hook": hook_text[:110],
            "cta": "duel_friend",
            "text": body_text,
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
            "creative": {
                "template": "product",
                "size": canvas_size,
                "art": "clock",
                "tag": "Friend challenge",
                "headline": "CHALLENGE A FRIEND\n*3-MINUTE SPEED BLITZ*",
                "subhead": "Share the Mini App · Choose a time control",
                "cta_label": "Challenge a Friend",
                "steps": [
                    "Share in Telegram",
                    "Open the Mini App",
                    "Choose how to play",
                ],
                "footer": "Share the app, then choose the match setup together",
            },
        }

    def draft_interactive_academy_drill(
        self,
        slot_id: str,
        fen: str,
        solution: List[str],
        tactic_name: str = "Tactical Precision",
        hook: Optional[str] = None,
        body: Optional[str] = None,
        claim: str = "mate_in_2",
        reveal_text: Optional[str] = None,
        size: str = "square",
    ) -> Dict[str, Any]:
        """Crafts an interactive Academy drill with verified board and 6-hour delayed answer reveal."""
        canvas_size = size if size in ("square", "wide") else "square"
        parts = fen.split() if fen else []
        mover = "Black" if (len(parts) > 1 and parts[1] == "b") else "White"
        claim_label = claim.replace("_", " ").title() if claim else "Find the winning line"
        default_hook = f"{mover} to move. Find the forced {claim_label.lower()} ({tactic_name})"
        clean_hook = (hook or default_hook).rstrip(".")
        clean_body = body or (
            "Calculate the forcing sequence before committing to the obvious move.\n\n"
            "Drop your candidate move in the replies. The solution will be posted in 6 hours."
        )
        numbered_line = self._format_numbered_solution(fen, solution)
        default_reveal = (
            f"<b>Solution: {numbered_line}</b>\n\n"
            "Practice forcing combinations like this in the Web3Chess Academy."
        )
        headline_accent = claim_label if claim in ("mate_in_2", "mate_in_3") else "Find the winning line"
        return {
            "id": slot_id,
            "kind": "telegram",
            "date": slot_id[:10],
            "category": "Tactics",
            "format": "puzzle",
            "hook": clean_hook[:110],
            "cta": "academy_app",
            "text": f"<b>{clean_hook}</b>\n\n{clean_body.strip()}",
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}/academy"}],
            "chess": {
                "fen": fen,
                "solution": solution,
                "claim": claim,
            },
            "creative": {
                "template": "puzzle",
                "size": canvas_size,
                "tag": f"Academy Drill: {tactic_name}",
                "headline": f"{mover} to play\n*{headline_accent}*",
                "subhead": "Find the forcing continuation",
                "fen": fen,
                "cta_label": "Solve in Academy",
                "footer": "Answer in replies. Full analysis in Web3Chess Academy.",
            },
            "reveal": {
                "after_hours": 6,
                "text": (reveal_text or default_reveal).strip(),
                "creative": {
                    "template": "puzzle",
                    "size": canvas_size,
                    "reveal": True,
                    "moves": solution,
                    "tag": "Solved",
                    "headline": "Winning Line\n*Forced Mate*",
                    "subhead": tactic_name or "Full tactical line",
                    "fen": fen,
                    "cta_label": "Solve More in Academy",
                },
            },
        }

    def draft_player_spotlight_post(
        self,
        slot_id: str,
        player_name: str,
        streak_count: int,
        rating_gain: int,
        winnings_usdt: float,
        fen: str,
        solution: List[str],
        time_control: str = "3+0 Blitz",
        platform: str = "telegram",
        verified_source_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Drafts a spotlight only when the result has a reviewable first-party source."""
        if not verified_source_url or not verified_source_url.startswith("https://"):
            raise ValueError("player spotlight requires a verified_source_url; never invent player results")
        canvas_size = "square"
        clean_hook = f"Player Spotlight: How {player_name} scored a {streak_count}-game streak in the Blitz Arena (+{rating_gain} ELO)"
        disclosure = brand.WAGER_DISCLOSURE

        if platform == "telegram":
            first_move = (solution[0] if solution else "Nf7").rstrip("#+")
            body = (
                f"{player_name} just cashed out ${winnings_usdt:.2f} USDT directly to their TON wallet "
                f"after an undefeated run in today's {time_control} queue.\n\n"
                f"Move 23 was the turning point. Can you calculate the decisive tactical strike?\n\n"
                f"Pick the winning line and react below:\n"
                f"❤ {first_move}   🔥 Rxh7   👏 Ne6\n\n"
                f"{disclosure}"
            )
            full_text = f"<b>{clean_hook}</b>\n\n{body.strip()}"
            return {
                "id": slot_id,
                "kind": "telegram",
                "date": slot_id[:10] if len(slot_id) >= 10 else queue.utcnow().date().isoformat(),
                "category": "Player Spotlight",
                "format": "puzzle",
                "hook": clean_hook[:110],
                "cta": "arena",
                "text": full_text,
                "status": "draft",
                "sources": [{"kind": "own", "url": verified_source_url}],
                "claim_evidence": [{
                    "claim": f"cashed out ${winnings_usdt:.2f}",
                    "source": verified_source_url,
                    "verified": True,
                }],
                "chess": {
                    "fen": fen,
                    "solution": solution,
                    "claim": "decisive_strike",
                },
                "creative": {
                    "template": "puzzle",
                    "size": canvas_size,
                    "fen": fen,
                    "tag": f"Streak: {streak_count} Wins",
                    "headline": f"{player_name.upper()}\n*+{rating_gain} ELO SURGE*",
                    "subhead": f"Decisive move from Game 7 • {time_control}",
                    "cta_label": "Enter Arena",
                    "footer": "18+ only · You can lose your stake · web3chess.online",
                },
            }
        else:
            tags = brand.AUDIENCE_TAG_PRESETS.get("Player Spotlight", ["#SpeedChess", "#ChessTactics", "#Web3Gaming"])
            tag_str = " ".join(tags[:3])
            body_text = (
                f"{player_name} went on a {streak_count}-game heater in today's Blitz Arena (+{rating_gain} ELO).\n\n"
                f"Here is the move 23 tactic that cracked open Black's defense 👇\n\n"
                f"{tag_str}"
            )
            docked_reply = (
                f"Can you break their streak? Jump into today's open Blitz Arena: https://app.web3chess.online\n\n"
                f"18+ only | Skill-based matches | You can lose your stake"
            )
            post_text = f"{clean_hook}\n\n{body_text}".strip()
            return {
                "id": slot_id,
                "kind": "x_post",
                "date": slot_id[:10] if len(slot_id) >= 10 else queue.utcnow().date().isoformat(),
                "category": "Player Spotlight",
                "hook": clean_hook,
                "text": post_text,
                "status": "draft",
                "sources": [{"kind": "own", "url": verified_source_url}],
                "claim_evidence": [{
                    "claim": f"${winnings_usdt:.0f} USDT payout",
                    "source": verified_source_url,
                    "verified": True,
                }],
                "chess": {
                    "fen": fen,
                    "solution": solution,
                    "claim": "decisive_strike",
                },
                "creative": {
                    "template": "puzzle",
                    "size": canvas_size,
                    "fen": fen,
                    "tag": f"{streak_count}-Win Streak",
                    "headline": f"{player_name.upper()}\n*ARENA CHAMPION*",
                    "subhead": f"+{rating_gain} ELO • ${winnings_usdt:.0f} USDT Payout",
                    "cta_label": "Play in Arena",
                    "footer": "18+ only · You can lose your stake · web3chess.online",
                },
                "docked_reply": {
                    "text": docked_reply,
                    "link": "https://app.web3chess.online",
                },
            }

    def draft_seo_blog_article(
        self,
        slug: str,
        title: str,
        subtitle: str,
        excerpt: str,
        category: str,
        takeaways: List[str],
        content_blocks: List[Dict[str, Any]],
        reading_time: str = "4 min read",
        cta_href: str = "/play",
        cta_label: str = "Play Free Against A.I.",
    ) -> Dict[str, Any]:
        """Drafts a comprehensive Blog article JSON for web3chess.online with structured data support."""
        return {
            "slug": slug,
            "title": title[:100],
            "subtitle": subtitle,
            "excerpt": excerpt,
            "metaDescription": excerpt[:160],
            "category": category,
            "author": {
                "name": "Web3Chess Editorial & Tactical Review",
                "role": "Speed Chess Grandmaster & Product Strategy",
                "avatar": "",
                "kind": "Organization",
            },
            "publishedAt": queue.utcnow().date().isoformat(),
            "readingTime": reading_time,
            "takeaways": takeaways,
            "content": content_blocks,
            "sources": [
                {
                    "title": "FIDE Official Laws of Chess",
                    "url": "https://handbook.fide.com",
                },
                {
                    "title": f"Web3Chess Academy on {self.primary_domain}",
                    "url": f"https://{self.primary_domain}/academy",
                },
            ],
            "cta": {
                "label": cta_label,
                "href": cta_href,
            },
            "relatedSlugs": [
                "the-3-minute-blitz-blueprint-tactics-time-management",
                "opening-mastery-tactics",
            ],
        }

    def draft_x_single_post(
        self,
        slot_id: str,
        category: str,
        hook: str,
        body: str,
        docked_reply_text: Optional[str] = None,
        docked_link_url: Optional[str] = None,
        fen: Optional[str] = None,
        solution: Optional[List[str]] = None,
        claim: Optional[str] = None,
        size: str = "square",
        creative_spec: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Crafts a verified single X (Twitter) post adhering to the 280-char limit, docked link rule, and 1:1 canvas standards."""
        # Strictly enforce 1:1 format ("square": 1080x1080) for X posts
        canvas_size = "square"
        clean_hook = hook.strip().rstrip(".")
        
        # Keep native copy intact; tags are an editorial choice, not an automatic suffix.
        post_text = f"{clean_hook}\n\n{body.strip()}".strip()
        post: Dict[str, Any] = {
            "id": slot_id,
            "kind": "x_post",
            "date": slot_id[:10] if len(slot_id) >= 10 else queue.utcnow().date().isoformat(),
            "category": category,
            "hook": clean_hook,
            "text": post_text,
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
        }

        if fen:
            post["chess"] = {
                "fen": fen,
                "solution": solution or [],
                "claim": claim,
            }
            post["creative"] = {
                "template": "puzzle",
                "size": canvas_size,
                "fen": fen,
                "tag": claim.replace("_", " ").title() if claim else "Tactics Challenge",
                "headline": "White to play\n*One decisive move*",
                "subhead": "Can you spot the tactical finish?",
                "cta_label": "Solve in Mini App",
                "footer": "Answer with reactions or in replies.",
            }
        elif creative_spec:
            post["creative"] = {**creative_spec, "size": canvas_size}
        elif category == "Product":
            post["creative"] = {
                "template": "product",
                "size": canvas_size,
                "tag": "Match setup",
                "headline": "CHOOSE THE MATCH\n*THEN FIND A PLAYER*",
                "subhead": "Wager and time control stay visible before matching",
                "cta_label": "Open Web3Chess",
                "steps": [
                    "Open the Mini App",
                    "Choose the match setup",
                    "Enter matching",
                ],
                "footer": "USDT matches · 18+ where permitted · You can lose your stake",
            }
        elif category in ("Chess Culture", "Chess News"):
            post["creative"] = {
                "template": "culture",
                "size": canvas_size,
                "tag": "Blitz Culture",
                "headline": "4 SECONDS LEFT\n*PREMOVE COLLAPSE*",
                "subhead": "Under 5 seconds, calculation collapses into survival",
                "cta_label": "Play in Telegram",
                "panels": [
                    {"label": "You", "text": "Premove a queen recapture", "piece": "Q"},
                    {"label": "Opponent", "text": "Find an in-between check", "piece": "K"},
                ],
            }
        elif category == "Chess Debate":
            post["creative"] = {
                "template": "culture",
                "size": canvas_size,
                "tag": "Hot Take",
                "headline": "RAPID IS DEAD\n*INTUITION VS MEMORY*",
                "subhead": "Can you calculate under 180 seconds or do you freeze?",
                "cta_label": "Join Debate",
                "panels": [
                    {"label": "Classical", "text": "Memorize opening lines", "piece": "K"},
                    {"label": "Blitz PvP", "text": "Pure real-time survival", "piece": "Q"},
                ],
            }
        elif category == "Psychology":
            post["creative"] = {
                "template": "culture",
                "size": canvas_size,
                "tag": "Neuro Performance",
                "headline": "THE 6-SECOND TILT\n*ADRENALINE OVERLOAD*",
                "subhead": "How tunnel vision destroys calculation in speed chess",
                "cta_label": "Test Instincts",
                "panels": [
                    {"label": "State 1", "text": "Calculation collapses", "piece": "N"},
                    {"label": "State 2", "text": "Subconscious instinct takes over", "piece": "R"},
                ],
            }
        elif category == "Engineering":
            post["creative"] = {
                "template": "product",
                "size": canvas_size,
                "tag": "Product flow",
                "headline": "FROM PLAY\n*TO THE BOARD*",
                "subhead": "A clear route through setup and matching",
                "cta_label": "See the Flow",
                "steps": [
                    "Open the Mini App",
                    "Choose the match setup",
                    "Enter the board",
                ],
                "footer": "Claims require production evidence before publication",
            }
        elif category == "Tactical Matrix":
            post["creative"] = {
                "template": "culture",
                "size": canvas_size,
                "tag": "Pattern Matrix",
                "headline": "4 MOTIFS\n*ONE FAST SCAN*",
                "subhead": "Scan checks, captures, and threats",
                "cta_label": "Save Pattern",
                "panels": [
                    {"label": "Deflection", "text": "Remove defender", "piece": "R"},
                    {"label": "Fork / Pin", "text": "Double attack geometry", "piece": "N"},
                ],
            }

        reply_content = docked_reply_text
        if not reply_content and docked_link_url:
            reply_content = f"Play and practice on {docked_link_url}"

        if reply_content:
            post["docked_reply"] = {
                "text": reply_content.strip(),
                "delay_seconds": 30,
            }

        return post

    def draft_x_thread(
        self,
        thread_id: str,
        topic: str,
        category: str,
        hook_tweet_text: str,
        body_tweets: List[str],
        cta_tweet_text: str,
        cta_link_url: str,
    ) -> Dict[str, Any]:
        """Crafts a 4-7 tweet educational/manifesto X thread with clean numbering and docked link CTA."""
        total_tweets = len(body_tweets) + 2
        tweets: List[Dict[str, Any]] = []

        # 1. Hook Tweet (Root) - strictly NO external links
        tweets.append({
            "number": 1,
            "text": f"1/{total_tweets} {hook_tweet_text.strip()}",
        })

        # 2. Body Tweets
        for idx, body in enumerate(body_tweets, start=2):
            tweets.append({
                "number": idx,
                "text": f"{idx}/{total_tweets} {body.strip()}",
            })

        # 3. Final CTA Tweet - carries the link
        final_num = total_tweets
        cta_full = f"{final_num}/{final_num} {cta_tweet_text.strip()}\n\n{cta_link_url.strip()}"
        tweets.append({
            "number": final_num,
            "text": cta_full,
        })

        return {
            "id": thread_id,
            "kind": "x_thread",
            "date": thread_id[:10] if len(thread_id) >= 10 else queue.utcnow().date().isoformat(),
            "category": category,
            "topic": topic,
            "tweets": tweets,
            "status": "draft",
            "sources": [{"kind": "own", "url": f"https://{self.primary_domain}"}],
        }

    def draft_x_reply_sniper(
        self,
        target_account: str,
        target_handle: str,
        trigger_context: str,
        sniper_comment: str,
    ) -> Dict[str, Any]:
        """Crafts a high-IQ value comment for top chess or TON accounts (zero promo links)."""
        return {
            "target_account": target_account,
            "target_handle": target_handle,
            "trigger_context": trigger_context,
            "reply_text": sniper_comment.strip(),
            "char_count": len(sniper_comment.strip()),
            "rules": [
                "Post within 5-10 minutes of target tweet",
                "Do NOT include promotional links in sniper comment",
                "Let the profile bio funnel interested readers",
            ],
        }

    def draft_x_debate_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        docked_reply: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts a high-velocity contrarian debate post designed for replies and quotes."""
        reply_text = docked_reply or f"Join the debate and test your speed rating:\nhttps://{self.primary_domain}"
        return self.draft_x_single_post(
            slot_id=slot_id,
            category="Chess Debate",
            hook=hook,
            body=body,
            docked_reply_text=reply_text,
        )

    def draft_x_psychology_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        docked_reply: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts a cognitive performance & neuro-psychology post appealing to cross-over audiences."""
        reply_text = docked_reply or f"Train your reaction speed against live players inside Telegram:\n{brand.TG_APP}"
        return self.draft_x_single_post(
            slot_id=slot_id,
            category="Psychology",
            hook=hook,
            body=body,
            docked_reply_text=reply_text,
        )

    def draft_x_motif_matrix_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        docked_reply: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts a high-utility tactical cheat-sheet post designed as a bookmark magnet."""
        reply_text = docked_reply or f"Master all 50+ calculation motifs in our free Academy:\nhttps://{self.primary_domain}/academy"
        return self.draft_x_single_post(
            slot_id=slot_id,
            category="Tactical Matrix",
            hook=hook,
            body=body,
            docked_reply_text=reply_text,
        )

    def draft_x_engineering_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        docked_reply: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts a build-in-public tech & architecture post for developer authority."""
        reply_text = docked_reply or f"Read our deep-dive architecture benchmarks:\nhttps://{self.primary_domain}/blog"
        return self.draft_x_single_post(
            slot_id=slot_id,
            category="Engineering",
            hook=hook,
            body=body,
            docked_reply_text=reply_text,
        )

    def draft_guess_the_elo_post(
        self,
        slot_id: str,
        fen: str,
        move_played: str,
        options: List[str],
        actual_rating_context: str,
        platform: str = "x",
    ) -> Dict[str, Any]:
        """Crafts a high-comment velocity 'Guess the Elo' post tapping ego and rating validation."""
        clean_hook = f"Guess the ELO: White just played {move_played}"
        body_lines = [
            "Brilliant grandmaster preparation or desperate time-scramble hallucination?",
            "",
            "Drop your rating guess in replies 👇",
        ]
        docked_solution = (
            f"The Answer: {actual_rating_context}\n\n"
            f"Think you can calculate faster than your rating? Test your reflexes in 3-minute blitz:\n{brand.TG_APP}"
        )
        post = self.draft_x_single_post(
            slot_id=slot_id,
            category="Tactics",
            hook=clean_hook,
            body="\n".join(body_lines),
            docked_reply_text=docked_solution,
            fen=fen,
            solution=[move_played],
            claim="line_legal",
            size="square",
        )
        post["creative"]["tag"] = "Guess The ELO"
        post["creative"]["headline"] = f"GUESS THE ELO\n*{move_played.upper()} PLAYED*"
        post["creative"]["subhead"] = "Brilliant sacrifice or complete blunder?"
        post["creative"]["cta_label"] = "Vote in Replies"
        return post

    def draft_scramble_instinct_post(
        self,
        slot_id: str,
        fen: str,
        seconds_left: int,
        solution: List[str],
        claim: str,
        platform: str = "x",
    ) -> Dict[str, Any]:
        """Crafts a 3-second scramble dilemma triggering loop calculations and comments."""
        clean_hook = f"{seconds_left} seconds left on the digital clock. White to move"
        body = (
            "Black looks completely solid, but the forcing line changes the position.\n\n"
            "Resign or spot the only winning move ♟️"
        )
        sol_text = ", ".join(solution)
        docked = (
            f"Solution: 1. {sol_text}.\n\n"
            f"Under 5 seconds, calculation collapses into subconscious pattern recognition.\n\n"
            f"Sharpen your time scramble survival in our free Academy:\nhttps://{self.primary_domain}/academy"
        )
        post = self.draft_x_single_post(
            slot_id=slot_id,
            category="Tactics",
            hook=clean_hook,
            body=body,
            docked_reply_text=docked,
            fen=fen,
            solution=solution,
            claim=claim,
            size="square",
        )
        post["creative"]["tag"] = f"{seconds_left}s Scramble Dilemma"
        post["creative"]["headline"] = f"{seconds_left} SECONDS LEFT\n*SPOT THE MIRACLE*"
        post["creative"]["subhead"] = "Resign or find the forced finish"
        post["creative"]["cta_label"] = "Calculate Line"
        return post

    def draft_contrarian_manifesto_post(
        self,
        slot_id: str,
        hook: str,
        body: str,
        docked_reply: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crafts a contrarian thesis post challenging the status quo to ignite retweets and replies."""
        clean_hook = hook.rstrip(".")
        reply = docked_reply or (
            "Whether you agree or disagree, rating is decided on the 64 squares.\n\n"
            f"Challenge a live opponent in Telegram:\n{brand.TG_APP}"
        )
        post = self.draft_x_single_post(
            slot_id=slot_id,
            category="Chess Debate",
            hook=clean_hook,
            body=body,
            docked_reply_text=reply,
            size="square",
        )
        post["creative"]["tag"] = "Contrarian Thesis"
        post["creative"]["headline"] = "INTELLECTUAL PVP\n*TAP-TO-EARN IS DEAD*"
        post["creative"]["subhead"] = "Skill and calculation replace mindless tapping"
        post["creative"]["cta_label"] = "Join The Debate"
        return post

    def draft_group_pvp_challenge_post(
        self,
        slot_id: str,
        fen: str,
        solution: List[str],
        claim: str,
    ) -> Dict[str, Any]:
        """Crafts an interactive challenge post engineered for sharing into Telegram group chats."""
        clean_hook = "Who is the sharpest tactical mind in your group chat?"
        body = (
            "Drop this board in your chat. First to find the mate in 1 wins bragging rights.\n\n"
            "White to move. The clock is ticking ♟️"
        )
        first_move = solution[0] if solution else "Qh7#"
        docked = (
            f"Solution: 1. {first_move}.\n\n"
            f"Challenge your friends to a 3-minute blitz duel directly in Telegram:\n{brand.TG_APP}?startapp=mk_group_duel"
        )
        post = self.draft_x_single_post(
            slot_id=slot_id,
            category="Tactics",
            hook=clean_hook,
            body=body,
            docked_reply_text=docked,
            fen=fen,
            solution=solution,
            claim=claim,
            size="square",
        )
        post["creative"]["tag"] = "Group Chat Duel"
        post["creative"]["headline"] = "SPEED CHALLENGE\n*CHALLENGE YOUR CHAT*"
        post["creative"]["subhead"] = "Drop this board in your group and see who solves it"
        post["creative"]["cta_label"] = "Start Group Duel"
        return post

    def draft_viral_youtube_breakdown(
        self,
        slot_id: str,
        video_entry: Dict[str, Any],
        platform: str = "telegram",
        size: str = "square",
    ) -> Dict[str, Any]:
        """Crafts a high-value breakdown of a trending viral YouTube chess clip for Telegram or X."""
        canvas_size = size if size in ("square", "wide") else "square"
        creator = video_entry.get("creator", "Grandmaster")
        creator_handle = video_entry.get("creator_handle", "@Chess")
        title = video_entry.get("title", "Viral Speed Chess Moment")
        yt_url = video_entry.get("youtube_url", "https://www.youtube.com")
        timestamp = video_entry.get("timestamp", "02:00")
        hook = video_entry.get("hook", f"Viral Breakdown: How {creator} punished an opening trap")
        takeaway = video_entry.get("takeaway", "Calculation collapses when players premove without looking.")
        category = video_entry.get("category", "Openings")
        fen = video_entry.get("fen")
        solution = video_entry.get("solution", [])
        claim = video_entry.get("claim", "line_legal")

        clean_hook = hook.rstrip(".")

        if platform == "telegram":
            body = (
                f"🎬 <b>Breakdown: {title} ({creator_handle})</b>\n\n"
                f"In this viral clip, the game swings at [{timestamp}]:\n"
                f"{takeaway}\n\n"
                f"Watch the original moment:\n"
                f"{yt_url}\n\n"
                f"Can you spot the master refutation on the board below?"
            )
            post = {
                "id": slot_id,
                "kind": "telegram",
                "date": slot_id[:10],
                "category": category,
                "format": "trap" if fen else "news",
                "hook": clean_hook[:110],
                "cta": "academy_app",
                "text": f"<b>{clean_hook}</b>\n\n{body.strip()}",
                "status": "draft",
                "sources": [
                    {"kind": "competitor", "url": yt_url, "excerpt": f"{creator} viral analysis"},
                    {"kind": "own", "url": f"https://{self.primary_domain}/academy"}
                ],
            }
            if fen:
                post["chess"] = {
                    "fen": fen,
                    "solution": solution,
                    "claim": claim,
                }
                post["creative"] = {
                    "template": "trap" if claim == "line_legal" else "puzzle",
                    "size": canvas_size,
                    "tag": f"YouTube Breakdown · {creator}",
                    "headline": f"{creator.upper()}\n*VIRAL MASTERCLASS*",
                    "subhead": f"Clip at {timestamp} · {takeaway[:60]}",
                    "fen": fen,
                    "moves": solution if len(solution) >= 2 else ["e4", "e5", "Nf3"],
                    "cta_label": "Solve in Academy",
                    "footer": f"Breakdown inspired by {creator_handle} · Web3Chess Academy",
                }
            else:
                post["creative"] = {
                    "template": "news",
                    "size": canvas_size,
                    "tag": f"YouTube Breakdown · {creator}",
                    "headline": f"{creator.upper()}\n*VIRAL ANALYSIS*",
                    "subhead": f"Key lesson at {timestamp}",
                    "summary": takeaway[:120],
                    "cta_label": "Open Academy",
                    "footer": "Study speed chess mastery on Web3Chess",
                }
            return post

        # Platform: X (links docked in reply to maintain maximum algorithmic reach)
        tags = video_entry.get("hashtags", ["#Chess", "#SpeedChess", "#ChessTactics"])
        tags_str = " ".join(tags[:3])
        x_body = (
            f"{takeaway[:130].rstrip('.')}.\n\n"
            f"{tags_str}"
        )
        docked = (
            f"Watch the breakdown from {creator_handle} ({timestamp}):\n{yt_url}\n\n"
            f"Practice this interactive board:\n{brand.TG_ACADEMY}"
        )
        return self.draft_x_single_post(
            slot_id=slot_id,
            category=category,
            hook=clean_hook[:90],
            body=x_body,
            docked_reply_text=docked,
            fen=fen,
            solution=solution,
            claim=claim,
            size="wide",
        )


