# Content engine audit: 2026-11-27

Branch `feat/viral-content-engine` (off `201863de1c`). The live daemon runs from the shared checkout (branch `feat/organic-keywords-rag-youtube`), so the engine goes live when that checkout moves to this commit. The Studio canvas changes reach web3chess.online through `main`.

## Findings

### 1. The YouTube posts invent what the videos contain (critical)

The old `draft_viral_youtube_breakdown` wrote a timestamp, a "key tactical lesson" credited to the creator, and a board position for every video. None of it came from the video. Live examples:

- `2026-11-27-tg-3` (published 19:30 UTC): "Gukesh vs Sindarov FIDE showdown…", with an invented timestamp.
- `2026-11-28-tg-3` (**approved, sends 19:30 UTC on Nov 28**): "Key tactical lesson from chess24 at [14:20]", an unrelated FEN under "Spot the winning move", and the video title printed twice.
- `2026-11-29-tg-3`: the CMO rejected it, so the slot is empty.

Misattributing a lesson to a named creator is the kind of post that gets a channel reported, and it breaks the "no invented quotes" rule in `brand.TOV`.

### 2. Reach, not copy, is the bottleneck

The channel has 62 subscribers, 3 to 9 views a post and no reactions. Better posts raise the rate per viewer. They cannot create viewers, so the growth actions below matter more than any template.

### 3. Engagement mechanics were weak

Puzzles asked people to react with an emoji per move (❤ Qh5 🔥 Qd7). Reactions are not a vote, and nobody used them. Telegram's native quiz poll takes one tap, shows the answer and keeps a score.

### 4. The canvas had one layout and an off-message wordmark

The Studio engine drew every promotional canvas the same way. The wordmark on every canvas reads "CHESS / Play-to-Earn", which contradicts the copy rules (see [POSITIONING.md](../POSITIONING.md#open-decision-the-play-to-earn-wordmark)).

### 5. Data sources

- Discovery reads YouTube's public Atom feeds, which YouTube's `robots.txt` disallows. `discovery.py` already supports `YOUTUBE_API_KEY` (YouTube Data API v3), the sanctioned route.
- vidIQ has 3 credits left, so the trend and outlier tools cannot run. This audit used the discovery feed plus oEmbed checks instead.
- `ANTHROPIC_API_KEY` is not set, so the AI writer refuses every brief ("writer refused the brief") and the pipeline runs only on the written libraries.

### 6. Blog: "5–7 viral SEO articles a day" is not happening, and should not

- Articles published: 37 on `main`. The latest batch of 4 (Nov 21, including the RU and ES guides) sits on an unmerged branch, so it is not live.
- The article pipeline is in `review` mode: every article waits for a person and a push to `main`. With no API key the writer produces nothing anyway, so the current rate is about 0 a day.
- The RU and ES articles render without `lang` or `hreflang`, so Google treats them as English pages.
- Search Console (28 days): 27 pages indexed, 32 discovered but not indexed, 6 clicks, average position 31.4.

Publishing 5 to 7 generated articles a day on a domain at this stage would match Google's scaled-content-abuse policy, and with 32 pages already waiting to be indexed, more pages would not be crawled anyway. Recommended instead:

1. Merge the pending Nov 21 batch and fix `lang`/`hreflang` for RU and ES.
2. Build one World Championship 2026 hub page that the video posts and articles link to. That is the topic people are searching this month.
3. Publish at most one strong article a day, each answering a real Search Console query, with original positions.
4. Earn links: chess clubs, Telegram chess directories, creator collaborations.

## What the branch changes

| Area | Change | Files |
|---|---|---|
| Video posts | Real videos only. Candidates from discovery plus a vault of 10 oEmbed-verified videos. Each pick is re-checked live through YouTube oEmbed and ranked by reach, velocity, outlier and event signals. The post states only real metadata (channel, views, age) and shows Telegram's inline player above the text. No repeats, no second recap of the same World Championship game within 10 days, no gambling, crypto or tragedy titles, English only for now. | `pipeline/videos.py`, `pipeline/video_vault.json` |
| Freshness | A video slot due within 5 hours is re-picked once if a clearly better video appeared (score +8). The swapped draft goes back through the CMO and the gate. | `videos.refresh_due`, `autopilot.py` |
| Publish safety | A video that oEmbed reports removed or private is not sent. The inline-player preview and the quiz are part of the approval hash. | `telegram_publisher.py`, `gate.py` |
| Puzzle quiz | Every bank puzzle is followed by a native Telegram quiz (one right answer, plausible wrong moves that do not also mate, explanation from the real line). | `library.quiz`, `telegram_publisher._send_quiz` |
| Cadence | 4 posts a day: 09:30 puzzle and quiz, 12:45 video, 16:00 lesson, 19:30 video. Gaps stay at least 3 hours. | `pipeline/config.json` |
| Canvas | Two new Studio layouts from the references, `stat` (giant true figure) and `spotlight` (Mini App on a phone, glass cards, pill action), plus `*accent*` headline markup. The editor gained the controls. Old projects render unchanged. | `website/src/components/creatives/*`, `pipeline/renderer.py` |
| Brand spotlight | One product post a week (Sunday 16:00) rotating seven canon facts on the new layouts, with no money talk. | `pipeline/spotlight.py`, `config.json` `format_overrides` |
| Positioning | One-liner, pillars with canon proof, weekly mix, visual rules, proposed channel bio. | [POSITIONING.md](../POSITIONING.md), `templates/CANVAS_STYLE_GUIDE.md` §9 |
| Fixes found on the way | The image URL pill picked up a third-party link from the docked reply. A video slot that fell back to a lesson could repeat the day's Academy lesson. | `renderer._destination`, `orchestrator._academy_lesson` |

![The seven brand spotlight canvases and the light phone layout](canvas-layouts-2026-11-27.jpg)

## Verification

See the commit message for the final counts. Run locally (no GitHub CI): the full content-ops unittest suite, website typecheck, ESLint on the Studio folder, `ui:check`, the production build, the Creatives smoke render, and pipeline renders of all seven spotlight posts and an Academy lesson.

## Owner actions, in order of impact

1. **Decide on Nov 28 tg-3** before 19:30 UTC: apply this branch to the daemon and rebuild Nov 28 and 29, or at least reject that post.
2. **Grow distribution**: a "Join the channel" step in the bot's `/start` reply and the Mini App home, channel links on web3chess.online, and swaps with other chess channels.
3. **Set `YOUTUBE_API_KEY`** so discovery stops reading the disallowed Atom feeds.
4. **Set `ANTHROPIC_API_KEY`**, or accept that the engine runs only on its libraries.
5. **Replace the "Play-to-Earn" wordmark subline.**
6. **Blog**: merge the Nov 21 batch, fix hreflang, build the World Championship hub.
7. **Top up vidIQ** if trend research should keep using it.
8. **Update the channel bio** (text in POSITIONING.md).
