# Web3Chess positioning

Written 2026-11-27. [STRATEGY.md](STRATEGY.md) covers audiences, series and search. This page fixes what we say we are, which proof backs each claim, and how the canvases look. Every agent prompt, brief and creative should agree with it.

## One line

**Chess that lives in your Telegram chats: play a friend in one tap, practise free every day, and follow the games everyone is talking about.**

Short form for canvases and bios: *Your chat. Your chess.*

## What we are, and what we are not

| We are | We are not |
|---|---|
| A skill game: speed chess against friends, the Free Coach and other players | A way to make money. No income, profit or "earn" language, ever |
| Inside Telegram and the browser, with no install | An app-store download, a wallet tutorial, or a crypto project that happens to have chess |
| A daily habit: one verified puzzle, one lesson, the week's best chess videos | A news wire. We pick and frame; we never invent what a video or game contains |
| Fair by construction: the server checks every move and keeps every clock | A product that asks for trust it cannot show |
| For adults only when money is involved: optional USDT matches, 18+ where permitted, rules shown up front | A product that leads with stakes. Money appears only in match-rules posts, always with the disclosure |

## Pillars and the proof behind each

Each claim below restates a `verifiable_claims` entry in [knowledge/project_and_industry_canon.json](knowledge/project_and_industry_canon.json). If a claim is not there, it does not go on a canvas.

1. **Play where you already are.** No app store download: Web3Chess opens inside Telegram or the browser. Friend challenges are one-tap links that work in any chat or DM. (`canon_web3chess_architecture`)
2. **Get better a little every day.** The Free Coach and the Academy (puzzles, opening traps, endgames) are free and need no deposit. Every puzzle position is checked with python-chess and chess.js before it is posted. (`canon_web3chess_free_coach_academy`)
3. **Fair by design.** Move validation and game clocks live on the server, so pausing or reconnecting cannot change the time. (`canon_web3chess_architecture`)
4. **Follow the game.** We post the chess videos people are actually watching, verified to exist through YouTube oEmbed, with the creator credited and the inline player in the post. (`pipeline/videos.py`)
5. **Optional adult matches, transparent rules.** 95% of a decided match's pot goes to the winner (3% platform, 2% referral). This appears only in match-rules content, always with: *USDT matches are for adults (18+) where permitted. You can lose your stake.* (`canon_web3chess_wager_rules_18plus`)

## Voice

The voice is set in `pipeline/brand.py` (`TOV`) and enforced by QA. In short: a chess-literate friend with a point of view. Name the move and the square, give the reader something to try, one idea and one call to action per post. No hype, no fake urgency, no invented numbers or quotes, at most three emoji, and no headline ends with a period.

## The weekly Telegram mix

4 posts a day at 09:30, 12:45, 16:00 and 19:30 UTC, 28 a week:

| Slot | Format | Why it is there |
|---|---|---|
| 09:30 | Puzzle from a real game + native quiz poll | Interaction: the quiz is one tap to answer, and it is the channel's best engagement lever |
| 12:45 | Viral chess video, inline player | Reach and timeliness. Refreshed up to 5 hours before sending if a clearly better video appears |
| 16:00 | Academy lesson (Sunday: brand spotlight) | Teaching, plus one product fact a week |
| 19:30 | Second viral chess video | Evening audience. Never the same video or the same World Championship game twice in 10 days |

The brand spotlight is the only product post in the week (1 of 28). It rotates seven canon facts on a 49-day cycle (`pipeline/spotlight.py`).

## Visual system

The three reference posters map onto the Studio layouts in `website/src/components/creatives`:

| Reference | Studio layout | When the pipeline uses it |
|---|---|---|
| Dark fintech poster with a phone mockup, accent second line and pill CTA | `spotlight`: headline, glass proof cards, the Mini App on a phone, round pill action | Product and Engineering posts |
| Stat-card grid: giant number, label chip, logo bottom-left | `stat`: one figure shown huge, label chip top-left, wordmark bottom-left | Any creative with `creative.stat` (a true figure, at most 12 characters) |
| Black and neon-green templates with highlighted keywords | `*accent*` markup in every Studio headline: mint text on ink, a mint marker on light surfaces | All layouts, matching the board templates |

Rules that do not bend:

- A chess position is only ever drawn by the board renderer (`marketing/templates/tg`), so its squares match the verified FEN. The phone mockup shows an illustration, never a position.
- The figure on a stat card must be a canon fact, and the canvas check refuses a figure that differs from the reviewed `creative.stat`.
- Palette: ink `#0A0A0A`, mint `#D1FFCA`, canvas `#E5E5E5`, paper `#FFFFFF`. Type: Barlow Condensed for headlines, Onest for everything else.
- The URL pill names our own destination (`t.me`, `web3chess.online`, `app.web3chess.online`), never a third-party link.

## Open decision: the "Play-to-Earn" wordmark

The shipped wordmark (`website/public/brand/w3chess-logo.svg`) reads **CHESS / Play-to-Earn**, and it is on every Studio canvas. It contradicts the positioning above and the copy rules that refuse earning claims, and "play-to-earn" is exactly the framing app stores and regulators scrutinise. Recommended: a wordmark variant with *Speed chess in Telegram* or no subline, swapped in `website/public/brand/`. Changing the brand mark is the owner's decision, so the engine has not changed it.

## Channel bio (proposed)

> Daily chess puzzles you answer in a quiz, the week's most-watched chess videos and short lessons. Play a friend in one tap: t.me/chess_matbot/Web3Chess

The bio is 151 characters, within Telegram's 255-character limit for a channel description.
