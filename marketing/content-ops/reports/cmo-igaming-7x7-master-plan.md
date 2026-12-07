# Web3Chess 7×7 iGaming CMO & Creative Art Director Master Plan

> **Objective**: Scale organic acquisition from YouTube Shorts (30–55s & 60–120s), Instagram Reels, and 16:9 Telegram Broadcast Videos into the Web3Chess Telegram Mini App (`@Web3ChessBot` / `Web3Chess.online`).
> **Architecture**: **7 Content Categories × 7 Visual Canvas Archetypes × 18 Canvas Variants = 126 distinct, brand-compliant visual treatments** (`CANVAS_ARCHETYPES` + `list_canvas_catalog()` in `pipeline/shorts_renderer.py`).

---

## 1. The 3-Stage iGaming Organic Funnel (TMA Arbitrage Playbook)

Traditional Meta/Google ad networks restrict real-money/prize gaming ads. Our organic short-form engine turns **chess entertainment** into **zero-friction Telegram Mini App activations**:

1. **Top of Funnel — Scroll-Stopper Hook (0–3s)**:
   - Pattern interrupt using curiosity gaps (*"Is this the easiest trap as white?"*), extreme stakes (*"\$500 on the clock — 20 seconds left"*), contrarian takes (*"ICBM Gambit is overrated"*), or blunder warnings (*"Don't develop your Queen too early"*).
2. **Mid Funnel — Dopamine Payoff & Comment Velocity (3–25s / 60–90s)**:
   - Kinetic word-by-word headlines, SVG draw-in tactical arrows, mint/crimson impact rings, `!!`/`#` stamps, board micro-pulse, and natural orator narration (`en-US-AndrewMultilingualNeural` + `-14 LUFS` sidechain beat).
   - **Algorithm Trigger**: Invite viewers to comment the winning move or debate the line before the clock hits `00:00`.
3. **Bottom of Funnel — Frictionless TMA Conversion**:
   - **YouTube Shorts / IG Reels**: Zero links in description (`strip_description_links()`). Spoken + on-screen **Dual-Action CTA Bar** directs viewers to the **channel bio deep link** (`?start=yt_shorts` / `?start=ig_reels`).
   - **Telegram 16:9 Videos (`20:00Z`)**: Native `sendVideo` (`1920×1080`) with 1-tap inline WebApp button (`Play a free game` → `t.me/chess_matbot/Web3Chess?startapp=...`).
   - **UGC Streamer Ads (`ugc-500-match-stream`)**: Dual streamer webcam PiP cards (`@AlexBlitz` vs `@VikaChess`), `$500 PRIZE · 1.4K LIVE`, winner celebration (`+$500 PRIZE`), and `Web3Chess.online ↗` CTA + compliance line (`Free & USDT matches · 18+ where permitted`).

---

## 2. The 7 Content Categories × 7 Canvas Archetypes (18 Variants Each = 126 Presets)

| # | Category | Canvas Archetype | Accent Token | Orator & Visual Direction | Conversion Angle |
|---|---|---|---|---|---|
| **1** | `Tactics` | `tactical-clash` | `#D1FFCA` Mint | Fast 30s calculation drills, `!!` brilliant stamps, clean Ink spotlight | *"Can you spot this under 3-min blitz pressure?"* |
| **2** | `Openings` | `trap-alert` | `#F59E0B` Amber | Warning eyebrow, greedy-capture punish, high-contrast trap arrows | *"Never fall for this trap again — drill it live"* |
| **3** | `History` | `immortal-cinema` | `#FBBF24` Gold | 60–120s documentary pacing (Morphy 1858, Tal 1959, Reti 1910) | *"Play historic lines against live opponents"* |
| **4** | `Psychology` | `psych-clock` | `#FB7185` Crimson | Ticking low-clock panic (`00:18`), premove & tunnel-vision traps | *"Beat the clock, not just the board"* |
| **5** | `Endgame` | `endgame-master` | `#38BDF8` Steel Cyan | Precision Lucena/opposition calculations, surgical eval-bar swings | *"Convert won endgames in 60s bullet"* |
| **6** | `Product` | `ugc-live-arena` | `#D1FFCA` + Live PiP | Dual UGC streamer cams, `● LIVE` badge, `$500 PRIZE` winner toast | *"Zero-download Telegram Arena · Play free or USDT"* |
| **7** | `Chess Debate` | `debate-poll` | `#A78BFA` Violet | Contrarian hot takes & 3s poll hooks (*"Genius or blunder?"*) | *"Comment your move, then prove it on the board"* |

Each archetype renders across **18 deterministic canvas variants (`v01..v18`)** combining 3 spotlight geometries (`50% 18%`, `50% 52%`, `24% 32%`), 3 board frame styles (`glass-sharp`, `mint-rim`, `cinema-depth`), and 2 header treatments (`impact-stack`, `editorial-tight`).

---

## 3. Continuous Analytics & VidIQ Optimization Loop

1. **Weekly VidIQ Boost Refresh**: Export Keyword Inspector & Outliers CSVs into `reports/vidiq-exports/` and run `discovery.py --vidiq-csv`.
2. **Automated Theme Weighting (`pipeline/theme_weights.py`)**: Every 6 hours, `theme_weights.py` joins published Shorts IDs with YouTube Analytics (`60%` `avg_view_duration_seconds` + `40%` `log1p(views)`) and re-ranks upcoming slots toward the highest-retaining categories and archetypes while enforcing a diversity penalty against back-to-back repeats.
3. **Daily Output Cadence**:
   - **YouTube Shorts (+ IG Reels)**: **5/day** (`13:00`, `15:30`, `18:00`, `20:30`, `23:00` UTC = `8,000 / 10,000` API units).
   - **Telegram Channel**: **2 static posts** (`09:30Z` Tactics, `15:30Z` Academy) + **1 widescreen 16:9 story/strategy video** (`20:00Z`).
