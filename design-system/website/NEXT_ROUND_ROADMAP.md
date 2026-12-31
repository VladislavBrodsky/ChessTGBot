# Web3Chess Website — Next-Round Improvement Roadmap & Tracker

**Date:** 2026-12-25 · **Scope:** `https://web3chess.online/` (`website/` & `design-system/website/`)

---

## Executive Diagnosis

1. **Production deploy drift (P0):** Live `web3chess.online` was still serving a pre-Dec-14 build (`#C8FF3D` lime footer CTA, old icon dock, `58%` count-up lag) while `origin/main` carried 15+ newer commits. Current CI failures in `pilot-reliability.yml` and `backend` (`ImportError: cannot import name 'LoopOutageMonitor' from 'app.core.async_errors'`) need resolution in the backend workstream to keep CI-gated deploys green.
2. **TON vs GRAM financial copy bugs (P0 — fixed):** Multiple public pages and legal docs mistakenly referred to `"USDT on GRAM"`, `"GRAM Blockchain"`, `"GRAM Connect & CryptoBot"`, `"GRAM wallet"`, and `"Instant TON wallet withdrawal"`. All corrected and guarded by `website/scripts/check-content.mjs`.
3. **Product specificity, consolidated story & subpage craft (P0/P1 — completed):** Added an interactive playable chess puzzle directly on `/` (`MoveOfTheDay` with full 6-piece `StaticChessBoard`), consolidated `HomeWagersSection` into a clean 2-column `ViralBentoShowcase` (`WagersQuickSimulator` + `MatchLifecycleTrace`), unified `/rules` `HeroBoardArt` onto `BoardFrame` + `board` tokens, hid internal `/canvas` from the public footer and sitemap (`noindex`), trimmed nav 7 → 5, removed clipped mobile jump-pills on marketing pages and the mid-desktop floating QR pill, simplified `/fair-play` hero CTAs, restored sentence-case `Onest 600` H1s on long reading/legal pages, and added balanced Tactical Diagram FEN preview strips to `/blog` and Home journal cards.
4. **Alive, Vibing & Ultra-Premium Broadcast Craft (completed):** Added the factual `ArenaPulseRibbon` spec marquee below Hero, highlighted Hero H1 line 2 (`Win real crypto`) in emerald, upgraded `ArenaMatchPreview` into an auto-stepping 4-ply Grandmaster Tactical Replay Theater (3 famous tactical finishes, clickable SAN move-scrub pills, synced clocks, checkmate pill, 44px Play/Pause), added smooth rAF lerp inertia + emerald/brass dark-stage halo to `SculptureMotion`, upgraded `MagicCard` with a masked `1px` emerald border + surface pointer spotlight, synced `AppScreens` pill/bezel highlights, and added opt-in Web Audio wooden piece sounds + dual square highlights to `ChessChallenge`.
5. **Bundle, dependency & CI gate hygiene (Wave 4 — completed):** Replaced `NumberTicker` in `ArenaBento` with zero-dependency `RollingNumber`, deleted 28 redundant component files (`HomeWagersSection`, `GlobeShowcase`, `RewardsBento`, `HomeFactsCard`, `InfoGrid`, `PlayOfferStrip`, `FeatureList`, `ui/ripple-button`, `ChessEcosystemOrbit`, `ShowcaseSkeleton`, and 18 unused `magicui/*` files), removed `framer-motion` and `cobe` from `website/package.json` and regenerated `website/package-lock.json` under npm `10.8.2`, deleted 23 unused `public/avatars/*` files, pruned dead CSS blocks, and promoted `lighthouserc.json` & `lighthouserc.desktop.json` assertions from `"warn"` to `"error"`.

---

## Master Progress Checklist

### Wave 0 — Production Sync & Trust Blockers (P0)
- [x] Unblock backend CI (`Backend (import + pytest)` green on `main`)
- [x] Confirm `https://web3chess.online/` serves `main` HEAD (HTTP 200, live `hero-proof-chip`, `chess-grid-pat-`, `/academy` `GM Replay`)
- [x] Fix all `TON` vs `GRAM` network/wallet/explorer copy bugs (`home.ts`, `wagers/page.tsx`, `terms/page.tsx`, `privacy/page.tsx`, `SettlementBreakdown.tsx`, `wagers.ts`, `howItWorks.ts`, `subpages.ts`, `Footer.tsx`)
- [x] Remove unverified `CryptoBot` and `Instant TON wallet withdrawal` claims (`howItWorks.ts`, `canvas/templates.ts`)
- [x] Add automated `TON`/`GRAM` & withdrawal-policy copy guardrail to `website/scripts/check-content.mjs`
- [x] Remove `/canvas` from public footer, mark `noindex, nofollow`, and exclude from `sitemap.ts`

### Wave 1 — Homepage Playable Chess, Consolidated Wagers & Alive Broadcast Layer (P0/P1)
- [x] Upgrade `StaticChessBoard.tsx` with accurate filled SVGs for all 6 chess pieces (`k`, `q`, `r`, `b`, `n`, `p`), square `highlights`, and `compact` thumbnail mode
- [x] Add immediate playable chess puzzle section (`#challenge`) directly on Home (`/`) before `#app-screens`, with opt-in Web Audio wooden piece sounds and dual square highlights
- [x] Add kinetic factual `ArenaPulseRibbon` spec marquee between Hero and `#challenge` with 44px Play/Pause control and reduced-motion pause
- [x] Upgrade `ArenaMatchPreview` into a 4-ply auto-stepping Grandmaster Tactical Replay Theater (Fried Liver, Morphy Opera Mate, Philidor Smothered Mate) with clickable SAN move-scrubbing, synced clocks, and checkmate badge
- [x] Consolidate overlapping homepage stake/flow chapters: merge `WagersQuickSimulator` into 2-column `ViralBentoShowcase` beside `MatchLifecycleTrace` and delete duplicate `HomeWagersSection.tsx`
- [x] Reframe `AppScreens` header to confident product tour with synced pill-to-phone bezel spotlight and quiet truthful disclosure footer
- [x] Ground 3D hero sculptures with emerald/brass dark-stage halo + pedestal shadow ellipse, smooth rAF lerp pointer inertia (`SculptureMotion.tsx`), and dual-layer `MagicCard` pointer border glow
- [x] Update `viewport.themeColor` in `layout.tsx` to media-aware light (`#f4f3ef`) and dark (`#060608`) values
- [ ] Owner decision: Keep Obsidian Dark default vs switch default to Gallery Alabaster Light
- [ ] Owner decision: Keep `CHESS / Play-to-Earn` wordmark vs refresh to `WEB3CHESS` lockup

### Wave 2 — Navigation, Mobile Chrome & Subpage Craft (P1)
- [x] Streamline primary nav from 7 links to 5 (`How it works`, `Wagers`, `Academy`, `Fair Play`, `Journal`)
- [x] Restrict sticky mobile jump-pill bar in `Nav.tsx` to long reading/reference/studio routes only
- [x] Remove mid-desktop (`1024–1599px`) floating `Scan QR` pill from `QrDockClient.tsx`
- [x] Declutter `/fair-play` hero CTAs to max 2 actions
- [x] Restore sentence-case `Onest 600` H1s on `/blog/[slug]`, `/terms`, and `/privacy`; sync `tokens.json` & `tokens.generated.css`
- [x] Add balanced Tactical Diagram FEN preview strips (`firstArticleFen`) to `/blog` and Home journal cards

### Wave 3 — Real Product Proof & Transparency (P1)
- [x] Add ISR public stats consumer (`website/src/lib/public-stats.ts`, 1.2s timeout, 300s revalidate, `>= 100` threshold, graceful fallback) wired into Home Hero `MetaLine` (ready for backend `GET /api/public/stats`)
- [x] Point Footer `TON Explorer` to configurable `NEXT_PUBLIC_TREASURY_EXPLORER_URL` (`config.ts`, `.env.production.example`, `Dockerfile`, `Footer.tsx`)
- [x] Unify visual board tokens across `HeroBoardArt` (`/rules` upgraded onto `BoardFrame` + `board` tokens + Staunton knight SVG), `FogBoard`, `StaticChessBoard`, and `ChessPositionCard` (`showNotation` prop)

### Wave 4 — Performance, CSS/Dependency Hygiene & Blocking CI (P1/P2)
- [x] Replace `NumberTicker` in `ArenaBento.tsx` with zero-dependency `RollingNumber`
- [x] Delete 28 unused/redundant component files (`HomeWagersSection`, `GlobeShowcase`, `RewardsBento`, `HomeFactsCard`, `InfoGrid`, `PlayOfferStrip`, `FeatureList`, `ui/ripple-button`, `ChessEcosystemOrbit`, `ShowcaseSkeleton`, and 18 unused `magicui/*` files)
- [x] Remove `framer-motion` and `cobe` from `website/package.json` & `next.config.ts` `optimizePackageImports`, regenerate `website/package-lock.json` under npm `10.8.2` (preserving `swc-linux` optional binaries), and verify `npm ci --include=optional`
- [x] Remove dead `pulsating` prop from `PlayButton.tsx` and callers
- [x] Prune 23 unused `public/avatars/avatar-*.jpg` files (retaining `avatar-04.jpg` for articles and `*-social.png` for `SocialImage.tsx` OpenGraph generation) and prune dead CSS blocks (`offer-steps`, `viral-live-badge`, `viral-feed-*`, `viral-volt-*`, `viral-bento-subgrid`, `shine-border`, `vault-asset-legend`, `feature-list`, `globe-*`, `ecosystem-*`)
- [x] Promote `lighthouserc.json` & `lighthouserc.desktop.json` assertions from `"warn"` to `"error"`
- [ ] Optional follow-up: split remaining `globals.css` by domain (< 2,500 lines) and lazy-mount collapsed `<details>` content if future Lighthouse budgets tighten

### Wave 5 — Grandmaster Broadcast & Interactive Delight (Completed 2026-12-25)
- [x] Extracted opt-in tactile wooden chess audio synthesizer (`website/src/lib/chess-audio.ts`) with layered move thock, capture snap, soft error double-tap, and Grandmaster C-major checkmate chime
- [x] Upgraded `StaticChessBoard.tsx` with SVG tactical attack arrows (`win` emerald & `sacrifice` tournament brass) and destination arrival settle micro-animation
- [x] Added live broadcast Evaluation Bar (`+0.3 → +4.6`, `+M2 → #`), tactical arrows, checkmate confetti burst, opt-in SFX toggle, and `ArrowLeft`/`ArrowRight` keyboard scrubbing to `ArenaMatchPreview.tsx`
- [x] Upgraded `ChessChallenge.tsx` with chess.js legal-move destination dots & capture rings, brass visual hint highlight, session-local solve stopwatch, and 3/3 Mate-in-1 Mastery banner with emerald+brass `Confetti`
- [x] Added zero-dependency keyboard-first `⌘K` / `Ctrl+K` Quick-Jump `CommandPalette.tsx` wired into `Nav.tsx` (desktop/sticky header triggers + mobile drawer row) covering Quick Actions, all 8 public routes, and featured verified strategy guides

### Wave 6 — Mobile Lighthouse CI Recovery, Subpage Parity & Light-Theme Audit (Completed 2026-12-26)
- [x] Re-engineered `GlyphMatrix` (`website/src/components/magicui/glyph-matrix.tsx`) for post-LCP idle boot (`requestIdleCallback` + interaction fallback), `dpr=1`, `24px` mobile grid, `180ms` tick, and incremental dirty-cell painting (`~50×` fewer `fillText()` calls/frame)
- [x] Collapsed `ChessGridPattern` (`chess-grid-pattern.tsx`) from 64 `<rect>` children → 8 SVG children using a 2×2 `<pattern>` tile + 6 pulsing overlays
- [x] Collapsed compact `StaticChessBoard` (`BlogCard` thumbnails) into a single unified inline `<svg>` with `<pattern>` squares + `<use href>` piece symbols (`~5×` fewer DOM nodes)
- [x] Lazy-activated `RollingNumber` 11-slot odometer strips on first value change (flat single node on SSR/first paint while still smoothly rolling from `fromValue` on the very first click)
- [x] Dynamically imported below-the-fold `AppScreens` and `ArenaBento` on `/how-it-works` and scoped `content-visibility: auto` to collapsed `.home-extra-details:not([open]) > .viral-bento-pair`
- [x] **Verified blocking Lighthouse CI results (all 4 routes green):**
  - Mobile `/` Performance: **`62` → `89`** (+27 pts), TBT: **`1,290 ms` → `100 ms`** (−92%), DOM: **`1,851` → `1,359`**, Desktop: **`99`** (`0 ms` TBT)
  - Mobile `/how-it-works`: **`77` → `100`** (+23 pts, `0 ms` TBT, `1.7 s` LCP), Desktop: **`100`**
  - Mobile `/wagers`: **`89`** (`110 ms` TBT, `753` DOM), Desktop: **`99`**
  - Mobile `/academy`: **`90`** (`90 ms` TBT), Desktop: **`99`**
- [x] Re-homed `ArenaMatchPreview` (4-ply Grandmaster Tactical Replay Theater + Broadcast Eval Bar + SVG arrows) onto `/academy` as a lazy-loaded `GM Replay` tab inside `AcademyPracticeTabs.tsx`
- [x] Unified icon-paired `.hero-proof-chip` benefit pills across `/how-it-works`, `/rules`, and `/fair-play` (matching Home & `/play`), and wired opt-in wooden piece audio (`SFX off/on`) into `OpeningStepper.tsx` and `FairPlayVerifier.tsx`
- [x] Verified rendered screenshots across Dark and Light themes (`1440×900` & `390×844`) — kept `public/brand/chess-crown-source.png` as documented build source in `GENERATION.md` (zero runtime load)

### Wave D — Live Verified Public Stats & Flake-Resistant Blocking CI (Completed 2026-12-29)
- [x] Built cached, read-only, non-PII `GET /api/v1/public/stats` endpoint (`backend/app/api/v1/endpoints/public_stats.py`, mounted in `backend/app/main.py`) with 5-minute process-local + Redis caching, `Cache-Control: public, max-age=300, stale-while-revalidate=60`, and 5 passing tests (`backend/tests/test_public_stats.py`)
- [x] Re-wired `getPublicPlatformStats()` (`website/src/lib/public-stats.ts`) into Home's `.hero-proof` benefit pills (`website/src/app/page.tsx`) with graceful `null` fallback and zero build-time fetch
- [x] Restored blocking `"categories:performance": ["error", { "minScore": 0.78 }]` in `website/lighthouserc.json` with `numberOfRuns: 3` median aggregation to eliminate shared-runner cold-start flakes

### Wave 7 — Production Audit Rebuild, IA & Deduplication (Completed 2026-12-29)
- [x] Fixed mobile pill clipping (`.legal-jump-rail` wrapped on Footer, `/terms`, `/privacy`) and desktop `/academy` `Core Repertoire` chip truncation (`.roadmap-concepts` wrapped)
- [x] Unmounted closed `<Modal>` dialogs (`if (!open) return null`) removing hidden zero-size images on `/`, and widened `.arena-pulse-track` desktop edge fade (`48px`)
- [x] Deduplicated `/how-it-works` (replaced `ArenaBento` with `ComparisonMatrix` and removed redundant `EscrowFlowDiagram` in favor of a `/wagers#flow` cross-link)
- [x] Rebuilt `/wagers` `#flow` with always-visible 4-step `WalletRailsWalkthrough`, tucked secondary `EscrowFlowDiagram` into a clean `<details>` disclosure, and added a `/referrals` cross-link
- [x] Launched dedicated `/referrals` page (6-tier `2%` pool, `AffiliateNetworkCard`, `InstantDuelInvite`, anti-collusion safeguards, FAQs, JSON-LD) wired into `sitemap.ts`, `Footer`, `CommandPalette`, `Nav`, `ViralBentoShowcase`, and `check-seo.mjs`
- [x] Surfaced `Rules` (`/rules`) in top navigation (`home.nav`), added unified cross-platform account strip on `/play`, wired 4-card `FairPlaySafeguards` onto `/fair-play`, clarified `BlogFeed` EN vs total language counts (`View all`), added Support & Contact sections to `/terms` & `/privacy`, and wired first-party social bio short-links in `next.config.ts`

### Wave 8 — Mobile Architecture, Thumb-Zone Navigation & Flat-Surface Overhaul (Completed 2026-12-30)
- [x] Rebuilt mobile navigation: compact `56px` mobile top header with visible `Play` CTA, persistent floating thumb-zone bottom dock (`Home`, `Wagers`, `Academy`, `More`, `Play`), and native Bottom Sheet `<dialog>` (2×2 primary grid, grouped Learn/Integrity links, Search, Theme toggle)
- [x] Fixed `Dock` pointer magnification vertical-jump bug (`dock.tsx` gated to `>= 768px`, `disableMagnification` on grid docks)
- [x] Flattened triple-nested mobile cards in both Dark and Light modes across `InstantDuelInvite` (split `Send` + `Copy` row, wrapped badge), `FirstThreeChallenge` (inline 3-step micro-rail + single bottom CTA), and `HomeShowcaseHub` (hairline-divided 3-col KPI strip, flat Clock examples, removed duplicate mobile green CTA)
- [x] Unified mobile `.editorial-title` to flush-left sentence-case `Onest 600` (`24–30px`) with calibrated `15px` mobile leads and `22px` section padding
- [x] Unblocked `Frontend browser E2E` CI (`frontend/e2e/lobby.spec.ts` `22/22` passed) alongside Desktop `100/100/100/100` & Mobile `87–90 / 100 / 100 / 100` Lighthouse CI

### Wave 9 — Centered Mobile Display Parity, Minimalist Copy & Math-First Subpages (Completed 2026-12-30)
- [x] Restored centered uppercase `Barlow Condensed 700` mobile `.editorial-title` display titles (`clamp(1.75rem, 6.8vw, 2.25rem)`) + centered eyebrows/leads/actions on `<768px`, keeping financial ledgers & card rows flush-left
- [x] Stripped verbose fluff across Home viral modules (`FirstThreeChallenge`, `InstantDuelInvite` visual math ticket, `HomeShowcaseHub`) and flattened `HomeAcademySection` 5 nested boxes into 1 hairline-divided card
- [x] Rebuilt `/wagers`: added above-the-fold mobile Winner Payout summary banner & wrapped 3×3 preset grid in `WagerDemo`, removed redundant `SettlementBreakdown` duplicate, collapsed `WalletRailsWalkthrough` into 1 divided card on `<640px`
- [x] Compacted subpages on mobile: tab-filtered `AcademyRoadmap` active card (`<768px`), single divided card for `FairPlaySafeguards` (`<640px`), tightened `/play` 2×2 account strip (removing redundant 3-item guarantee bar) & `/referrals`

### Wave 10 — Forensic 33-Bug CSS Cascade, Centering, Mobile Chrome & Module Parity Pass (Completed 2026-12-30)
- [x] Resolved all mobile centering & specificity collisions (`0px` center delta across all 11 routes): moved mobile flat-surface & unified rail overrides to end of `globals.css` (after `hues.css`), fixed `items-end` utility overrides on `HomeJournalSection`/`RelatedGuides`/`how-it-works`/`wagers`, fixed `.page-hero .hero-proof` specificity and bare `HeroContext` `.site-badge` centering, fixed `PageFinalCta` `justify-items-start` and `<1024px` `.faq-intro` centering
- [x] Enforced strictly 1-line centered 3-chip `.hero-proof` rails across all 9 hero routes (`flex-wrap: nowrap` `<640px`, 3 concise pills max) and removed the orphaned `"18+"` sub-line in `/wagers` hero
- [x] Removed opaque `[data-mobile-cta]` slab behind the floating bottom dock, suppressed redundant sticky mobile `Play` + `Menu` header (keeping only slim jump rail on long reading routes), and mounted `<MobileCta />` on `/play`, `/terms`, and `/privacy`
- [x] Rebuilt `MatchLifecycleTrace` on `MagicCard` with 4-stage chromatic pipeline bar + live `$5 + $5 → $10 pot / $9.50 win · 0% draw fee` math strip matching `WagersQuickSimulator`; converted `FairPlayVerifier` topics to clip-free 2×2 grid & `PieceMovementExplorer` pieces to clip-free 2×4 grid; consolidated `/fair-play` bottom action cards into one compact 2-panel card
- [x] Purged decorative glowing `hue-dot` badges across 10 static components, fixed dangling `aria-describedby` & duplicate mobile `$9.50` winner box in `WagerDemo`, fixed `MatchRules` `hidden sm:flex`, centered Desktop `/terms` & `/privacy` (`max-w-4xl mx-auto`) without duplicate eyebrow icons, synced dynamic `BLOG_POSTS.length` (`41 Guides`) on `/blog`, and removed non-interactive `onClick` on `AcademyRoadmap` `<article>`

### Wave 11 — Quiet Power Minimalist Redesign of 5 Core Homepage Modules (Completed 2026-12-31)
- [x] Distilled `MatchLifecycleTrace`, `InstantDuelInvite`, `FirstThreeChallenge`, `HomeShowcaseHub`, and `HomeAcademySection` using Linear/Apple minimalism — cutting competing elements ~60%, eliminating nested containers, pill/icon-box spam, and duplicated KPI walls
- [x] Lifted `HomeShowcaseHub` heading onto the open canvas to break monotonous card-on-card stacking, lowered `.site-glyph-backdrop` opacity (`0.34` dark / `0.24` light) for calm typographic legibility, and tuned mobile section breathing rhythm (`1.75rem`)
- [x] Verified `0px` horizontal overflow, `9,703px` mobile `/` scroll height (−865px vs pre-Wave 10), zero truncation on `390px` cards, all 4 Node regression tests, `seo:check` (54 pages), `ui:check --compiled`, and 16/16 blocking Mobile & Desktop Lighthouse CI runs green
