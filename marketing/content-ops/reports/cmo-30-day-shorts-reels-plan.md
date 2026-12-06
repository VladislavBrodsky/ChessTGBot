# Web3Chess CMO 30-Day Viral Shorts & Reels Plan (5/Day = 150 Videos)

> **Channel**: `Web3Chess Online` (`@web3chessonline`) + Instagram Reels cross-post (`crosspost_reels: true`)
> **Cadence**: **5 Shorts / Reels per day** (`13:00`, `15:30`, `18:00`, `20:30`, `23:00` UTC) = **150 vertical videos over 30 days**
> **Conversion Rule**: **Zero URLs/links in descriptions** (`strip_description_links()` enforced in `pipeline/youtube_publisher.py`). Every video converts viewers via a spoken + visual **Wise CTA** to join the **Web3Chess Telegram bot (link in channel bio)**.

---

## 1. VidIQ & Keyword Research Status

- **Live VidIQ Connection**: **Not connected** via API or MCP in this environment. `discovery.py` supports ingesting an optional manual `--vidiq-csv` export (`state/latest-discovery.json` currently has `vidiq_context: []`).
- **Actionable Keyword Foundation**: Until a manual VidIQ CSV export is dropped in, the 30-day plan uses our existing `reports/vidiq-scan-2026-10-22.md` public discovery scan and `keywords-150.json` (150 unique queries across clusters including `Telegram chess` and `Blitz improvement`), paired with live YouTube Analytics (`daily.py youtube-analytics --days 28`).
- **How to Feed VidIQ Weekly**: Export VidIQ Keyword Inspector / Competitors CSV once a week and run `discovery.py --vidiq-csv <file>` so `cmo.py` / `autopilot.py` automatically weight the highest-velocity hooks and tags.

---

## 2. YouTube Data API Quota & Daily Slot Architecture

Default YouTube Data API v3 quota is **10,000 units/day** (`1,600 units` per resumable upload):
- **5 Shorts/day** = `5 × 1,600 = 8,000 units/day`
- **Headroom** = `2,000 units/day` reserved for metadata optimization (`update_video_metadata`), analytics sync, and A/B title refreshes.

| Slot (UTC) | US East | Europe | Content Pillar | Primary Viral Hook & Keyword Cluster | Wise CTA Angle |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **13:00** | 08:00 | 14:00 | **1. Opening Trap (30-sec)** | `chess opening traps`, `win in 7 moves`, `punish greedy captures` | *"Drill this trap in 3+0 blitz — Web3Chess Telegram bot, link in bio"* |
| **15:30** | 10:30 | 16:30 | **2. Brilliant Sacrifice (`!!`)** | `brilliant chess move`, `queen sacrifice`, `chess tactics` | *"Can you spot the `!!` move under clock pressure? Play in bio"* |
| **18:00** | 13:00 | 19:00 | **3. GM Blunder / Endgame Shock** | `chess blunders`, `grandmaster blunder`, `impossible endgame` | *"Don't hang mate like this — test your blitz vision via bio"* |
| **20:30** | 15:30 | 21:30 | **4. Interactive "Find the Mate"** | `chess puzzle`, `mate in 2`, `find the winning move` | *"Comment the move before the clock hits 0, then play in our TG bot (link in bio)"* |
| **23:00** | 18:00 | 00:00 | **5. Blitz Speed / Pattern Drill** | `blitz chess`, `telegram chess`, `chess improvement` | *"Instant 3-minute blitz matches inside Telegram — link in channel bio"* |

---

## 3. Canvas, Animation & Audio Standards (`shorts_renderer.py` + `audio_studio.py`)

Every Short/Reel renders in **1080×1920 30fps** adhering to the Obsidian Chess / Ink brand (`#000000` void + subtle grain, `#D1FFCA` mint accent, `Barlow Condensed` + `Onest`, centered 9:16 header, Cburnett Staunton SVG pieces, Dual-Action CTA bar):
1. **Kinetic Word-by-Word Headline**: `.hl-word` blur-and-slide stagger (`0.05s` per word over `0.00s–0.45s`) to lock attention in the first half-second.
2. **Animated Tactic Arrow**: SVG `stroke-dashoffset` draw-in (`0.12s–0.42s`) pointing directly to the critical square.
3. **Destination Impact Ring**: Expanding pulse ring (`0.28s–0.95s`) in `#D1FFCA` (mint) on tactical moves or `#E11D48` (crimson) on checkmate.
4. **Brilliant / Mate Stamp (`!!` / `#`)**: Pop-scale badge anchored at the destination corner (`0.24s–0.46s`).
5. **Live Ticking Blitz Clock**: `clock-pill` counts down second-by-second in real time to create authentic blitz urgency.
6. **Voiceover & Mix**: `edge-tts` (`en-US-AndrewMultilingualNeural`, `+6%` pace) with `WordBoundary` millisecond-synced captions, chess move/mate SFX, and `-14 LUFS` sidechain mastering.

---

## 4. 30-Day Execution Roadmap (4 Weekly Sprints)

### Week 1 (Days 1–7 · Videos #1–35): Classic Traps & Immortal Brilliancies
- **Goal**: Establish baseline retention (>70% viewed vs. swiped away) and seed all 5 daily time slots.
- **Content Mix**:
  - Slot 1 (`13:00`): Legal's Mate, Fried Liver, Stafford Gambit, Englund Gambit, Elephant Trap, Lasker Trap, Halosar Trap.
  - Slot 2 (`15:30`): Morphy Opera Queen Sac, Anastasia's Mate, Anderssen's Immortal, Byrne–Fischer (`17...Be6!!`), Levitsky–Marshall (`23...Qg3!!`), Boden's Mate, Smothered Mate.
  - Slot 3 (`18:00`): Kramnik Mate-in-1 Blunder, Petrosian–Bronstein, Deep Blue–Kasparov blunder themes, back-rank oversights, stalemate swindles.
  - Slot 4 (`20:30`): 1-move & 2-move forced mates (`Find the move in 3 seconds`) designed for comment engagement.
  - Slot 5 (`23:00`): 3+0 Blitz pattern drills + Web3Chess Telegram Mini App gameplay hooks (zero-install Telegram chess).
- **CMO Action**: Ensure `idea_bank.py` has >=35 engine-verified entries (currently 15 verified; expand by +20 entries in Week 1).

### Week 2 (Days 8–14 · Videos #36–70): Comment-Bait Puzzles & Blitz Psychology
- **Goal**: Double comment velocity and bio-link clicks by tightening pause-before-reveal timing (`0.4s` dramatic beat before `!!` / `#` stamp).
- **SEO & Metadata**: Rotate `keywords-150.json` `Blitz improvement` & `Telegram chess` clusters into titles (`<60` chars, `#Shorts` tag) and descriptions (3–4 short lines, zero URLs, explicit *"Link in channel bio"* CTA).
- **Analytics Check (Day 14)**: Run `daily.py youtube-analytics --days 14` to rank top-5 hooks by `averageViewPercentage` and `subscribersGained`.

### Week 3 (Days 15–21 · Videos #71–105): Double Down on Top-2 Performing Pillars
- **Goal**: Shift 40% of Week 3 variants toward the top 2 winning hook archetypes from Day 14 analytics (e.g., if `!!` sacrifices outperform opening traps, split Slot 1 into trap-turned-sacrifice hybrids).
- **Cross-Platform**: Verify Instagram Reels (`crosspost_reels: true`) retention and mirror top YouTube Shorts titles into Reels captions with *"Play via link in bio"*.

### Week 4 (Days 22–30 · Videos #106–150): High-Stakes Blitz & Community Conversion Sprint
- **Goal**: Convert repeat viewers into active Web3Chess Telegram bot players.
- **Series Format**: Launch numbered mini-series (`"Day 1/5: Traps Every 1200 Falls For"`, `"3 Moves That Win Instantly"`) to drive channel-page bingeing and bio clicks.
- **Day 30 Audit**: Compare 30-day Shorts views, subscriber growth, and Telegram bot `/start` attribution; lock winning templates for Month 2.

---

## 5. Non-Negotiable Guardrails
1. **Engine Verification**: Every puzzle/trap in `idea_bank.py` must pass `idea_bank.verify(idea)` (0 illegal moves, exact FEN/SAN match) before rendering.
2. **45-Day Non-Repetition**: `cmo_routine.py` enforces 45-day non-repetition across scheduled Shorts/Reels.
3. **Zero Links in Descriptions**: `strip_description_links()` strips any accidental URL before YouTube upload; conversion happens strictly via the spoken/on-screen CTA + channel bio link.
