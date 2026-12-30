"""Deterministic quality gates. Every writer passes through these before anything is scheduled."""
from __future__ import annotations
import html, os, re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl
from . import brand, chesscheck, renderer

TG_TAGS = {"b", "strong", "i", "em", "u", "ins", "s", "strike", "del", "a", "code", "pre", "tg-spoiler", "blockquote", "span", "tg-emoji"}
STOCK = ("white to move", "black to move", "find the best move", "mate in one", "mate in two", "mate in 1", "mate in 2", "web3chess", "play chess in telegram", "free a.i. practice")
ACRONYMS = {"USDT", "FIDE", "FEN", "SAN", "ELO", "XP", "USD", "CHESS", "PGN", "TON", "UTC", "AI"}
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿⭐⬆⬇⬛⬜⌀-⏿\U0001F000-\U0001F2FF]")
QUANTIFIED_CLAIMS = (
    re.compile(r"\$\s?\d[\d,.]*\s*(?:usdt\s*)?(?:vault|prize|pool)", re.I),
    re.compile(r"\b(?:vault|registration|offer)\s+(?:locks|closes|ends)\s+in\b", re.I),
    re.compile(r"\bsub[- ]?\d+\s*ms\b|\bzero (?:board )?lag\b|\bzero delay\b", re.I),
    re.compile(r"\b\d+%\s+of\s+(?:club\s+)?(?:players|wins|blunders|games)\b", re.I),
    re.compile(r"\bruns?\s+\d+\s+daily\s+arena\b", re.I),
    re.compile(r"\bcash(?:ed)?\s+out\s+\$\s?\d", re.I),
    re.compile(r"\$\s?\d[\d,.]*\s*(?:usdt\s*)?payout\b", re.I),
)

def words(text: str) -> list[str]:
    return re.findall(r"[^\W_]+(?:'[^\W_]+)?", html.unescape(re.sub(r"<[^>]+>", " ", text)).lower())

def plain(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", text))).strip()

def _strip_stock(text: str) -> str:
    out = text.lower()
    for phrase in STOCK:
        out = out.replace(phrase, " ")
    return out

def shingles(tokens: list[str], n: int) -> set[tuple[str, ...]]:
    return {tuple(tokens[i:i + n]) for i in range(max(0, len(tokens) - n + 1))}

def originality(text: str, references: list[str], max_run: int = 6, max_jaccard: float = 0.18) -> list[str]:
    """Reject text that reuses a reference's wording. A shared run of `max_run`+ words, or heavy 3-gram overlap, fails."""
    issues: list[str] = []
    mine = words(_strip_stock(plain(text)))
    for index, ref in enumerate(references):
        theirs = words(_strip_stock(plain(ref)))
        if len(theirs) < 4 or len(mine) < 4:
            continue
        if shingles(mine, max_run) & shingles(theirs, max_run):
            issues.append(f"copies a {max_run}+ word run from reference #{index + 1}")
        a, b = shingles(mine, 3), shingles(theirs, 3)
        if a and b:
            score = len(a & b) / len(a | b)
            if score > max_jaccard:
                issues.append(f"wording overlaps reference #{index + 1} too closely ({score:.2f})")
    return issues

class _TagCheck(HTMLParser):
    def __init__(self):
        super().__init__(); self.stack: list[str] = []; self.errors: list[str] = []; self.links: list[str] = []
    def handle_starttag(self, tag, attrs):
        if tag not in TG_TAGS:
            self.errors.append(f"unsupported tag <{tag}>")
        if tag == "a":
            href = dict(attrs).get("href")
            if href: self.links.append(href)
        if tag not in {"br"}: self.stack.append(tag)
    def handle_endtag(self, tag):
        if not self.stack or self.stack[-1] != tag: self.errors.append(f"unbalanced </{tag}>")
        else: self.stack.pop()

def telegram_html(text: str) -> tuple[list[str], list[str]]:
    parser = _TagCheck(); parser.feed(text); parser.close()
    errors = list(parser.errors)
    if parser.stack: errors.append("unclosed tags: " + ",".join(parser.stack))
    # raw '<' or '&' that is not a tag/entity breaks parse_mode=HTML
    stripped = re.sub(r"<[^<>]+>", "", text)
    if re.search(r"<|>", stripped): errors.append("unescaped < or >")
    if re.search(r"&(?!(?:amp|lt|gt|quot|#\d+|#x[0-9a-fA-F]+);)", stripped): errors.append("unescaped &")
    return errors, parser.links

def check_link(url: str) -> list[str]:
    p = urlsplit(url); issues = []
    if p.scheme != "https": return [f"link must be https: {url}"]
    host = p.hostname or ""
    if host not in brand.ALLOWED_LINK_HOSTS: return [f"link host not allowed: {host}"]
    if host == "t.me":
        if not p.path.startswith(brand.ALLOWED_TME_PATHS): issues.append(f"t.me path not allowed: {p.path}")
        sa = dict(parse_qsl(p.query)).get("startapp")
        if sa and sa not in {"arena", "academy", "box", "marketplace", "practice", "home"} and not (sa.startswith("mk_") or sa.startswith("ref_")):
            issues.append(f"startapp value not permitted: {sa}")
    return issues

def compliance(text: str, cta_ids: list[str] | None = None) -> list[str]:
    issues: list[str] = []
    low = plain(text).lower()
    for pattern in brand.BANNED:
        if re.search(pattern, low): issues.append(f"banned claim pattern: {pattern}")
    wager_scan = re.sub(r"\bno (?:usdt )?(?:wager|stake)s?(?: (?:is|are))? (?:needed|required)\b", "", low)
    wager = any(re.search(rf"\b{re.escape(w)}s?\b", wager_scan) for w in brand.WAGER_WORDS) or any(brand.CTAS[c][2] for c in (cta_ids or []) if c in brand.CTAS)
    if wager:
        if "18+" not in low or "lose your stake" not in low:
            issues.append("wager content needs the adult disclosure: 18+ and 'You can lose your stake.'")
        if any(re.search(rf"\b{w}", low) for w in brand.YOUTH_WORDS):
            issues.append("wager content must not be paired with youth language")
    return issues


def evidence_claims(post: dict) -> list[str]:
    """Require source-backed evidence for numeric performance, prize, and deadline claims."""
    spec = post.get("creative") or {}
    text = " ".join((plain(post.get("text", "")), plain(post.get("hook", "")), renderer._text(spec)))
    evidence = post.get("claim_evidence")
    verified: list[str] = []
    if isinstance(evidence, list):
        for item in evidence:
            if not isinstance(item, dict) or item.get("verified") is not True:
                continue
            claim = plain(str(item.get("claim", ""))).lower()
            source = str(item.get("source", ""))
            if claim and source.startswith("https://") and not check_link(source):
                verified.append(claim)
    issues: list[str] = []
    for pattern in QUANTIFIED_CLAIMS:
        for match in pattern.finditer(text):
            value = plain(match.group(0)).lower()
            if not any(value in claim or claim in value for claim in verified):
                issues.append(f"unsupported quantified or time-bound claim: {match.group(0)}")
    return list(dict.fromkeys(issues))

CHESS_BRILLIANCY = re.compile(
    r"(?:(?:\d+\.{1,3}\s*)?(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?)!!"
)

def tone(text: str, max_emoji: int = 3) -> list[str]:
    issues: list[str] = []
    body = plain(text)
    if len(EMOJI.findall(body)) > max_emoji: issues.append(f"more than {max_emoji} emoji")
    caps = [w for w in re.findall(r"\b[A-Z][A-Z0-9]{3,}\b", body) if w not in ACRONYMS]
    if len(caps) > 2: issues.append("shouting: too many ALL-CAPS words")
    if re.search(r"!{2,}|\?{3,}", CHESS_BRILLIANCY.sub("", body)): issues.append("repeated punctuation")
    if re.search(r"\b(TODO|TBD|lorem|\[[^\]]*\.\.\.[^\]]*\]|XXX)\b", body, re.I): issues.append("placeholder text left in copy")
    return issues

def check_puzzle_quality(fen: str, solution: list[str], claim: str | None) -> list[str]:
    """Reject trivial mate-in-1 and sparse bare-board drills from publishing."""
    issues: list[str] = []
    if claim == "mate_in_1":
        issues.append("trivial mate-in-1 puzzles are banned; require forced mate in 2+ or a multi-move tactic")
    if not solution or len(solution) < 3:
        issues.append("puzzle must be a multi-move combination of at least 3 plies (2+ attacker moves)")
    try:
        board = chesscheck.parse_fen(fen)
    except (ValueError, RuntimeError):
        return issues
    if chesscheck.forced_mate(board, 1):
        issues.append("position has a trivial mate in 1")
    piece_map = board.piece_map()
    total_pieces = len(piece_map)
    non_pk_types = (chesscheck.chess.QUEEN, chesscheck.chess.ROOK, chesscheck.chess.BISHOP, chesscheck.chess.KNIGHT)
    defender_non_pk = sum(
        1 for p in piece_map.values() if p.color != board.turn and p.piece_type in non_pk_types
    )
    total_non_pk = sum(1 for p in piece_map.values() if p.piece_type in non_pk_types)
    if defender_non_pk < 1:
        issues.append("trivial sparse drill: defender has no pieces besides king/pawns")
    if total_pieces < 8:
        issues.append(f"trivial sparse drill: only {total_pieces} pieces on the board (minimum 8)")
    if total_non_pk < 3:
        issues.append(f"trivial sparse drill: only {total_non_pk} non-king/pawn pieces (minimum 3)")
    return issues


def check_telegram(post: dict, corpus: list[str] | None = None) -> dict:
    renderer.prepare(post)
    issues: list[str] = []
    text = post.get("text", "")
    if post.get("category") not in brand.CATEGORIES: issues.append("invalid category")
    if not text.strip(): issues.append("empty text")
    errs, inline_links = telegram_html(text); issues += errs
    body = plain(text)
    limit = 1024 if post.get("image") or post.get("creative") else 4096
    if len(body) > limit: issues.append(f"text is {len(body)} chars; limit {limit}")
    first = body.split("\n")[0][:200] if "\n" in body else body[:200]
    hook = plain(post.get("hook", "") or text.split("\n")[0])
    if not hook or len(hook) > 110: issues.append("hook missing or over 110 chars")
    if hook.rstrip().endswith("."): issues.append("hook must not end with a period (kill-switch on curiosity/momentum)")
    ctas = [post.get("cta")] + list(post.get("extra_buttons", []))
    ctas = [c for c in ctas if c]
    if not ctas: issues.append("a CTA is required")
    if post.get("creative", {}).get("template") == "reward" and not post.get("requires_campaign"):
        issues.append("reward ads require a verified live campaign identifier")
    if len(ctas) > 2: issues.append("at most two buttons")
    for c in ctas:
        if c not in brand.CTAS: issues.append(f"unknown CTA id {c}")
    for url in inline_links: issues += check_link(url)
    issues += compliance(text, ctas)
    issues += evidence_claims(post)
    issues += tone(text)
    refs = [s.get("excerpt", "") for s in post.get("sources", []) if s.get("kind") == "competitor" and s.get("excerpt")]
    issues += originality(text, refs)
    for other in corpus or []:
        a, b = shingles(words(plain(text)), 3), shingles(words(plain(other)), 3)
        if a and b and len(a & b) / len(a | b) > 0.45: issues.append("near-duplicate of an earlier post"); break
    issues += renderer.check(post)
    if post.get("reveal", {}).get("text"):
        rerrs, rlinks = telegram_html(post["reveal"]["text"]); issues += [f"reveal: {e}" for e in rerrs]
        for url in rlinks: issues += [f"reveal: {e}" for e in check_link(url)]
        issues += [f"reveal: {e}" for e in compliance(post["reveal"]["text"], ctas) + tone(post["reveal"]["text"])]
    chess_spec = post.get("chess")
    if chess_spec:
        issues += chesscheck.verify_puzzle(chess_spec["fen"], chess_spec.get("solution", []), chess_spec.get("claim"))
        if post.get("format") == "puzzle":
            issues += check_puzzle_quality(chess_spec["fen"], chess_spec.get("solution", []), chess_spec.get("claim"))
    elif post.get("format") in {"puzzle", "trap"}:
        issues.append("puzzle/trap posts must carry a verified position")
    if post.get("format") == "puzzle":
        # Check for verbatim hook duplication in body paragraphs
        raw_paras = [
            html.unescape(re.sub(r"<[^>]+>", " ", blk)).strip()
            for blk in re.split(r"\n\s*\n", text)
        ]
        raw_paras = [re.sub(r"\s+", " ", p).strip() for p in raw_paras if p.strip()]
        if len(raw_paras) >= 2 and hook:
            norm_hook = re.sub(r"^(?:white|black)\s+to\s+move\.\s*", "", hook, flags=re.I).strip().rstrip(".").lower()
            first_body = raw_paras[1].lower()
            if hook.lower().rstrip(".") and first_body.startswith(hook.lower().rstrip(".")):
                issues.append("puzzle body repeats the hook verbatim")
            elif len(norm_hook) >= 15:
                hook_words = words(norm_hook)
                body_head_words = words(first_body.split(".")[0])
                if hook_words and body_head_words:
                    shared = sum(1 for w in hook_words if w in body_head_words)
                    if shared / len(hook_words) > 0.85:
                        issues.append("puzzle body repeats the hook verbatim")
        # Check for winning move spoiler outside reaction choice lines
        win_move = ""
        if chess_spec and chess_spec.get("solution"):
            win_move = str(chess_spec["solution"][0]).rstrip("#+")
        if win_move:
            move_pat = re.compile(rf"(?<![A-Za-z0-9]){re.escape(win_move)}(?![A-Za-z0-9])")
            for raw_line in text.splitlines():
                line = html.unescape(re.sub(r"<[^>]+>", " ", raw_line)).strip()
                if len(EMOJI.findall(line)) < 2 and move_pat.search(line):
                    issues.append("puzzle prompt leaks the winning move in body copy")
                    break
        # Flag quiz reaction lines where '#' checkmate symbol appears on only one choice (spoiler leak)
        for raw_line in text.splitlines():
            line = html.unescape(re.sub(r"<[^>]+>", " ", raw_line)).strip()
            emojis = EMOJI.findall(line)
            if len(emojis) >= 2 and "#" in line:
                opts = [seg.strip() for seg in EMOJI.split(line) if seg.strip()]
                if len(opts) >= 2:
                    mate_opts = sum(1 for o in opts if "#" in o)
                    if 0 < mate_opts < len(opts):
                        issues.append("puzzle choice line leaks checkmate symbol '#' on only the winning option")
                        break
    return {"passed": not issues, "issues": issues}


def check_video(entry: dict, corpus: list[str] | None = None, require_file: bool = True) -> dict:
    """Validates a YouTube Short or Telegram 16:9 video entry before publication."""
    issues: list[str] = []
    kind = entry.get("kind", "youtube")
    title = str(entry.get("title") or entry.get("hook") or "").strip()
    desc = str(entry.get("description") if kind == "youtube" else entry.get("text") or "").strip()
    idea_id = entry.get("idea_id")

    if entry.get("category") and entry.get("category") not in brand.CATEGORIES:
        issues.append(f"invalid category: {entry.get('category')}")
    if not title:
        issues.append("missing video title")
    elif len(title) > 100:
        issues.append(f"title is {len(title)} chars; limit 100")

    if title and idea_id:
        raw_slug_words = str(idea_id).replace("-", " ").lower()
        for paren in re.findall(r"\(([^)]+)\)", title):
            if paren.strip().lower() == raw_slug_words:
                issues.append(f"raw idea slug leaked into title: {idea_id}")
                break
    if title and re.search(r"\([a-z0-9]+-[a-z0-9-]+\)", title):
        issues.append("raw hyphenated slug leaked into title")

    issues += compliance(f"{title}\n{desc}")
    issues += evidence_claims({"text": f"{title}\n{desc}", "hook": title, "claim_evidence": entry.get("claim_evidence")})
    if title:
        issues += tone(title)
    if kind == "telegram" and desc:
        errs, inline_links = telegram_html(desc)
        issues += errs
        for url in inline_links:
            issues += check_link(url)

    # Verify underlying chess idea catalog entry if referenced
    if idea_id:
        from . import idea_bank
        idea_obj = next((i for i in idea_bank.IDEAS if i["id"] == idea_id), None)
        if idea_obj is None:
            issues.append(f"unknown idea_id: {idea_id}")
        else:
            for err in idea_bank.verify(idea_obj):
                issues.append(f"idea_bank[{idea_id}]: {err}")
            if idea_obj.get("kind") in ("puzzle", "time_scramble") and idea_obj.get("claim") != "line_legal":
                for err in check_puzzle_quality(
                    idea_bank.position(idea_obj),
                    idea_obj.get("solution") or [],
                    idea_obj.get("claim"),
                ):
                    issues.append(f"idea_bank[{idea_id}]: {err}")

    # Enforce neural TTS unless explicitly opted in to offline fallback
    tts_provider = str(entry.get("tts_provider") or "").strip()
    if tts_provider == "macos_say" and os.getenv("W3_ALLOW_MACOS_SAY", "0") != "1":
        issues.append("robotic macos_say TTS fallback rejected (set W3_ALLOW_MACOS_SAY=1 to override)")

    if require_file:
        vp_raw = entry.get("video_path")
        if not vp_raw:
            issues.append("missing video_path")
        else:
            vp = Path(str(vp_raw))
            if not vp.exists():
                issues.append(f"video file missing from disk: {vp}")
            elif vp.stat().st_size < 50_000:
                issues.append(f"video file too small ({vp.stat().st_size} bytes; min 50000)")
            else:
                dur = entry.get("duration_seconds")
                if dur is None:
                    try:
                        from . import audio_studio
                        dur = audio_studio.probe_duration(vp)
                    except Exception:
                        dur = None
                if dur is not None and float(dur) > 0:
                    max_dur = 180.0 if entry.get("format") == "video_16x9" else 65.0
                    if float(dur) > max_dur:
                        issues.append(f"video duration {float(dur):.1f}s exceeds {max_dur:.0f}s limit")

    return {"passed": not issues, "issues": list(dict.fromkeys(issues))}

def check_article(article: dict, corpus: list[str] | None = None, references: list[str] | None = None) -> dict:
    """`article` is the website JSON. The website's own checker still runs at staging time."""
    issues: list[str] = []
    if article.get("category") not in brand.CATEGORIES: issues.append("invalid category")
    blocks = article.get("content", [])
    text = " ".join(str(b.get("text", "")) + " " + " ".join(b.get("items", [])) for b in blocks)
    words_n = len(words(text))
    if words_n < 450: issues.append(f"article is {words_n} words; minimum 450 for a useful explanation")
    if not any(b.get("type") == "chess_position" for b in blocks) and article.get("category") in {"Tactics", "Openings", "Academy"}:
        issues.append("tactics/openings/academy articles need at least one verified position")
    for block in blocks:
        if block.get("type") == "chess_position":
            try:
                if block.get("moves"):
                    board, _ = chesscheck.play_line(block.get("initialFen") or chesscheck.chess.STARTING_FEN, block["moves"])
                    if board.fen() != chesscheck.parse_fen(block["fen"]).fen(): issues.append("diagram does not match its move list")
                else:
                    chesscheck.parse_fen(block["fen"])
            except (ValueError, RuntimeError) as exc:
                issues.append(f"chess block invalid: {exc}")
    if len(article.get("sources", [])) < 1: issues.append("sources required")
    for s in article.get("sources", []):
        if not str(s.get("url", "")).startswith("https://"): issues.append("source URLs must be https")
    issues += compliance(text + " " + article.get("title", "") + " " + article.get("excerpt", ""))
    issues += tone(article.get("title", "") + ". " + article.get("excerpt", ""))
    if len(article.get("title", "")) > 100: issues.append("title over 100 chars")
    if len(article.get("metaDescription", "")) > 170: issues.append("metaDescription over 170 chars")
    issues += originality(text, references or [], max_run=7)
    for other in corpus or []:
        a, b = shingles(words(text), 4), shingles(words(other), 4)
        if a and b and len(a & b) / len(a | b) > 0.3: issues.append("near-duplicate of an existing article"); break
    return {"passed": not issues, "issues": issues}


def twitter_length(text: str) -> int:
    """Calculates Twitter API v2 weighted character count according to standard rules."""
    clean_text = re.sub(r"https?://[^\s]+", "A" * 23, text)
    count = 0
    for char in clean_text:
        if ord(char) < 0x1100 and not EMOJI.match(char):
            count += 1
        else:
            count += 2
    return count


def check_x_post(post: dict, corpus: list[str] | None = None) -> dict:
    """Validates single X (Twitter) post against 2026 algorithmic and compliance standards."""
    renderer.prepare(post)
    issues: list[str] = []
    text = post.get("text", "")
    if not text.strip():
        issues.append("empty text")
    t_len = twitter_length(text)
    if t_len > 270 or len(text) > 280:
        issues.append(f"tweet text is {t_len} weighted chars ({len(text)} raw); limit 280")
    if re.search(r"https?://", text):
        issues.append("root tweet must not contain outbound links to avoid algorithmic reach penalties; use docked_reply instead")
    hook = plain(post.get("hook", "") or text.split("\n")[0])
    if hook and len(hook) > 100:
        issues.append("hook over 100 chars")
    if hook.rstrip().endswith("."):
        issues.append("hook must not end with a period (kill-switch on curiosity/momentum)")
    hashtags = re.findall(r"#\w+", text)
    if len(hashtags) > 3:
        issues.append("more than 3 hashtags; X algorithm penalizes multi-hashtag clutter (keep 2-3 max)")
    issues += tone(text, max_emoji=2)

    docked = post.get("docked_reply")
    if docked:
        docked_text = docked.get("text", "") if isinstance(docked, dict) else str(docked)
        d_len = twitter_length(docked_text)
        if d_len > 270 or len(docked_text) > 280:
            issues.append(f"docked reply text is {d_len} weighted chars ({len(docked_text)} raw); limit 280")
        links = re.findall(r"https?://[^\s]+", docked_text)
        for url in links:
            issues += check_link(url)
        issues += tone(docked_text, max_emoji=2)
        issues += compliance(text + " " + docked_text)
    else:
        issues += compliance(text)
    issues += evidence_claims(post)

    chess_spec = post.get("chess")
    if chess_spec:
        issues += chesscheck.verify_puzzle(chess_spec["fen"], chess_spec.get("solution", []), chess_spec.get("claim"))
        is_puzzle_post = post.get("format") == "puzzle" or (
            post.get("category") == "Tactics" and chess_spec.get("claim") not in ("line_legal", None)
        )
        is_guess_elo = "guess the elo" in (post.get("hook") or "").lower()
        if is_puzzle_post and not is_guess_elo:
            issues += check_puzzle_quality(chess_spec["fen"], chess_spec.get("solution", []), chess_spec.get("claim"))

    if post.get("creative"):
        issues += renderer.check(post)
        size = post["creative"].get("size")
        if size and size != "square":
            issues.append(f"X creative must use 1:1 format (size='square'); got '{size}'")
        studio = post["creative"].get("studio")
        if isinstance(studio, dict) and studio.get("format") != "square":
            issues.append("X Studio creative must use the 1:1 square canvas")

    return {"passed": not issues, "issues": issues}


def check_x_thread(thread: dict, corpus: list[str] | None = None) -> dict:
    """Validates multi-tweet X thread against structure, compliance, and length bounds."""
    issues: list[str] = []
    tweets = thread.get("tweets", [])
    if len(tweets) < 3:
        issues.append("thread must have at least 3 tweets")
    elif len(tweets) > 10:
        issues.append("thread must have at most 10 tweets")

    if tweets and re.search(r"https?://", tweets[0].get("text", "")):
        issues.append("root tweet of thread must not contain outbound links")

    has_allowed_link = False
    for idx, t in enumerate(tweets, start=1):
        t_text = t.get("text", "")
        t_len = twitter_length(t_text)
        if t_len > 265 or len(t_text) > 270:
            issues.append(f"tweet #{idx} is {t_len} weighted chars ({len(t_text)} raw); limit 280 (safe limit 265)")
        hashtags = re.findall(r"#\w+", t_text)
        if len(hashtags) > 3:
            issues.append(f"tweet #{idx} has more than 3 hashtags")
        issues += tone(t_text, max_emoji=2)
        issues += compliance(t_text)
        links = re.findall(r"https?://[^\s]+", t_text)
        for url in links:
            link_issues = check_link(url)
            issues += [f"tweet #{idx}: {e}" for e in link_issues]
            if not link_issues:
                has_allowed_link = True

    if tweets and not has_allowed_link:
        issues.append("final CTA tweet of thread should include an allowed destination link")

    return {"passed": not issues, "issues": issues}

