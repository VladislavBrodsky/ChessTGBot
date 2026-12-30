# Web3Chess Website: DESIGN.md

**System:** Concrete Poster (Dayos / Refero style ee403055), *"brutalist editorial showroom on warm gray"*
**Version:** 2.25 · 2026-12-25
**Scope:** the public marketing website for Web3Chess (web3chess.online).
**Not in scope:** the Telegram Mini App in `frontend/`, which keeps **Obsidian Chess** ([`BRAND_DESIGN_SYSTEM.md`](../../BRAND_DESIGN_SYSTEM.md)).
**Reference:** Dayos (dayos.com) via Refero Styles (`ee403055-480e-4bd4-9216-07c9ae2dde2e`).

| File | What it is |
|---|---|
| [UI_ACTION_PLAN.md](UI_ACTION_PLAN.md) | Live findings, priorities, route coverage and release criteria |
| [QA.md](QA.md) | Current test matrix and historical verification |
| `DESIGN.md` | This spec: foundations, components, pages, voice, build plan |
| [`DAYOS_AUDIT.md`](DAYOS_AUDIT.md) | Current Dayos / Refero audit and its translation to Web3Chess |
| [`REFERENCE_AUDIT.md`](REFERENCE_AUDIT.md) | Historical Fold audit; superseded for the shipped website |
| [`tokens.json`](tokens.json) | Source of truth for tokens (W3C DTCG format) |
| [`theme.css`](theme.css) | Tailwind v4.1 theme: primitives, semantic roles, surfaces, base styles, utilities. Verified to compile. |
| [`tokens.ts`](tokens.ts) | Typed tokens for JS: motion, board, breakpoints, z-index, locales |

---

## 0. How to use this document

### Current website rules • 16 December 2026

These rules supersede conflicting historical examples below. The [implementation plan](UI_ACTION_PLAN.md) distinguishes local changes from follow-up work. The website uses its own Fog Board tokens and current poster typography in both light and dark themes. Validate both surfaces. Never use the Mini App stylesheet to achieve the website dark theme.

**Hierarchy.** Use one main target, one descriptive H1 and a clear primary action. On Home below 768px, place context → heading and lead → primary and secondary actions → highlights → sculpture and reward disclosure. Keep the GRAM and USDT line together and show “Withdrawals are separate” on phones. At 768px and above the caption belongs under the right-hand sculpture. A balance credit never implies a wallet withdrawal. Supporting PageHero uses the same content-first order, with a two-column layout from 768px.

**Give the primary action visual priority.** Home and guide hero actions are static until interaction. Use MetaLine for supporting facts, section numbers only for major chapters and a split closing action for the two destinations. Keep overview content on the page surface. Avoid nested frames and repeated glow effects.

**Protect reading and editing.** Omit the fixed Play prompt on legal pages and Canvas. Yield space during input and FAQ interaction. Use native buttons with aria-pressed for persistent choices. Restore focus after search reset and expose selectable text when copying fails.

**Keep previews truthful.** Label the Fair Play demonstration as an example. Render Canvas thumbnails and final files with the same renderer. Await assets, export the latest edits without guides and surface rendering failures.

**Phone artwork and reading order.** Keep the marketing sculpture after the content and actions. Below 640px the shared guide scene and loading placeholder share a width cap of clamp(120px, min(42vw, 21svh), 176px); Home uses its bounded 200px art surface. On article pages give the headline priority over optional covers below desktop width. Name the category once in the breadcrumb. Keep source rows and contents links at least 44px tall at default text size. Reserve space for dates, title, summary, author and mobile contents in the loading state.

**Choose the smallest useful container.**

| Purpose | Implementation | Constraints |
|---|---|---|
| Route | `shell-wide` or `shell-prose` with `page-flow` | Symmetric safe gutters, no second page gutter inside |
| Section | Index where useful, heading, short lead, content | Leave the shell open unless a shared background communicates grouping |
| Related facts | Divided list, FeatureList or InfoGrid | One Card. Separate rows with a line or space. Avoid a bordered box per fact |
| Independent content | Card, DetailCard, BlogCard | Default inset 20 / 24 / 28px at base / 640 / 1024. Detail cards cap at 24px. 20px phone radius, 24px from 640. Allow wrapping, keep numerical units intact |
| Interactive workspace | One owner for controls, stage, status and help | Use a bounded media ratio and `data-interactive-workspace` where the floating CTA could obstruct a task. Keep headings and actions outside clipping regions |
| Overlay | Shared Modal or native dialog | Label it, trap focus, support Escape, restore focus and preserve the underlying selection |

**Rails.** SnapRail owns scroll measurement and controls for related posts, ArenaBento and AppScreens. DetailGrid uses a readable vertical stack below 768px, no mobile carousel, and no decorative card numbering. The breakpoint must match the actual CSS grid transition (640, 768 or 1024px). Only a scrolling track receives a tab stop and carousel description. Count distinct reachable views. Support touch, Previous/Next, Left/Right and Home/End on the track. Never intercept shortcuts on child controls. Below or at 360px of bar space retain the count and arrows, hiding markers. Use `--control-sm` for 44px targets. Settlement controls use the enclosing header width. At 23rem or less, lay out four outcomes as two pairs and three choices in equal columns.

**Loading.** Use the server-rendered RouteSkeleton and its home, guide, play, article, legal or studio variant. Each route can provide the next content slot. Reserve the 80px header and main target immediately. Use one status outside the busy region, decorative shapes hidden from assistive technology and no fake interactive controls. In normal motion the route fades in after 150ms and the sheen runs three 1.6s passes. Reduced motion presents static geometry immediately. Retain visible data during refresh. A delayed response needs a recovery path if it fails.

**Interaction.** A link may lift on a fine pointer. A static information card should stay still. Preserve visible keyboard focus, a non-color indication of selection and one meaningful action per control. Route code owns content. Shared components own geometry and interaction. Keep component-specific rules in their existing layer and test the compiled CSS.

### Design System 3.0: Grandmaster Editorial • 22 December 2026

Replaces the fragmented Concrete Poster / Electric Lime / Generic Dark SaaS patchwork with one cohesive architectural system across all 13 website routes:
- **W3C DTCG Single Source of Truth:** `design-system/website/tokens.json` compiles deterministically to `design-system/website/tokens.generated.css` via `npm run tokens` (and is verified by `npm run tokens -- --check` inside `npm run build`).
- **Unified Palette & CTA Discipline:** Warm Obsidian Dark default (`#080807` canvas, `#111110` surface, `#1A1917` elevated, `#0C0C0B` inset, warm stone muted text `#A8A29E`, top-lit `0.5px`/`1px` ivory-alpha hairlines) + first-class Warm Limestone Light (`#F5F3EE` canvas, `#FFFFFF` surface, `#FAF8F4` elevated, `#ECE9E1` inset, warm charcoal muted text `#57534E`). Electric lime (`#C8FF3D`) and yellow badge clutter are retired; every primary CTA across all 13 routes uses **Grandmaster Baize Emerald** (`#10B981` dark / `#0B6B46` light, `--cta-bg` / `--cta-fg`, >8:1 dark / >6.6:1 light contrast).
- **Disciplined Typography & Brushed Silver-Metal Gradients:** All main page & article H1s across every route (`/`, subpages, `/blog/[slug]`, `/terms`, `/privacy`) use condensed uppercase `Barlow Condensed 700` (`.poster`) and flush-left alignment at every breakpoint. All 10 non-home routes share one unified subpage H1 scale (`clamp(2.35rem, 1.7rem + 3vw, 4rem)`, `0.96` leading, `-0.025em` tracking; tablet `clamp(2.35rem, 5vw, 3.25rem)`; mobile `clamp(2.25rem, 9vw, 3rem)`). All H1s, section H2 hooks (`.editorial-title`, unified to `Onest 600` / `1.12` leading / `-0.025em` tracking), large card hooks (`.arena-card-title-lg`), and hero stat numerals (`.fact-figure`) carry a brushed silver-titanium gradient in Dark mode (`#FFFFFF → #F1F3F5 → #9DA3AE → #CDD2DB`) and liquid-graphite gradient in Light mode (`#09090B → #1D1E22 → #525660`), with brushed emerald-platinum gradients on hero highlight spans and a `forced-colors: active` fallback.
- **Unified 11-Route Shell, Rhythm & Safe-Zone Contract:** Every public route uses `shell-wide page-flow` (with `max-w-4xl` leading-edge reading containers on `/terms` and `/privacy`), consuming canonical rhythm tokens from `theme.css` (`--page-pad-top`, `--page-section-gap`, `--page-safe-bottom`, `--section-head-gap`). Both `PageHero` variants (`split` and `editorial`) start at the exact same top y-coordinate, and all marketing heroes pair a primary Play button with a `ghost` secondary action.
- **Distinct Route Visuals & Chrome:** Frameless Home hero sculpture on canvas; bespoke `HeroBoardArt` on `/rules` (FIDE 8×8 Staunton knight coordinate grid unified onto `BoardFrame` + `board` tokens) and `/blog` (Chronicles Italian notation card); live pinned-bishop `FogBoard` inside `FairPlayVerifier`; shared `Nav` on `/play`; clean architectural channel strip in `Footer` (replacing the macOS zooming `Dock`); inset non-clipping `QrDock` confined to `1600px+` right gutter and hidden near footer; `content-visibility: auto` banned on `.home-main > .home-section` via `check-ui.mjs`.

### Next-Round Polish, Trust Hardening & Alive Broadcast Layer • 25 December 2026

See [NEXT_ROUND_ROADMAP.md](NEXT_ROUND_ROADMAP.md) for the living audit tracker. Key shipped updates:
- **Network/Money Copy Guardrail:** Corrected all `TON` vs `GRAM` network/wallet/explorer mix-ups and removed unverified `CryptoBot` / `Instant withdrawal` claims; enforced in `website/scripts/check-content.mjs`. Wired configurable `NEXT_PUBLIC_TREASURY_EXPLORER_URL` (`SITE.treasuryExplorerUrl`) and resilient ISR public stats consumer (`website/src/lib/public-stats.ts`, 1.2s timeout, `>= 100` threshold, graceful fallback).
- **Alive Chess-Native Homepage & Consolidated Story:** Added kinetic factual `ArenaPulseRibbon` spec marquee (with 44px Play/Pause and offscreen/reduced-motion pause) right below Hero, immediate playable `MoveOfTheDay` challenge (`#challenge`) directly on `/` with full 6-piece `StaticChessBoard`, opt-in Web Audio wooden piece sounds, and dual origin/destination highlights. Consolidated `HomeWagersSection` into a 2-column `ViralBentoShowcase` (`WagersQuickSimulator` + `MatchLifecycleTrace`). Upgraded `ArenaMatchPreview` into a 4-ply auto-stepping Grandmaster Tactical Replay Theater (3 famous finishes, clickable SAN move-scrubbing, synced clocks, checkmate pill). Moved internal `/canvas` off the public footer/sitemap (`noindex`).
- **Tactile Materiality, Chrome & Blog Cards:** Streamlined primary nav 7 → 5, restricted the sticky mobile jump rail to long reading/reference routes, removed the mid-desktop (`1024–1599px`) floating QR pill, reduced `/fair-play` hero CTAs to 2, added rAF lerp pointer inertia (`0.14` damping) + emerald/brass dark-stage halo + pedestal shadow to `SculptureMotion`, upgraded `MagicCard` with a masked `1px` emerald border + surface pointer spotlight, synced `AppScreens` pill/bezel highlights, and added full-width Tactical Diagram FEN preview strips (`firstArticleFen`) to `BlogCard`.
- **Bundle, Dependency & CI Hygiene:** Replaced `NumberTicker` with zero-dependency `RollingNumber`, deleted 28 redundant/dead components, removed `framer-motion` and `cobe` from `website/package.json` & `package-lock.json` (regenerated under npm `10.8.2` preserving `swc-linux` binaries), deleted 23 unused `public/avatars/*` files, pruned dead CSS blocks, and promoted `lighthouserc.json` & `lighthouserc.desktop.json` assertions from `"warn"` to `"error"`.
- **Grandmaster Broadcast & Interactive Delight:** Added shared opt-in Web Audio wooden piece synthesizer (`website/src/lib/chess-audio.ts`), SVG tactical attack arrows (`win` emerald / `sacrifice` brass) & arrival settle pop in `StaticChessBoard.tsx`, live broadcast Evaluation Bar + checkmate confetti + SFX toggle + keyboard SAN scrubbing in `ArenaMatchPreview.tsx` (re-homed to `/academy` as a lazy-loaded `GM Replay` tab inside `AcademyPracticeTabs.tsx`), legal-move dots/capture rings + visual hint highlight + session stopwatch + 3/3 Mastery brass celebration in `ChessChallenge.tsx` / `Confetti.tsx`, opt-in wooden audio in `OpeningStepper.tsx` & `FairPlayVerifier.tsx`, icon-paired `.hero-proof-chip` parity across `/`, `/play`, `/how-it-works`, `/rules`, & `/fair-play`, and a zero-dependency `⌘K` / `Ctrl+K` Quick-Jump `CommandPalette.tsx` in `Nav.tsx`.
- **Wave 6 Performance Architecture (26 Dec 2026):** Re-engineered `GlyphMatrix` for post-LCP idle boot + `dpr=1` + incremental dirty-cell painting, collapsed `ChessGridPattern` (64 → 8 SVG children) & compact `StaticChessBoard` (single unified `<svg>` with `<pattern>` + `<use>`), lazy-activated `RollingNumber` odometer strips on first value change, dynamic-imported below-fold `/how-it-works` showcases, and scoped `content-visibility: auto` to collapsed `.home-extra-details`. Measured blocking Lighthouse CI: Mobile `/` **`62 → 89`** (TBT **`1,290ms → 100ms`**), `/how-it-works` **`77 → 100`**, `/wagers` **`89`**, `/academy` **`90`**; Desktop **`99–100`** (`0ms` TBT) across all 4 routes.
- **Wave D Live Proof & Median Lighthouse Gate (29 Dec 2026):** Added read-only cached `GET /api/v1/public/stats` on `backend/` (`completed_games`, `puzzles_solved`, 5-minute memory + Redis cache) and wired `getPublicPlatformStats()` into Home's `.hero-proof` pills (`>= 100` threshold, graceful `null` fallback). Restored blocking mobile performance assertion (`>= 0.78`, `numberOfRuns: 3` median) in `website/lighthouserc.json`.
- **Wave 7 Full-Site Production Audit Rebuild (29 Dec 2026):** Eliminated mobile pill clipping (`.legal-jump-rail` and `.roadmap-concepts` now `flex-wrap: wrap`), unmounted closed `<Modal>` dialogs (`if (!open) return null`, removing hidden zero-size images), softened `.arena-pulse-track` desktop fade (`48px`), deduplicated `/how-it-works` (`ComparisonMatrix` replacing duplicated `ArenaBento` + cross-link to `/wagers#flow`), upgraded `/wagers` (`WalletRailsWalkthrough` always visible + secondary `EscrowFlowDiagram` tucked into `<details>`), added `FairPlaySafeguards` on `/fair-play`, added a unified cross-platform account strip on `/play`, launched the dedicated `/referrals` 6-tier `2%` pool page (wired into `sitemap.ts`, `Footer`, `CommandPalette`, `Nav`, and `ViralBentoShowcase`), surfaced `Rules` (`/rules`) in top nav, added explicit EN/total language counts + `View all` toggle in `BlogFeed`, added Support & Contact sections (`#support`) to `/terms` and `/privacy`, and wired first-party social bio short-links in `next.config.ts`.
- **Wave 8 & 9 Mobile Architecture, Centered Display Parity & Minimalist Math Overhaul (30 Dec 2026):** Compact `56px` mobile top header (`CHESS` + visible `Play` + `Menu`), persistent floating thumb-zone bottom navigation dock (`Home`, `Wagers`, `Academy`, `More`, `Play`) + native Bottom Sheet `<dialog>` (2×2 primary grid + grouped Learn/Trust links + Search + Theme toggle), fixed `Dock` magnification alignment bug on `<768px`, restored owner's centered uppercase `Barlow Condensed 700` mobile `.editorial-title` display titles (`clamp(1.75rem, 6.8vw, 2.25rem)`) while keeping card interiors flush-left, flattened nested mobile cards in both Dark & Light themes across `InstantDuelInvite` (math ticket + split row), `FirstThreeChallenge` (micro-rail + concise drops), `HomeShowcaseHub` (hairline 3-col KPI strip + flat Clock examples), `HomeAcademySection` (hairline 2×2 track grid), `WalletRailsWalkthrough` & `FairPlaySafeguards` (single divided card on `<640px`), rebuilt `WagerDemo` with an above-the-fold mobile payout summary banner + wrapped 3×3 preset grid, removed the duplicate `SettlementBreakdown` from `/wagers`, made `AcademyRoadmap` tab-filtered on `<768px`, and tightened `/play` and `/referrals`.

### Affect UI motion and micro-interaction pass • 22 December 2026

Grounded in live inspection of `affectui.com/design-system` and `affectui.com/components`, the shared website layer adopts zero-dependency selection-driven physics while keeping quiet editorial clarity and zero idle decorative loops:
- **Motion tokens (`theme.css`):** `--ease-settle` (`cubic-bezier(0.22, 1, 0.36, 1)`) for gliding indicators, modals, disclosures, and blur-crossfade; `--ease-pop-spring` (`cubic-bezier(0.34, 1.56, 0.64, 1)`) strictly for localized icon pop; durations `120ms / 160ms / 220ms / 320ms / 420ms`.
- **Optical hairlines & touch/focus discipline:** `--hairline-control` and `--hairline-overlay` (`0.5px` crisp white-alpha rings in dark mode), `outline-offset: -2px` inside flush segments/lists, hover effects restricted to `@media (hover: hover) and (pointer: fine)`, and `scale(0.97)` tactile press dip.
- **Shared animated primitives (`website/src/components/ui/`):**
  - `useGlideIndicator` + gliding `SegmentedControl` (measured pill indicator, constant font-weight, fine-pointer drag scrubbing, roving arrow keys).
  - `BlurCrossfade` (height-morphing container with 210ms subtle blur-sharpen reveal, interruptible and reduced-motion instant).
  - `RollingNumber` (right-anchored 11-slot vertical digit odometer driven via direct-DOM `requestAnimationFrame` with quartic ease-out `1 - (1 - t)^4`; static currency/sign tokens; `sr-only` exact text).
  - `Modal` top-layer `@starting-style` entrance (desktop scale-rise / `<640px` bottom-sheet slide) with `preventScroll` focus restoration; `#mobile-menu` `<dialog>` animated entrance.
  - `CopyLinkButton` smooth width-morphing + animated SVG checkmark stroke draw (`.check-draw-path`); `.input-error-shake` for invalid calculator entries and wrong puzzle moves; synchronized viewport-wave `.loading-sheen` (`-65vw → 100vw`, finite 3 passes, 150ms delay).


### Creatives Studio (`/CREATIVES`, 2026-10-20)

The public marketing site offers a local canvas constructor with square, portrait,
story, wide, and bounded custom pixel sizes. It uses the approved warm-canvas,
paper, and ink surfaces, the text-only CHESS lockup, contextual icon proof rows,
the dual-action footer, and local Web3Chess 3D art. All editable text and artwork
layers render into one full-size canvas; PNG exports omit editor guides. Drafts
are saved only in the current browser, with JSON import/export for portability.
The tool does not publish to the site or assert campaign performance, scarcity,
or financial claims on behalf of the owner.
The live editor uses a bounded preview surface for responsive dragging; final
PNG export still renders at the selected exact pixel dimensions. On phones the
workspace has a concise title and dimensions, paired JSON controls, a full-width
export action, and an in-page jump row for Preview, Size, Text, Artwork and Finish.
Keep each jump target clear of sticky navigation and preserve 44px hit areas.

### 0.1 Production marketing preservation and responsive polish (2026-10-13)

- **Editorial artwork:** an article may set its existing `coverImage` field to a local, optimized illustration. Put it first in the article header on phones, before metadata and headline, and in the right header column from 1024px. Load this above-the-fold image eagerly. Keep explicit square dimensions, a bounded 240px phone / 320px desktop width, and empty alternative text when purely decorative. New article-specific art also belongs in `chess-art.ts` so its journal and share preview use the same sculpture. Generated artwork never replaces exact chess diagrams or encodes essential notation.

- **Owner-approved baseline:** preserve production copy, section order, marketing modules, assets, destinations, settlement math, and interaction logic. This presentation pass must not shorten body copy, remove the LIVE strip/counter/avatars, replace the settlement feed, or discard the vault, referral, stakes, globe, ecosystem, Academy, and journal modules. Owner instructions override older recommendations below when they conflict with this preservation requirement.
- **Copywriting:** headings and title lines have no terminal full stop. Body sentences retain their punctuation. Home uses the owner-approved “Play chess / Win real crypto”, the full Telegram/arena/stakes badge and lead, and “Reward balances / GRAM & USDT in app / Withdrawals are separate / No download required”.
- **Mobile composition:** the product badge and qualifiers introduce the hero, followed by the sculpture, headline, body, actions, and support. Desktop context/copy stays left and sculpture right. Supporting `PageHero` uses the same badge-before-artwork phone order. Center short hero headings/badges on phones; use a consistent leading edge for data-card introductions, preserving left alignment for full explanations and financial rows. Use full copy, 16px body text, 14px metadata, and at least 44px interaction targets. No root overflow clipping to conceal layout defects.
- **Clean typography and metadata:** `HeroContext` keeps the original wording while separating a short primary Badge from its qualifiers. On phones it forms two intentional centered lines, not a full-width mint paragraph. Shared Badge text wraps at words, balances lines, and aligns an icon with its first line. Labels/captions and currency identifiers are 14px Onest; phone leads are 16px/1.65 and phone poster headings are 36–48px. Clock previews and winner amounts use a 36–48px Barlow figure with a smaller 14px Onest currency unit. Long titles balance lines with normal word breaking; never fracture a word simply to fill a line. Preserve the no-terminal-period heading rule.
- **Latest production sync:** the first-three free box challenge and current qualifying-game/reward rules are integrated additively. Keep the owner-approved LIVE strip, avatars, activity, marquee, GRAM/USDT caption, rewards bento, vault cloud, globe, and orbit; a production update does not authorize deleting those elements. The October 13 removal release is superseded by the owner’s explicit restoration instruction. Preserve the current click-only analytics classification and updated article/flow explanations. Never replace these marketing modules with a generic support sentence.
- **Sculpture caption:** use `HeroPaymentCaption` and the shared `CurrencyBadge` for GRAM/USDT. On phones, the label, unbroken currency/payout row, and no-download note occupy three intentional rows, with 8px gaps and 16px after the image frame. Currency marks are 16px, label text is 14px/600, and tinted assets use a darker readable ink. Asset colors identify currencies only. The supporting artwork frame is bounded to 180–224px at 54vw and the home image caps at 176px on phones; responsive image sizes match that geometry.
- **Website safe zones:** `--site-safe-gutter` takes the maximum of the existing gutter and both horizontal safe-area insets, preserving equal gutters. Header, sticky navigation, dialogs, and phone actions respect top/bottom insets. Bottom page space and anchor scroll padding reserve the mobile action. Ignore zero-size hidden inline CTAs/workspaces when deciding whether to show the phone action; hidden desktop navigation must not suppress it.

- **Rewards bento:** `FeatureCardIntro` supplies one consistent metadata → title → body → link stack. Keep card titles left-aligned at 24px Onest/500, bodies 16px/1.6, status labels 14px/400, and links 16px/600 with 44px targets. Statuses are quiet text, not outlined pills competing with the primary badge. Mobile cards use 20px padding and natural heights; no fixed empty bands or duplicated mobile/desktop data. One column below 640px, two from 640px, three from 1024px; the settlement card spans two only where available. Subgrid aligns the copy/demo regions across each desktop band. Compact divided settlement/referral/pot-split rows preserve full copy and unbroken amounts. Stakes use one shared three-row layout with an Example label for the featured illustration; use Popular only when measured player demand supports it. Never blur a financial row.
- **Arena and infrastructure:** `MarketingSections` and `FeatureList` share metadata, 32–44px section titles, 16px leads, a divided white information group, balanced facts, and consistently sized actions. Each feature has one small icon, a clear 16px title, and 16px/1.6 body text; long technical statuses occupy a quiet 14px line below it. Avoid nesting large outlined metadata pills in narrow rows. The phone action fills its width; secondary links use ghost treatment.
- **Showcase panels:** the globe and ecosystem use the shared white Card with one header, a 44px pause control, a bounded square graphic, and a compact footer. The globe’s city/format fields reflow; complete node names and pings sit in two or three columns rather than a cropped marquee. Preserve the complete city/match dataset and cycling. A token-colored SVG globe is present from the server frame and remains available if WebGL cannot initialize; the live canvas replaces it only after a supported context renders. The ecosystem sizes its square stage (max 380px) and ring radii with container units from the first server frame; ring radius always includes the 44px node safe zone. Container queries switch the compact/dual-ring composition without a hydration layout jump. Below 340px of stage width, retain the five token orbit and place all six chess pieces in a labelled three-by-two selector beneath it. At larger widths, both rings have enough separation. Selection persists after pointer departure; hover/focus temporarily inspect. `ShowcaseSkeleton` shares panel, square stage, and footer geometry. Motion pauses offscreen, on hidden tabs, for reduced motion, and via the visible native control. Mark the interactive vault/globe/ecosystem workspaces so the floating phone CTA cannot cover their controls. All module geometry is scoped to `src/styles/marketing-showcase.css`.
- **Vault Icon Cloud:** the Magic UI 3D-cloud pattern is adapted to local SVG assets, retaining GRAM/BTC/USDT/KING and the gold king vault. Four evenly spaced tokens follow a shallow perspective orbit with a central exclusion zone. Use container-aware geometry, restrained asset-color shading, a 44px pause control, and a stable, quiet Onest legend below the animation. No remote icon requests, broad colored glows, or overlapping token/caption layers. Stop frames offscreen/in hidden tabs and respect reduced motion; the static first frame is complete.
- **Marketing motion:** keep existing count-up, rotating activity, list, marquee, and orbit behaviors. Serialize the initial social snapshot to avoid server/client clock hydration differences. Stop timers offscreen/in hidden tabs and honor reduced motion. Preserve final readable numeric values on server rendering and for assistive technology. Circle inspectors are named native buttons with keyboard focus; radius follows the container width.
- **QR and alignment:** the page shell stays centered with equal gutters. A fixed QR does not reserve layout width. Preserve the QR handoff, placing the floating dock in the right gutter from 1600px, with footer/play handoffs at smaller desktop sizes. This avoids the one-sided visual weight seen in scaled previews.
- **Verification:** compare local copy/modules with production, audit phones from 320px through desktop, verify controls and readable financial rows, then run the website build, lint, content and SEO checks. Local edits are not production until deployed.


This section supersedes legacy Fold/Fog recipes below where they differ from the shipped Concrete Poster tokens. The website keeps its light canvas; Mini App primitives and Obsidian tokens are never imported.

- **Palette:** warm canvas `#EBEBEA`, inset `#F6F6F5`, hairline `#DEDEDE`, white cards `#FFFFFF`, black ink `#000000`, slate `#525252` muted text, and a single harmonized botanical mint family (`#EEFCE9` `--color-mint-tint`, `#D1FFCA` `--color-mint`, `#A8E89E` `--color-mint-border`, `#22A559` `--color-win-fill`, `#166534` `--color-win`) so positive highlights, badges, and receipts never clash across cyan/purple/yellow hues. Voltage `#FFF100` is restricted to chess board move highlights only. The text-only brand is black on light surfaces and white on Ink. `theme.css`, `tokens.json`, and `tokens.ts` define the current palette. Two dark blocks are allowed: one content statement and the shared footer; inside light cards, featured rows use `--color-mint-tint` rather than pitch-black bricks.
- **Brand lockup:** the owner's latest direction is text only: **CHESS** in outlined Barlow Condensed 700, with **Play-to-Earn** underneath in outlined Onest 400. No chess-piece icon accompanies the lockup. Its visible headline is 28px, tagline 12px, and gap 5px, producing an 86.503 × 45px lockup at every navigation size. Use black on light surfaces and white on Ink. Metadata icons use the same typographic C initial in a black tile; sharing previews use the complete text lockup. No glow, filters, or animation. Details and asset paths are in §6.5.
- **Acquisition proof:** Home includes free AI practice and the server-backed first-three-games box alongside the owner-approved marketing composition in §0.1. Show its rules and in-app rewards plainly; only the Mini App shows live progress and odds from its API. Never generate online counts, player identities, payout feeds, locations, latencies, or jackpot outcomes in the browser and label them live. A Telegram handoff click is measured as a click, not a registered lead, played game, or USDT value. GRAM prizes require a funded award and payout path before appearing in public copy.
- **Homepage proof presentation:** the hero support row and marquee describe available product features; settlement panels are labeled examples with amounts derived from the settlement helper. The Arena panel explains steps instead of replaying invented player events. Preserve the page composition while applying this evidence rule ahead of older instructions to retain the former live counter and feed content.
- **Typography:** Barlow Condensed for the hero, numerical facts, and one dark content statement. The wordmark uses Barlow Condensed with an Onest tagline. Ordinary section headings use the shared `editorial-title`: Onest, 32–44px, weight 500, sentence case, 1.15 leading. Standalone card headings use Onest at 24–32px/500; grouped information headings use 20px/500. Body and controls use Onest; notation uses the native system monospace stack. Section dividers and reading-time metadata use Onest. Body and body-small are 16px; captions and financial notes are at least 14px; overlines are at least 12px. Article titles use Onest 500 at 32–56px with 1.08 leading and a 26ch maximum. Article bodies and policy content have a 48rem reading measure; article subheads use Onest 500 at 24–32px and 20px. Policy subheads use 20–24px. Breadcrumb and back links have 44px touch targets. Onest 400–700 and Barlow 700 are compressed local WOFF2 files loaded with next/font/local; builds do not fetch fonts. There is no third webfont family. Supporting section labels use neutral `eyebrow` rather than repeated mint pills.
- **Composition:** from 768px, home uses an even split between short hero copy and the chess sculpture; supporting pages use `PageHero` with contextual artwork. Below 640px all marketing heroes follow centered badge/qualifiers → artwork → centered headline/short lead → actions/support, following the owner’s latest artwork-first phone direction. Keep the sculpture compact so the main action remains reachable in the first screen. At 640–1023px, PageHero pairs introduction and artwork on the first row, with actions/support spanning the full second row; this avoids squeezed or randomly wrapped actions. From 1024px copy and actions share the left column. Home retains its separate 768px split. The phone artwork is bounded to 180–224px at 54vw; tablet PageHero artwork fits its available column up to 400px, while Home uses 280px at 640–767px. Supporting page headlines are 36–48px on phones, 56–72px on tablets, and 64–96px on desktop; hero leads are 16px on phones, 18px on tablets, and 20px on desktop. Keep one quiet live artwork caption. Actions use the full available phone width; primary Play actions pair with quieter ghost practice actions. The linked brand supplies the home route, so PageHero does not repeat a Back to home row. A hero never leaves a large empty half-page. `section-index` supplies quiet numbered navigation through the home story. A sole section label remains visible on phones; only a second annotation hides. Home sections use 24–36px vertical padding on each side, keeping the combined space between adjacent sections within 48–72px. The home hero uses 32–48px top padding and 24px below, with short lead copy; the first playable heading is visible in a 900px desktop viewport. Ordinary section headings wrap naturally instead of using forced line breaks. A compact, divided responsible-play aside replaces a tall decorative card. Other split sections collapse with text before their demonstration, including the home wager example. Use `section-split` to align explanations and demonstrations at the top from 768px. Use `page-flow` for supporting marketing pages: 40–64px section gaps and 24–40px outer vertical padding. Section leads use 18px below 1024px and 20px above; ordinary body text stays 16px. Numbered section dividers reserve 24px below the line.
- **Home actions and facts:** use one 56px primary Play action and a quieter 48px `ghost` puzzle action, stacked on phones. Keep the free-practice/no-download note separate from the readable 18+ risk line, with an 8px gap. The four product facts share one white Card: a single column below 360px, a two-by-two grid at 360–767px, and four columns above, aligned value-first with Barlow Condensed figures, short Onest labels, and inline `USDT`. Do not wrap the amount and currency or use mono units. Keep the dynamic 95/3/2 combined-pot split in a divided footer with a 44px Stakes & fees link. The floating phone Play action caches its route workspaces and reacts to their size changes without rescanning the document on every scroll. It and desktop sticky navigation appear only once `.hero-actions` or `.page-hero-details` has scrolled past the top of the viewport; pages without a hero retain their 560px/480px scroll fallbacks. Scroll and resize updates run once per animation frame. Skip hidden phone-action calculations on desktop and hidden sticky-nav calculations on smaller screens. Both effects rebind their hero reference when the route changes. The phone action hides while a `[data-interactive-workspace]` intersects the viewport, as soon as the footer enters the viewport, and while an editable field has focus; do not estimate the footer position with a fixed body-height offset.
- **First playable moment:** the home page places its interactive mate-in-one challenge immediately after the hero, before the product-facts card. The three real, static positions show session-local solved progress and share a URL selecting the exact position. A revealed answer does not count as solved. Invite a friend to solve a position, but never invent a leaderboard, expiry, participant count, or reward.
- **Play handoff:** `/play` gives a direct Telegram arena action and a separate browser sign-in action. Use two shared white cards with descriptive headings, short destination explanations, and bottom-aligned 56px actions. A compact QR handoff appears from 768px, beside its explanation; scanning with the same phone is not useful. Keep the brand/home link and labelled website return in a flat header. Both paths explain that free A.I. practice is available and that wager matches carry risk.
- **Match math:** the reusable wager example shows combined pot, fee split, winner credit including the original stake, net gain if the player wins, and stake lost if the player loses. Keep every amount tied to the shared settlement constants and label the example as non-transactional. In Wagers, keep the introduction before the calculator and pot allocation on phones; from 1024px the shared calculator and compact allocation card share an even row. `WagerDemo` reuses `PayoutPreview`, so there is one source for the amounts and interaction. `SettlementBreakdown` uses a restrained 95/3/2 bar with explicit labels and compact rows, never three large stacked percentage cards. Percentages are capped at 48px and reserve an 80px column plus a 16px gap. The winner amount uses Barlow, with a smaller inline Onest USDT unit.
- **Policy integrity:** public Terms and Privacy copy must reflect features and data handling verified in the current app/backend. Do not claim automated engine-based cheat detection, account cool-off controls, or TON-denominated wagers without a shipped implementation. Changes to policy text need product and legal review before being treated as comprehensive terms.
- **3D hero artwork:** the owner requested contextual 3D chess elements in every main page hero, overriding the older illustration restriction in §6.2. Use `ChessSculpture` and the `chessArt` registry: the original knight/rook/pawn for Home, a twin-dial clock for How It Works, an open chess book for Academy and Journal, a level pawn balance for Wagers, and equal-height kings with a mint shield for Fair Play. All artwork lives in the hero; useful interactive demos follow below. Preserve transparency and keep captions live. Each 1000px WebP is 70–127KB; Next Image serves responsive sizes. Figures have intrinsic dimensions and bounded outer widths: 480px desktop, 472px tablet, 380px phone. The rendered image uses the smaller phone/tablet object limits in Composition; responsive Image sizes reflect these limits. Asset paths and full built-in generation prompts: [ARTWORK.md](ARTWORK.md).
- **Hero presentation and motion:** let the sculpture stand alone on the canvas, with one quiet live caption. Do not add a wireframe grid, orbit, metadata strip, or separate caption card. `SculptureMotion` uses one finite 640ms entrance and event-driven pointer tilt (maximum 8px horizontally, 6px vertically, and 2° rotation). It batches DOM writes with requestAnimationFrame without React state updates. No idle loops, WebGL, blur effects, or phone tilt. Pointer work stops offscreen or when the document is hidden. Reduced motion disables transforms and entrance animations. Headline, image, and caption remain visible from the first frame; animation never gates content.
- **Website primitives:** `website/src/components/ui/Button.tsx`, `Card.tsx`, `Input.tsx`, `Select.tsx`, and `SegmentedControl.tsx` are shared across website sections. PlayButton uses the same Button construction. Button sizes are 44/48/56px; selectors share a divided inset with an explicit pressed state. Hover changes are restricted to hover-capable pointers. Shared Input uses 16px text, at least 48px height, high-contrast boundaries, and aria-invalid feedback. These intentionally use website surface roles. Shared Card padding is 20px on phones, 24px from 640px, and 28px from 1024px, with a 20px radius on phones and 24px above. Nested media keeps the 16px radius. Dark content statements use the shared statement-panel: 24px padding and a 24px radius on phones, 32–48px padding and a 32px radius above 640px. These constraints keep content readable on narrow screens. `PageHero`, `PlayButton`, `FogBoard`, and `ShareButtons` provide reusable patterns.
- **Challenge:** a shared white Card, with a gray board workspace on desktop. From 1024px the introduction spans both columns, with its explanation beside the heading; the board and controls align beneath it. Below 1024px the board and controls stack so tablet squares remain usable; the centered board is capped at 400px inside its workspace. Tablet introduction copy can still share two columns from 640px. Progress is a light divided strip instead of a nested card; phones follow introduction → position picker → board → move controls, with no extra board-column padding. From 1024px the picker sits above the move controls beside the board; explicit rows keep solved controls aligned at the top. The desktop board aligns with the top of the controls, uses 16px padding, and stays sticky at 96px while its controls scroll. `BoardFrame` puts rank/file coordinates outside the square grid at 12px, sharing exact geometry with the static placeholder; the board uses a 4px corner radius and a hairline edge so edge pieces and pale squares remain distinct. Disable library notation to avoid duplicate coordinates. Empty progress segments are neutral gray and solved ones use the semantic win color, with an explicit solved count. Controls use 16px gaps; the placeholder shares the same grid, selector, feedback, and progress geometry. ChallengePicker uses a full-width native 16px select on phones and three numbered position buttons from 640px. Feedback has a quiet inset and text-labelled solved/revealed states; neither color nor a reveal counts as solved progress. `ChallengeIntro` also supplies the lazy placeholder heading; the section divider is its sole introductory label. The initial state displays a lightweight static rendering of the first position, its real title and counter, and inert control outlines matching the initial loaded geometry. Do not guess space with blank bars. A local error boundary keeps the static board visible and offers Reload challenge if the interactive chunk fails. Three verified mate-in-one positions support drag/tap/typed moves, hint, reveal, reset, and distinct solved/revealed feedback. The rules engine and interactive board load near the viewport. Share links select a puzzle with `?puzzle=<id>#challenge`; the website examples do not award app XP or claim daily rotation.
- **Small-screen forms:** challenge columns explicitly use `minmax(0,1fr)` and children use `min-width:0`. The move input and submit action stack below 640px and share a shrinking input/auto-width button row above it. Keep progress copy short, prevent automatic capitalization/correction of notation, and replace move instructions after a solve or reveal. Clear copied-link feedback when the selected puzzle URL changes. Disable empty move submission, mark invalid notation with aria-invalid and labelled error feedback, and keep Next position as the main solved-state action. Never conceal overflow to hide a broken layout. The fixed mobile Play action hides while an editable field has focus, then returns after focus leaves.
- **Section links:** `ButtonLink` uses a native anchor for same-page fragment targets so repeated taps return to the section even when that fragment is already in the URL. Route links continue to use Next Link.
- **Journal cards:** use useful metadata, a live heading, summary, author, and a reading link. Do not add a large empty category-icon cover to every article: it resembles a loading placeholder and wastes phone space. Featured stories retain real contextual artwork, capped at 180px on phones and 240px above 768px; from 768px it shares a row with the copy. Do not add a second large inset media panel. Each story has one descriptive title link stretched across its card, one card-level focus outline, and a non-focusable reading cue. Hover treatment belongs only to pointer devices. Card grids use two columns from 640px and three only from 1280px. Author/read rows wrap when necessary; search fills the phone width. Use the shared native Select for topics below 1024px and pressed topic buttons above; do not stack rows of category buttons on phones. The search field uses the same vendored Phosphor icon family. The three home stories form one wide story plus a pair at 640–1023px, and three columns from 1024px, avoiding an orphan card. Preserve full article content and existing URLs.
- **Academy reading path:** use clear Train in Telegram and Solve a free puzzle actions, with an honest Mini App destination note. The Italian Game example explains the purpose of e4, Nf3, and Bc4 in a divided notation list beside the board. Course tracks have an explicit Telegram handoff. Paired guide cards align their actions at the bottom. Preserve free practice qualifications and do not imply the Telegram link bypasses the app menu.
- **Information groups:** the home Academy preview is one divided list with visible level labels, avoiding repeated decorative book icons and four separate cards. Use the server-rendered `InfoGrid` for related steps, Academy tracks, fair-play essentials, and explanatory questions. One shared white Card contains a divided list on phones and a two-by-two grid from 768px. Keep 20px Onest headings, 16px bodies, optional 14px notes, and quiet numbered markers; avoid repeating a large decorative icon and empty top row in each item.
- **Footer:** use a compact Ink block with the shared brand and a direct Play action. Group links into two columns on phones and three from 640px; the phone community links also share a two-column row. The phone Play button fills the available width. Use short link labels and route Ways to play to `/play`, so it adds browser access instead of duplicating the Telegram button. Footer outer spacing is 32px on phones and 40–48px above. QR appears from 1024px; phones use the direct action. Legal copy uses readable 14px Onest rather than a large mono paragraph. Keep 44px minimum link targets.
- **Navigation:** use a flat divided header and a compact rectangular sticky bar. Active links and article descendants have `aria-current`. Same-page FAQ links use native anchors so repeat taps work. The mobile menu is a native modal `dialog` with explicit first/last Tab cycling, Escape, and focus restoration. Hidden sticky controls are inert. Mobile actions respect `env(safe-area-inset-bottom)`; the website sets `viewport-fit=cover`. Root anchor scroll padding adds the top safe inset to 7.5rem below 1024px and 5rem on desktop; bottom padding reserves the phone action and safe area. Keep QR handoffs in the desktop footer and on `/play`; the floating dock is confined to the right gutter from 1600px per §0.1.
- **Motion:** no automatic board playback. FogBoard removes unnamed library keyboard drag targets from the Tab order; its labelled notation form is the complete keyboard alternative, while pointer drag and tap remain available. `FogBoard` uses a unique React id and listens to reduced-motion changes. The toppling king rests in its final pose when reduced motion is enabled.
- **Copy and money:** do not promise engine-cheat elimination, continuous Stockfish scanning, millisecond guarantees, instant wallet withdrawals, or non-custodial escrow. The current backend validates legal moves; validation is not proof of unaided play. USDT deposits require the correct TON network transfer and reference. A personal-wallet swap is not a platform credit. Standard withdrawals require owner confirmation in the bot; some require review.
- **Settlement source:** the shipped 95/3/2 split is sourced from `backend/app/services/settlement.py` and mirrored in `website/src/lib/config.ts`, verified 2026-10-07. Match settlement credits a platform balance. Withdrawals are separate; the calculator is explicitly an example, includes the original stake, and performs no transaction.
- **SEO:** route-specific canonical URLs and descriptions, contextual 1200×630 artwork previews, Organization/WebSite/VideoGame data on home, and ISO article dates. Sitemaps use actual article dates and omit unknown static modification dates. FAQ markup describes visible content; do not promise FAQ rich results. The current website is English; ten languages refers to the Mini App. Do not emit hreflang for routes that do not exist.
- **SEO growth guard:** `website/docs/SEO_GROWTH_PLAN_2026-10-08.md` and `KEYWORD_MAP_150.csv` hold the measured baseline, one-page-per-intent map, and review cadence. The keyword list is a candidate pool, not a volume claim or permission to generate 150 pages. `npm run seo:check` runs after the production build and checks public H1s, metadata, self-canonicals, robots, sitemap coverage, and keyword-map uniqueness. Use `breadcrumbData` for visible site hierarchy on relevant page templates. The Telegram play guide must state that current friend invitations require an eligible stake; Academy links must describe the actual landing destination. Never append arbitrary campaign strings to `startapp` because the app interprets unknown values as game IDs.
- **Daily editorial content:** articles live in `website/src/content/articles/*.json`, with taxonomy in `blog-taxonomy.ts` and schema checks in `scripts/check-content.mjs`. Preserve existing slugs. Use an accountable Organization author unless a real person and credential are verified. Show publication and substantive update dates, source links, and one contextual action in shared Card/ButtonLink primitives. Sources support the actual claim; product mechanics must also be checked against current code. Optional SAN move sequences are replayed to verify their diagrams. News drafts and social derivatives live in `marketing/content-ops/drafts/` until reviewed. The content workflow and review records do not authorize Telegram broadcasts or deployment.

The remaining language-route and launch recipes describe future work; they are not assertions that those routes or services are already shipped.

**Precedence when rules conflict:** owner instruction → this file → `tokens.json` → your judgment. If you invent something, add it here in the same change.

**Before building any section or component:**

1. Find its recipe in §8 (components) or §9 (pages). Don't invent a parallel pattern.
2. Use semantic utilities (`bg-canvas`, `text-fg-muted`, `border-line`), never raw hex. `theme.css` deletes Tailwind's default palette on purpose, so `bg-blue-500` won't compile.
3. Pick the surface (`data-surface`) before picking colors. Colors resolve from the surface.
4. Ship every state (§8.0) and every script (§3.7) before calling it done.
5. Run the Definition of Done (§14.6).

**Never import `theme.css` into `frontend/`.** The Mini App has its own dark system, its own invariants (safe areas, navbar, haptics) and a CI static-export guard.

---

### 0.2 Verified component integration (2026-10-13)

- **Read the integration contract:** [`website/docs/MAGIC_UI_INTEGRATION.md`](../../website/docs/MAGIC_UI_INTEGRATION.md) records the installed stack, local adapter APIs, stylesheet order, motion lifecycles, and verification requirements.
- **Token namespaces:** the theme intentionally clears stock Tailwind colors and shadows. Registry examples using `bg-emerald-500` or `shadow-md` silently lose those declarations. Map them to defined roles; `text-fg`, `bg-inset`, `bg-inverse`, and `text-title` are the canonical names. State foregrounds use `text-fg-win/loss/premium/caution` to follow the enclosing light or dark surface. Never use a loss color to decorate a winning settlement. Currency artwork retains its native asset colors.
- **Adapter structure:** `BentoGrid` uses the same natural-height responsive grid as RewardsBento. `BentoCard` uses the shared Card and copy/demo regions; its artwork stays in flow, its description is complete, and its 44px action stays visible. Avoid fixed demo rows, absolute full-card backgrounds, hidden actions, nested outlined metadata, or blurred amounts.
- **Animation cascade:** Tailwind animation utilities live above `@layer components` and their shorthand resets play state. `OrbitingCircles` accepts `paused` and writes `animationPlayState` inline; callers combine offscreen, hidden-tab, reduced-motion, owner pause, and hover/focus state. Check computed play state after pause/resume, not just the button label.
- **Complete motion wiring:** animated lists pause on hover/focus and stop offscreen, in hidden tabs, and under reduced motion. Marquees use the same lifecycle. Settlement, vault, globe, and ecosystem expose native 44px pause controls. JS animation and CSS orbit/keyframe properties must agree; reduced motion must retain a complete static layout.
- **Build contract:** `npm run ui:check` checks imports/dependencies and compiles the real Tailwind/PostCSS stylesheet to detect undefined utilities. `npm run build` runs it before compilation and again against the production CSS. No broad palette restoration or duplicate Motion/icon dependencies to make a copied demo pass. Shared-component changes require lint/build, phone/desktop visual checks, and the existing copy/SEO checks.

### 0.3 Shared detail recipes and cleanup (2026-10-16)

- **`MetaLine`** (`src/components/ui/MetaLine.tsx`, `.meta-line`): short facts written as `A · B` render as separate items with hairline dividers that are clipped at every line start. Never place an inline `·` in a label that can wrap; it dangles at the line end.
- **`DetailCard` / `DetailGrid`** (`src/components/ui/DetailCard.tsx`): one recipe for steps, pillars and rules (badge + quiet status or `aside`, 22px title, 16px body, divided `MetaLine` footer). The grid is 1 / 2 / 3 columns at 768 / 1024px and `span="wide"` covers two desktop columns. How it works, Wagers, Fair Play and Rules use it; do not hand-build new card variants.
- **`statement-cta`**: an ink statement puts the poster heading in the left column and the lead plus action in the right from 1024px, top-aligned, so neither half of the black block is empty.
- **Monospace** is for chess notation, the move input, counters and system eyebrows only. Badges, statuses, metrics, breadcrumbs and captions use Onest.
- **Figures:** Onest's tabular `1` has a wide advance (`$1 50.00`, `1 4ms`). Use `tabular-nums` only on Barlow figures and count-ups; leave Onest amounts proportional.
- **BorderBeam** is for at most one focal ink panel per page, passes its host `radius`, and hides under reduced motion (a frozen beam reads as a broken corner). No beams on content cards, no glow shadows, no ping dots outside the LIVE badge, no emoji in labels.
- **Win text on the canvas:** `--fg-win` is 4.35:1 on `#E5E5E5`; small win text sitting directly on the canvas uses `.win-ink` (6:1). On white cards `--fg-win` passes.
- **Globe:** the light COBE globe uses `diffuse: 0.4`, `mapBrightness: 1.2`, white base; higher diffuse washes the land dots out except at the rim. COBE decodes its land map after the first frame, so a paused or reduced-motion globe still renders a short warm-up (60 frames); a single frame shows an empty sphere.
- **`HeroContext`** renders its qualifiers with `MetaLine`, so a narrow tablet column never leaves the badge followed by a hanging `·`.
- **`MatchRules`** (`src/components/MatchRules.tsx`, `.match-sheet`): How it works states the player-match rules (clock, stake, win, draw, first move, disconnect) as static label → value → note cells in one Card, divided by 1px grid gaps at 1 / 2 / 3 columns (640 / 1024px). Every figure comes from `MATCH_RULES` / `SETTLEMENT` in `src/lib/config.ts`, which cite their backend source. It replaced a time-control picker that advertised a 3+2 increment, "FIDE-standard lag compensation" and a 60s disconnect timer; the app's clocks are flat 1–60 minutes with no increment, and a disconnected player's clock simply keeps running.
- **`PlayOfferStrip`** (`.offer-card`, 2026-11-12): the free Mystery Box offer under the home hero CTA is one white card (max 30rem): premium gift tile + "Free to start" line + the rule as a 16px title, a static 1-2-3-box track (decorative, never a progress meter or simulated activity), and the possible rewards as passive chips under a hairline. It replaced a loose row where a white "Free to start" pill read as a second button beside the CTA.
- **Piece glyphs:** `ChessPieceIcon` supplies line-art pieces for the ecosystem orbit and the Rules piece cards; pieces are ink, not state colors.
- **`AppScreens`** (owner-approved 2026-10-16; `src/components/AppScreens.tsx`, `.app-screens*`): real Mini App captures in `public/app-screens/*.webp` (780 × 1688, a 390 × 844 @2x capture) inside one shared Card. The card header always reads "Example screens from the Mini App" with a `MetaLine` "Sample names and balances · Not live data"; the screens use sample data from the dev-mock build and are never described as live. The phone frame is a 6px ink bezel at `--radius-frame` with no shadow or glow; each screen has a 16px title, a 14px note and a descriptive alt. Below 1024px the list is a focusable scroll-snap row (about 15rem per screen); from 1024px it is one even row capped at 17rem per screen. The Mini App home dashboard is not captured for the website while it shows the unfunded 100 GRAM vault card and the fictional leaderboard preview.

### 0.4 Mobile-first density and unified primitives (revised 2026-12-16)

- **Selection feedback (2026-12-17):** `SegmentedControl` supports two, three or four choices per row using the shared button height and pressed state. Home matchmaking and wallet use the two-choice version. The `.showcase-selection-feedback` transition lasts 160ms and applies only to changed example content (opacity and 3px translation), under `prefers-reduced-motion: no-preference`. No timer, delayed selection, or focus movement. Match lifecycle rows are native disclosure buttons with `aria-expanded` and unique `aria-controls`, an always-present hidden/visible description, and a caret. Metrics must remain readable on phones; mock status indicators must not imply live verification.
- **Example console motion (2026-12-17):** use `ShowcaseMotionControl` on the Telegram feature and referral network diagrams. The parent activity gate combines the user's pause with viewport, page visibility, and reduced-motion preferences. Telegram tilt frames are cancelled on pause/offscreen/unmount; marquee tracks pause with the parent and reduce to readable wrapped labels without duplicated tracks under reduced motion. Example calculations are labelled, not live balances or promised earnings. Match presets must reflect flat clocks (3+0, never 3+2), settlement credits app balance, and wallet withdrawal is a separate request. Keep real-stake risk notes close to the example.
- **Guide selection (2026-12-17):** the player journey uses shared 44px-or-larger buttons in a 2×2 phone layout and four columns from 640px, a single `aria-pressed` choice, one matching readout and wrapped `MetaLine` facts. The Fair Play guide uses a divided topic selector, the shared two-choice control and one local `chess.js` example with legal/illegal result text. Never label this example as a live integrity test. Reuse the finite selection feedback animation; avoid decorative status pings and an artificial success state. Time-control chips wrap with 44px minimum width and height. Explain eligible time-control widening and distinguish automatic wager pairing from friend invitations.


- **Consistent mobile leading edge:** below 640px, only heroes (`Hero` and `PageHero`) center their badge, sculpture, headline, and actions. All content sections, Bento cards, `FirstThreeChallenge`, `DetailCard`s, `FeatureList`, and `AcademyPreview` align to one crisp left leading edge on phones and desktop, avoiding mixed centered headings above left-aligned body copy.
- **Mobile screen-space budget:** default cards follow §0. Compact showcase panels may use 16px below 640px. Orbital stages (`GlobeShowcase`, `ChessEcosystemOrbit`) cap at `272px` below 640px (`360px` above) and `IconCloud` caps at `11.25rem` below 640px (`13.5rem` above) so demonstrations fit a phone screen alongside their live captions without removing DOM/SEO content.
- **Native `<select>` layout invariant:** `.site-select` and `select.site-input` MUST use `display: inline-block` (never `display: block`) alongside `appearance: none` and `::picker-icon { display: none }`; setting `display: block` on `<select>` splits Blink's internal shadow button and picker indicator onto two lines.
- **Motion.** Keep reading surfaces visible and stable during scrolling. Scope pointer effects to opt-in MagicCard instances. Avoid document-wide tracking.
- **Interactive Bento receipt & Concrete Poster offer strip:** `PlayOfferStrip` uses obsidian ink and mint accents (no purple text on white cards), `FirstThreeChallenge` pairs its header and CTA above a 3-step horizontal grid from 768px, and `SettlementExample` provides `$5 / $25 / $100` illustrative stake tabs with a `95 / 3 / 2` `.pot-mini-bar` and inverse mint-highlighted winner credit.

## 1. Brand foundation

### 1.1 What Web3Chess is (the facts this site must not overstate)

- Real-time PvP chess that runs **inside Telegram** as a Mini App. Players find a match in seconds, and Telegram notifies them when an opponent is found ("You can close the app — we'll message you on Telegram").
- **Optional USDT wager matches** with selectable wager tiers. The platform takes a win commission; the app currently shows "3% win commission", but the figure comes from backend config, so render it, don't hard-code it (§10.4).
- **Wallet:** deposits in USDT (and TON), a transaction history, and withdrawals. Withdrawals below the review threshold wait for the owner's confirmation in the bot chat. TON Connect links the player's own wallet.
- **Academy:** a daily puzzle, mastery tracks (Origins & Motivation, Opening Principles, Tactical Patterns, Endgame Magic) and training against the A.I.
- **Progression:** XP, seasons, leaderboards, a Marketplace with Mystery Vault drops and board themes.
- **Premium membership** (monthly, or annual at −15%) and a **referral program** that pays USDT commission.
- 10 languages: en, es, fr, de, ru, pt, zh, hi, ar (RTL), ja.

**Custody.** Deposits are credited to a **platform balance** held in the master wallet. **The site must never call Web3Chess "non-custodial", "trustless" or "your keys, your coins".**

### 1.2 The site's single job

**Get a player from curiosity to their first match in Telegram.**

- **Primary action:** **Play in Telegram** (a deep link on mobile, a QR code on desktop).
- **Everything else supports one of three questions:**
  - *Is it real?* (demos, the live board)
  - *Is it fair?* (rules, fair play, how money moves)
  - *Is it for me?* (Academy, Premium, languages)

### 1.3 Audience

| Segment | What they need to see |
|---|---|
| Telegram-native casual players, mobile-first, often in the in-app browser | One tap to play, instant proof it's a real game |
| Improving players (≈800–1800 rating) | Academy, rated matchmaking, time controls |
| Crypto-comfortable players | USDT stakes, clear fees, withdrawal mechanics, TON |
| Referrers and communities | Referral economics, shareable pages, language coverage |

### 1.4 Personality

| We are | We are not |
|---|---|
| A tournament poster: bold, one clear message per section | A casino lobby: neon, jackpots, countdown pressure |
| Calm, exact, plain about money | A crypto launch site: gradients, "to the moon", vague APYs |
| Chess-literate: notation, clocks, real positions | Chess clip-art: knights wallpapered behind everything |
| Playful in exactly one place per page | Jokey everywhere |
| Light and airy, with one dark "arena" moment | Dark by default (that's the app's job) |

### 1.5 Design principles

1. **One sentence per section.** Every section is a poster headline plus one demonstration. If you need two headlines, you need two sections.
2. **Show the board.** Demonstrate with real positions, real notation and real UI, not adjectives.
3. **Ink before color.** Build the section in Fog, White and Ink first; add an accent only if a specific element needs to be found.
4. **Spend boldness once.** At most one Voltage, one Signal tile, one Ink band and one Night panel per page.
5. **Plain money.** Every number about money has a source, a unit and, where relevant, a risk note.
6. **Readable everywhere.** AA contrast, 10 languages, RTL, reduced motion, small phones inside Telegram.
7. **Fast is a feature.** The poster headline is live text, not an image. LCP under 2s on mid-range mobile.

### 1.6 Signature moves (what makes it *this* site)

| Move | What it is | Rule |
|---|---|---|
| **Poster headline** | 56–100px, weight 700, −0.03em tracking, Ink on Fog | One per page, in the hero only |
| **Pawn Tittle** | The dot of an "i" in the hero headline becomes a pawn head that pops in and tilts on hover | Hero only; fallback rules in §3.5 |
| **Fog lift** | White cards on the Fog canvas with a navy-tinted shadow, no borders | ≤3 surface levels |
| **Night panel** | A grain-textured `#071A22` panel showing the real Mini App, the bridge to Obsidian Chess | ≤1 per page |
| **Voltage move** | One `#FFFF00` moment: move of the day, a key fact, the team tile | ≤1 per page |
| **QR dock** | A fixed bottom-left QR code that opens the game in Telegram (desktop only) | Every page on ≥1024px |
| **Toppling king** | A 6-stage scroll sequence of the king tipping over. Laying down the king is how a player resigns. | Home philosophy section only |

---

## 2. Color

### 2.1 Primitive palette

All values come from `tokens.json`. Ratios are WCAG contrast against the named background.

| Token | Hex | Name | Role | Contrast notes |
|---|---|---|---|---|
| `ink` | `#20294C` | Board Ink | Headlines, body, primary button fill, `theme-color` | 12.55 on Fog · 14.16 on White |
| `royal` | `#0A2D67` | Royal Ink | Chip text, nav-chip text, secondary-action hover border | 12.70 on Paper |
| `steel` | `#375390` | Cornflower Steel | Icon strokes, outline button border and text, "draw" state | 6.64 on Fog |
| `hyacinth` | `#788DBA` | Hyacinth | Chip borders (50% alpha), Fog Board dark squares | **Never text on light** (2.95) |
| `dusk` | `#676B89` | Dusk | Secondary text | 4.60 on Fog · 5.20 on White · 4.98 on Paper · **not on Mist** (3.91) |
| `smoke` | `#979DB5` | Smoke | Secondary text **on dark only** | 6.62 on Night · 5.26 on Ink · **2.38 on Fog ✗** |
| `silver` | `#C7CBDB` | Silver Lining | Hairlines, dividers, nav-chip border; muted text on the Ink band | — |
| `mist` | `#DDDFE9` | Mist | Washes, nested fills, QR dock (50%), light squares | — |
| `fog` | `#F0F1F5` | Fog | Page canvas, inset chip fill | — |
| `paper` | `#FAFAFA` | Paper | Feature chip and badge fill | — |
| `white` | `#FFFFFF` | White | Card surface | 17.80 on Night |
| `abyss` | `#042939` | Abyss | Text on Voltage | 14.16 on Voltage |
| `night` | `#071A22` | Night | Night panel ground (with grain) | — |
| `night-raised` | `#103645` | Night Raised | Raised element on Night | White 12.84 · Smoke 4.77 |
| `signal` | `#459AF8` | Signal | Accent dots, active marks, live cursor, one Signal tile | **Not text on light** (2.57) · Ink on Signal 4.88 · **White on Signal 2.90 ✗** |
| `signal-ink` | `#1A63BF` | Signal Ink | Link text on light surfaces | 5.20 on Fog · 5.86 on White · 5.62 on Paper · **not on Mist** (4.41) |
| `signal-soft` | `#7DB8FA` | Signal Soft | Link text on dark surfaces | 8.57 on Night |
| `voltage` | `#FFFF00` | Voltage | One moment per page | Abyss 14.16 · Ink 13.19 |
| `king` | `#FFD700` | King Gold | **Logo king glyph only**, carried over from `frontend/public/icon.svg` | 10.10 on Ink |

**Signal = Telegram/TON.** Electric blue already reads as native to Telegram and TON, so the one chromatic accent doubles as an ecosystem cue. That's why it's the only blue.

### 2.2 Game semantics (state, never decoration)

| Meaning | On light | Fill | On dark | Used for |
|---|---|---|---|---|
| Win / positive delta | `win` `#047857` (4.86) | `win-fill` `#10B981` + Ink text (5.58) | `win-soft` `#34D399` (9.26) | Result chips, +rating, +USDT winnings |
| Loss / negative delta | `loss` `#BE123C` (5.57) | `loss-fill` `#E11D48` | `loss-soft` `#FB7185` (6.61) | −rating, losses, destructive actions |
| Draw / neutral | `steel` | `mist` | `smoke` | ½–½, pending |
| Live | — | `loss-fill` dot + `animate-live` | same | "Live" badge dot only |
| Premium | `premium` `#6D28D9` (6.29) | `premium` + White (7.10) | `premium-soft` `#A78BFA` | Premium badge, pricing highlight |
| Caution / notice | `caution` `#92400E` (6.28) | `mist` wash | `caution-soft` `#FBBF24` | Region notice, low clock time |

**Never convey state by color alone.** Pair it with a sign (`+`/`−`), a word ("Won") or an icon.

### 2.3 Surfaces

Colors come from the surface scope, applied with `data-surface`. Components use semantic utilities, so they re-theme automatically.

| Surface | `data-surface` | Ground | Text / muted | Link | Elevation | Limit |
|---|---|---|---|---|---|---|
| **Canvas** (default) | — | Fog | Ink / Dusk | Signal Ink | Navy shadows | — |
| **Ink band** | `ink` | Ink `#20294C` | White / Silver | Signal Soft | Hairlines, no shadows | ≤1 per page |
| **Night panel** | `night` | Night `#071A22` + grain | White / Smoke | Signal Soft | Night Raised cards, hairlines | ≤1 per page |
| **Voltage** | `voltage` | `#FFFF00` | Abyss | Abyss (underlined) | Edge highlight only | ≤1 per page |
| **Signal tile** | `signal` | `#459AF8` | Ink | Ink (underlined) | None | ≤1 per page |

`[data-theme="dark"]` maps to the Night roles. A site-wide dark mode is **not planned for launch** (the poster-on-fog look *is* the identity), but the token wiring is ready if the owner wants it later.

### 2.4 Semantic utilities

| Utility | Canvas value | Use |
|---|---|---|
| `bg-canvas` | Fog | Page and section grounds |
| `bg-surface` | White | Cards, panels |
| `bg-inset` | Fog | Nav chips, inset controls on white |
| `bg-wash` | Mist | Nested fills, table stripes, QR dock |
| `bg-chip` | Paper | Feature chips, badges |
| `bg-inverse` / `text-fg-inverse` | Ink / White | Primary button |
| `text-fg` | Ink | Default text |
| `text-fg-muted` | Dusk | Secondary text |
| `text-fg-action` | Royal | Chip and nav-chip labels |
| `text-fg-link` | Signal Ink | Links |
| `text-fg-win` · `text-fg-loss` · `text-fg-premium` · `text-fg-caution` | — | Game semantics |
| `border-line` · `border-line-soft` · `border-line-strong` · `border-line-ghost` | Silver · Mist · Steel · Hyacinth 50% | Dividers · soft edges · outline buttons · chips |
| `text-icon` | Steel | Icons |
| `outline-focus` | Signal Ink | Focus ring (set globally) |

### 2.5 Fog Board (chessboard theme)

| Element | Value |
|---|---|
| Light square | `mist` `#DDDFE9` |
| Dark square | `hyacinth` `#788DBA` |
| Coordinates | `royal` on light squares, White on dark; 11px / 600. Decorative only, see §11 for the accessible equivalent. |
| Last move | Voltage at 45% over the square |
| Selected square | Signal at 35% |
| Move hint | Ink at 22%, a dot 28% of the square |
| Check | Radial `loss-fill` at 60% |
| White pieces | White fill, 1.5px Ink stroke |
| Black pieces | Ink fill, Fog hairline stroke |
| Board frame | 12px radius (`rounded-card`), `shadow-card`, no border |

Wire these into `react-chessboard` square styles through `tokens.ts → board`.

### 2.6 Color usage rules

- **Approximate ratio per viewport:** ~70% Fog/White · ~20% Ink (text, lines) · ~8% Steel/Mist structure · **≤2% accent**.
- **Shadows** are always navy-tinted `rgb(32 41 76 / …)`. Grey or black shadows are off-brand.
- **Pure black `#000`** is never used. Night `#071A22` is the darkest ground, and the Mini App preview inside it can show its own blacks.
- **No gradients** on backgrounds, buttons or text. Exceptions: the Fog Board check radial, and grain on the Night panel and Pawn Tittle.
- **Third-party brand colors** (Telegram `#2AABEE`, TON `#0098EA`, Tether `#26A17B`) appear only inside their official logos. Never use them as UI color.
- **Selection** is Voltage background with Ink text (`::selection`, set globally).

---

## 3. Typography

### 3.1 Families

| Role | Free default (ship this) | Licensed upgrade | Why |
|---|---|---|---|
| **Sans:** UI, body, every headline | **Onest** 400 / 600 / 700 | GT Walsheim Pro (Grilli Type) | Humanist-geometric with a generous x-height, like Walsheim. **Covers Latin and Cyrillic** (verified on Google Fonts). Figtree was rejected: Latin only, so `ru` would fall back. |
| **Accent:** stats, pull quotes | **Golos Text** 500 | GT America | Neo-grotesque contrast for numbers that must feel "reported". Latin + Cyrillic. |
| **Mono:** notation, clocks, addresses | **IBM Plex Mono** 400 / 500 / 600 | — | Scoresheet character; tabular digits. Latin + Cyrillic. |
| **Script fallbacks** | Noto Sans SC · Noto Sans JP · Noto Sans Devanagari · Noto Sans Arabic | — | Load only on those locales' routes (§3.7) |

Switching to the licensed fonts later is a change to `next/font/local` plus tokens only. The scale below doesn't change. Before buying, confirm the GT Walsheim Pro web license covers the Cyrillic you need.

### 3.2 Loading (Next.js `next/font`)

```ts
// website/src/app/fonts.ts
import { Onest, Golos_Text, IBM_Plex_Mono } from 'next/font/google';

export const onest = Onest({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  weight: ['400', '600', '700'],
  variable: '--font-onest',
  display: 'swap',
});
export const golos = Golos_Text({
  subsets: ['latin', 'cyrillic'],
  weight: ['500'],
  variable: '--font-golos',
  display: 'swap',
});
export const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});
// <html lang={locale} dir={dir} className={`${onest.variable} ${golos.variable} ${plexMono.variable}`}>
```

- Preload only Onest (the LCP headline font). The accent and mono faces load on demand.
- Use `adjustFontFallback` (the default) to keep CLS under 0.05.

### 3.3 Type scale

The scale is fluid between 375px and 1280px viewports. Tokens live in `theme.css` and each utility carries size, line-height, tracking and weight.

| Utility | Mobile → Desktop | Line-height | Tracking | Weight | Family | Use |
|---|---|---|---|---|---|---|
| `text-display` | 56 → **100px** | 0.85 | −0.03em | 700 | Sans | Hero poster headline. **One per page.** |
| `text-heading-xl` | 40 → 64px | 1.0 | −0.03em | 700 | Sans | Big section statements, Ink band headline |
| `text-heading-lg` | 34 → 48px | 1.08 | −0.03em | 700 | Sans | Standard section H2 (the measured default) |
| `text-heading-md` | 26 → 32px | 1.2 | −0.03em | 700 | Sans | Card titles in bento, sub-sections, footer heading-link |
| `text-heading-sm` | 22 → 24px | 1.5 | −0.03em | 600 | Sans | Group labels, "Play on mobile" |
| `text-stat` | 32 → 42px | 1.0 | −0.02em | 500 | **Accent** | Metrics, ratings, prize figures |
| `text-lead` | 20 → 24px | 1.5 | 0 | 400 | Sans | Paragraph under an H1/H2 (max 2 sentences) |
| `text-title` | 20px | 1.5 | −0.01em | 600 | Sans | Card headings, FAQ questions |
| `text-chip` | 18px | 1.33 | 0 | 600 | Sans | Feature chips, nav chips |
| `text-body-lg` | 18px | 1.5 | 0 | 400 | Sans | Long-form article body |
| `text-body` | **17px** | 1.41 | 0 | 400 / 600 | Sans | Default UI and body text |
| `text-body-sm` | 16px | 1.5 | 0 | 400 | Sans | Secondary paragraphs, table cells |
| `text-label` | 14px | 1.43 | +0.01em | 600 | Sans | Form labels, table headers, meta |
| `text-caption` | 14px | 1.43 | 0 | 400 | Sans | Captions, legal lines, timestamps |
| `text-overline` | **12px** (floor) | 1.2 | +0.08em, uppercase | 600 | Sans | Eyebrows, badges, card meta |
| `text-button-sm` / `text-button` / `text-button-lg` | 15 / 17 / 20px | 1.33 / 1.41 / 1.2 | 0 | 600 | Sans | Buttons |
| notation | 15px | 1.6 | 0 | 500 | Mono | PGN, move lists, "1. e4 e5" |
| clock | 28px | 1.0 | −0.01em | 600 | Mono | Clocks in demos; `tabular-nums` |

### 3.4 Typographic rules

1. **Poster tracking is −0.03em on every heading from 22px up.** Body text is never tracked negatively.
2. **Headings are Ink, weight ≥600.** Never set a headline in weight 400 (Fold's rule, and it holds).
3. **Hero headline:** ≤2 lines on desktop and ≤4 on a 375px phone. Centered. `text-wrap: balance` is applied globally.
4. **Center-align only text of ≤2 lines.** Anything longer is start-aligned (left in LTR, right in RTL).
5. **Measure:** body text ≤ 65ch (`max-w-prose`); leads ≤ 36ch.
6. **Uppercase-in-headline** (Fold's "OUR GOAL"): an overline phrase in uppercase *at headline size* as the first line of an H2. Max once per page. Latin and Cyrillic scripts only.
7. **Numbers:**
   - `tabular-nums` wherever digits align: tables, clocks, balances, leaderboards.
   - Minus sign is `−` (U+2212), set tight: `−12`, `+18`.
   - Money is always `12.40 USDT` (2 decimals, unit after, non-breaking space). TON uses up to 4 decimals.
   - Ratings are integers. Time controls use `3+2` (Mono).
8. **Inline links in body copy are always underlined** (`link-inline`). Standalone links (`link`) underline on hover.
9. **Minimum text size is 12px**, and 14px for anything a player must read to decide (fees, rules).
10. **Emoji are never used as icons or section markers.** The only "emoji-like" moment is the Pawn Tittle, and it is an SVG.

### 3.5 Pawn Tittle (signature)

The dot above an "i" in the hero headline is replaced by a **pawn head**: an Ink ball with a subtle grain, sized to the tittle. It pops in on load and tilts on hover. A pawn is a stem with a ball on top, just like an "i".

**Anatomy:**

```html
<h1 class="text-display text-fg text-center">
  <span class="sr-only">Skill is the only edge.</span>
  <span aria-hidden="true">
    Sk<span class="tittle-host">ı<span class="tittle"><svg><!-- pawn head --></svg></span></span>ll is the only edge.
  </span>
</h1>
```

**Spec:**

- **Glyph:** the host letter is a dotless **ı (U+0131)**, so the real dot never peeks out. The whole line is `aria-hidden` and duplicated in `sr-only`, so screen readers read "Skill", not "Skıll".
- **Size:** 0.2em × 0.2em. Position: centered over the stem at `top: 0.02em` (tune per font, then lock in a CSS variable `--tittle-offset`).
- **Look:** Ink fill, `grain-ink` overlay, a 1px White highlight at top-left (`shadow-edge`).
- **Load:** `animate-pop` (200ms, `ease-pop`) starting 300ms after first paint. It is scale-only and never changes opacity, so the headline is readable in the first frame.
- **Hover** (pointer devices only): `rotate(-12deg) scale(1.15)`, 75ms, `ease-pop`. **Tap** does nothing.
- **Reduced motion:** static, no pop, no tilt.
- **Fallbacks:**
  - Locales whose headline has no "i"/"j", or scripts without tittles (ru, zh, ja, hi, ar): use the **trailing pawn**, the same pawn head placed after the final punctuation at 0.3em.
  - Never force a word choice just to create an "i".

### 3.6 Headline writing patterns

- **Poster:** a short declarative headline without a terminal period. "Skill is the only edge"
- **Split lines:** break after the verb or at the natural pause. Never orphan a single word on the last line (balance handles most cases; check de and ru).
- **Section H2 + lead:** the H2 makes a claim, the lead proves it in ≤2 sentences.

### 3.7 Multilingual typography

| Locale | Font | Tracking | Line-height | Other |
|---|---|---|---|---|
| en es fr de pt | Onest | −0.03em | As scale | de/fr headlines run ~30% longer: test the hero at 375px |
| ru | Onest (Cyrillic) | −0.03em | As scale | Uppercase overlines allowed |
| zh, ja | Onest for Latin, then Noto Sans SC / JP | **0** | Display 1.12, body 1.7 | No uppercase; no Pawn Tittle; avoid italics |
| hi | Noto Sans Devanagari 400 / 700 | **0** | Display 1.25, body 1.7 | Conjuncts break with negative tracking |
| ar | Noto Sans Arabic 400 / 700 | **0** (spacing breaks joining) | Display 1.25, body 1.7 | `dir="rtl"`, logical properties, mirrored layout, numerals stay Western |

`theme.css` applies these through `:lang()`. Load script fonts only on their locale's layout, with subsets restricted to that script.

---

## 4. Layout

### 4.1 Grid and containers

| Token / utility | Width | Use |
|---|---|---|
| `shell-prose` | 640px | Articles, legal pages, FAQ answers |
| `shell-content` | 928px | Feature sections (the measured Fold width) |
| `shell-main` | 1024px | **Default page column**, nav, hero |
| `shell-wide` | 1200px | Footer bento, pricing comparison, leaderboard |
| Full bleed | 100% | Ink band and Night panel grounds (content inside still uses a shell) |

- `shell-*` = `min(100% − 2 × gutter, container)`, centered.
- **Gutter** (`px-gutter`) runs 20px → 48px.
- **Grid:** 12 columns inside the shell with a 24px column gap (16px below `md`). Use CSS grid with `gap`, never margins between siblings.
- **Density rule:** a text block never exceeds 60% of the viewport width on desktop. The rest is air.

### 4.2 Breakpoints

Tailwind defaults.

| Name | Min width | Layout shift |
|---|---|---|
| base | 0 | Single column, sticky bottom CTA bar, hamburger nav |
| `sm` | 640px | Chips wrap in rows of 2–3 |
| `md` | 768px | Split sections go 2-column (6/6); bento 2-up |
| `lg` | 1024px | Full nav chips, QR dock appears, split 5/7 asymmetry |
| `xl` | 1280px | Display type reaches 100px |
| `2xl` | 1536px | Nothing new. The layout stops growing; air increases. |

Test widths: **360, 390, 768, 1024, 1280, 1536**. 360px represents small Android phones in the Telegram in-app browser.

### 4.3 Section rhythm

- Vertical padding: `section-y` (64 → 120px). Adjacent Canvas sections share one padding, never stacking two.
- Heading → lead: 16px. Lead → demo or CTA: 32px (40px on desktop).
- Default Card padding follows the responsive inset in §0. Panel padding: 24 → 48px (`p-panel`).
- Element gap: 8px base; chips 8px; buttons 12px apart; card grids 24px.

### 4.4 Composition patterns

| Pattern | Structure | Where |
|---|---|---|
| **Poster hero** | Centered: object cluster → display headline → lead → CTA row → "In public beta" note. Height set by content (never `100vh`). | Home, landing pages |
| **Split** | Text (5 cols) + demo (7 cols); alternate sides down the page. Mobile: text first, demo second. | Feature sections |
| **Chip field** | H2 + lead + a wrapped row of feature chips | Trust ("No …" chips), time controls |
| **Band** | Full-bleed Ink or Night ground, 24px radius inset at `shell-wide` on desktop (full bleed with no radius on mobile), 64px headline in White, demo inside | Wallet, "Inside the app" |
| **Bento** | 12-column grid of 24px-radius tiles with spans of 4/8/6 and row-span 2 | Footer, feature overview |
| **Statement** | Uppercase overline-in-headline H2 + short paragraph + illustration | Mission, philosophy |
| **Ledger** | A table or list of real rows (matches, transactions, fees) in a white card | Leaderboard, fees, wallet |

### 4.5 Layers (z-index)

| Layer | z | Elements |
|---|---:|---|
| base | 0 | Content |
| raised | 10 | Overlapping cards, the tittle |
| sticky | 40 | Sticky nav pill, mobile CTA bar |
| dock | 50 | QR dock |
| dropdown | 60 | Language menu, tooltips |
| overlay | 100 | Sheet and modal backdrop |
| modal | 110 | Modal, mobile nav sheet |
| toast | 140 | Toasts ("Link copied") |

This matches the Mini App scale at 0 / 40 / 50 / 100 / 110 / 140 so shared mental models hold.

---

## 5. Space, shape, elevation

### 5.1 Spacing scale

8px base with a 4px half-step, using Tailwind's default `--spacing: 0.25rem` multiplier.

| Token | px | Tailwind | Typical use |
|---|---:|---|---|
| 2xs | 4 | `1` | Icon-to-text inside a badge |
| xs | 8 | `2` | Base gap, chip gap |
| sm | 12 | `3` | Button gap, compact card rows |
| md | 16 | `4` | Heading → lead, list rows |
| lg | 24 | `6` | Card padding, grid gap |
| xl | 32 | `8` | Lead → CTA |
| 2xl | 48 | `12` | Within-section groups |
| 3xl | 64 | `16` | Minimum section padding |
| 4xl | 96 | `24` | Hero top on desktop |
| 5xl | 120 | `30` | Maximum section padding |
| 6xl | 160 | `40` | Space above the footer bento |
| `gutter` | 20 → 48 | `px-gutter` | Page side padding |
| `section` | 64 → 120 | `py-section` / `section-y` | Section padding |

### 5.2 Radius roles

Fold uses seven radii, not two. Each radius belongs to a role; don't pick by eye.

| Utility | px | Role |
|---|---:|---|
| `rounded-control` | 8 | Nav chips, icon buttons, inputs, selects, tooltips, table containers on mobile |
| `rounded-card` | 12 | Cards, QR dock, board frame, toasts |
| `rounded-media` | 16 | Images, screenshots, video, illustrations with plates |
| `rounded-device` | 20 | Screen inside a device frame |
| `rounded-panel` | 24 | Bento tiles, Ink and Night bands, modals, sheets (top corners), sticky nav pill |
| `rounded-frame` | 40 | Device outer frame |
| `rounded-pill` | 9999 | Buttons, feature chips, badges, toggles, segmented controls |

**Nested rule:** inner radius = outer radius − padding (minimum 4px). Board squares have 0 radius.

### 5.3 Elevation

All shadows are navy-tinted and exact to the measured site.

| Utility | Value | Use |
|---|---|---|
| `shadow-hairline` | `0 1px 4px rgb(32 41 76 / .04)` | Rows lifted off Fog without a card |
| `shadow-control` | `0 1px 4px rgb(32 41 76 / .10)` | Buttons, nav chips, icon buttons |
| `shadow-nested` | `0 4px 11px / .07, 0 1px 3px / .12` | Card inside a card, dropdowns |
| `shadow-float` | `0 6px 16px / .12, 0 1px 5px / .09` | Hero objects, device mockups, sticky nav pill |
| `shadow-card` | `0 9px 25px rgb(32 41 76 / .12)` | Default card, board frame |
| `shadow-edge` | `0 1px 0 rgb(255 255 255 / .53)` | Top highlight on Voltage and on the tittle |
| `inset-shadow-well` | `inset 0 0 4px rgb(32 41 76 / .05)` | Inputs, QR code well |

- **Surface levels:** at most three (Canvas → Card → Nested). A fourth level means the design needs restructuring.
- **Borders vs shadows:** on Canvas, cards use a shadow with no border. On Ink and Night surfaces, shadows are invisible, so use a 1px `border-line` hairline.
- **Hover elevation** (interactive cards only): `shadow-card` → `shadow-float` plus `translateY(-2px)`, 150ms `ease-standard`.

---

## 6. Iconography and imagery

### 6.1 Icons

- **Library:** **Phosphor Icons (regular weight), vendored into the repo** at `website/src/icons/` (MIT, licence included). Regular weight draws at a 1.5px stroke on a 24px grid, which is the weight this system calls for.
  - Use `<Icon name="…" size={20} />` from `@/icons`; 20px inline, 24px standalone. Colour comes from `currentColor`, so set `text-icon` (Steel) or inherit from a button.
  - Add an icon by dropping its SVG into `website/src/icons/svg/` and running `npm run icons`, which regenerates `generated.ts` and the `IconName` union. No runtime icon dependency, and only the icons in use reach the bundle.
- **Chess pieces:** a custom 6-piece SVG set drawn to the Fog Board spec (§2.5). Used in demos, the Pawn Tittle and small inline glyphs. Never use Unicode ♞ glyphs in production UI; they render inconsistently across platforms.
- **Brand marks:** official Telegram, TON and Tether (USDT) SVGs, unmodified, following each brand's guidelines. Monochrome Ink versions are allowed only where the brand provides them.
- **Directional icons** (arrows, chevrons) get `flip-rtl`.
- **Icon-only buttons** always have an `aria-label`.

### 6.2 Illustration direction: "the chess table, drawn"

The hero and statement sections use a **hand-drawn object illustration style**:

- Crisp shapes, true-to-life color and a small soft contact shadow.
- Objects float on Fog with **no background plate**, overlapping slightly.
- **Object vocabulary** (only this subject has these):

| Object | Detail to get right |
|---|---|
| Wooden chess clock | Two faces, one flag up |
| Ivory and ink pawns, a toppled king | — |
| Paper scoresheet with handwritten notation | `1. e4 e5 2. Nf3` |
| Tournament trophy | Small, not gaudy |
| USDT coin and TON coin | Official marks, flat, never 3D-extruded logos |
| Telegram paper plane | — |
| Phone showing the Mini App | Real screenshot inside a device frame |
| Coffee cup | The tournament hall's constant |

- **Palette inside illustrations:** true color, with Ink as the darkest value. No neon, no glow, no gradients.
- **Never:** photoreal 3D renders, glossy crypto coins, robots or "AI brain" imagery, casino chips, dice, money stacks, lightning bolts.
- **Commission or generate at 2× size**, export AVIF with WebP fallback, and ship the SVG version wherever the art is vector.

**Generation prompt template** (when AI-assisted art is used, retouch before shipping):

> Hand-drawn editorial illustration of a single [OBJECT] for a chess website, crisp clean shapes, subtle paper texture, true-to-life colors, darkest tone deep navy #20294C, small soft contact shadow directly beneath, isolated on plain #F0F1F5 background, no outline stroke, no gradient background, no text, no logo, three-quarter view, generous negative space.

### 6.3 Product imagery

- **Device mockups:** an iPhone-style frame (`rounded-frame` outer, `rounded-device` screen) with real Mini App screenshots.
  - Always ship a **light/dark pair**. The Mini App is dark (Obsidian), and its light theme exists too.
  - A "Toggle theme" pill cross-fades the pair: 200ms opacity, no layout shift.
- **Screenshots:** captured at 3× from production with realistic example data. **Never show real users' names, balances or wallet addresses.** Seed demo accounts instead.
- **Browser frame** (for web portal shots): 12px radius, a Mist top bar with three Silver dots, and a URL pill showing the real domain.
- **Photography:** only the real team, on the Voltage team tile. No stock photos.
- **Alt text:**
  - Mockups get a descriptive alt of 1–3 sentences: what's on screen and why it matters.
  - Decorative objects get `alt=""`.
  - The live board has `aria-label` plus a text move list.

### 6.4 Social and sharing images

**OG template** (1200 × 630):

- Fog ground.
- The poster headline in Onest 700 at −0.03em, 88px, Ink, left-aligned, max 2 lines.
- One illustration object on the right.
- Logo lockup bottom-left.

Generate per page with `next/og` and per locale; use Noto fonts for zh / ja / hi / ar. The same template powers Telegram link previews, so keep text inside the central 1000 × 500 safe area.

### 6.5 Logo

The public website uses the owner's text-only direction: **CHESS** above **Play-to-Earn**. Header, sticky navigation, phone menu, play handoff, footer, and sharing previews use the same outlined lettering. There is no accompanying chess-piece icon. Black lettering is used on light surfaces; white lettering is used on Ink. No gradients, raster embedding, glow, or animation.

`Logo` renders **CHESS** in Barlow Condensed 700 at 28px visible height, followed by a 5px gap and **Play-to-Earn** in Onest 400 at 12px visible height. The combined lockup is 86.503 × 45px. Reserve 12px of clear space. The accessible text includes both lines. The product's metadata and legal name remains Web3Chess. The tagline is owner-specified branding; supporting money copy continues to explain stake loss and avoid promised outcomes.

Construction: `website/src/lib/brand.ts` and `brand-lettering.ts`. `w3chess-logo.svg`, `w3chess-logo-inverse.svg`, and `w3chess-logo-mono.svg` are text-only exports. `w3chess-mark.svg`, `w3chess-mark-inverse.svg`, `w3chess-symbol.svg`, `w3chess-symbol.png`, and `w3chess-avatar.png` use the outlined C initial for metadata. `npm run brand:build` regenerates these exports plus the 64px favicon and 180px touch icon. Sharing previews render `BrandWordmark` directly, preserving the same geometry. Keep the OFL font licenses. See [`website/public/brand/README.md`](../../website/public/brand/README.md).

This change applies to the marketing website. Mini App and Telegram account artwork are separate surfaces.

---

## 7. Motion

### 7.1 Principles

1. **Motion explains a chess thing** (a move, a clock tick, a king falling) or confirms an action. It never decorates.
2. **Content is readable in the first frame.** No section waits at `opacity: 0` for JavaScript. Reveals are scroll-driven CSS (`reveal` utility) that degrade to fully visible.
3. **One orchestrated moment per page** (home: the toppling king). Everything else is micro.
4. **Transform and opacity only.** Never animate layout, filters or `backdrop-filter`.

### 7.2 Tokens

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 75ms | Tittle tilt, press-down |
| `--dur-fast` | 100ms | Link underline |
| `--dur-base` | 150ms | Color, border, shadow, hover lift |
| `--dur-medium` | 200ms | Theme cross-fade, tooltip, tittle pop |
| `--dur-slow` | 500ms | Mockup transforms, sheet open |
| `--dur-reveal` | 640ms | Section reveal (JS fallback timing) |
| `ease-standard` | `cubic-bezier(.4,0,.2,1)` | Default (measured) |
| `ease-pop` | `cubic-bezier(.06,.94,.67,1.01)` | Springy overshoot (measured) |
| `ease-enter` | `cubic-bezier(.2,0,0,1)` | Things arriving |
| `ease-exit` | `cubic-bezier(.4,0,1,1)` | Things leaving (use 0.75× duration) |
| `motion.spring.snappy` | stiffness 350, damping 25 | Toggles, segmented thumb (same as the Mini App) |
| `motion.spring.soft` | stiffness 170, damping 26 | Sheets, mockups settling |

### 7.3 Catalog

| Motion | Spec |
|---|---|
| **Pawn Tittle** | Pop on load (§3.5): 200ms `ease-pop`, 300ms delay. Hover: −12°, ×1.15, 75ms. |
| **Section reveal** | `reveal`: from translateY(16px) + opacity 0, driven by `animation-timeline: view()` over `entry 0%–55%`. Children stagger 60ms when done in JS. Elements already in view render complete. |
| **Hero objects** | Idle float of ±4px over 6s, alternating phase per object. Pointer parallax ≤12px on `lg+`. Disabled on touch devices and with reduced motion. |
| **Board move** | Piece slides 200ms `ease-standard`. Last-move highlight fades in 150ms. Demos auto-play one move every 1.6s and pause when off-screen or hovered. |
| **Clock** | Digits tick without animation. Under 10s the face turns `caution` (no pulsing; the Mini App's pulse rule is to avoid alarm spam). |
| **Live dot** | `animate-live`: an opacity pulse over 1.6s. |
| **Dash** | `animate-dash`: SVG strokes (move arrows, route lines) draw in 1.2s `ease-enter`. |
| **Toppling king** | 6 scroll-scrubbed stages: upright → wobble 6° → 18° → 40° → 72° → lying down with a small bounce. Scrubbed with `animation-timeline: view()` on a 200vh sticky stage. Reduced motion: shows stage 6 statically, with the caption. |
| **Mockup theme toggle** | Light/dark images stacked, 200ms opacity cross-fade. |
| **Hover lift** | Interactive cards only: −2px, `shadow-card` → `shadow-float`, 150ms. |
| **Button press** | `scale(.98)` for 75ms. No ripple. |
| **Sticky nav pill** | Appears after 480px of scroll: translateY(−8px) → 0 plus fade, 200ms `ease-enter`. Hides with `ease-exit`. |
| **Sheets and modals** | Backdrop fades in 200ms. Sheets rise with `spring.soft`; modals scale from .98, 200ms `ease-enter`. |
| **Toast** | Rises 8px + fade, 200ms; auto-dismisses after 4s; pauses on hover. |

### 7.4 Reduced motion

`prefers-reduced-motion: reduce` collapses all durations to 1ms (`theme.css`) and must also:

- Stop auto-playing board demos (show the final position plus a "Play moves" button).
- Disable parallax and idle floats.
- Show the final toppling-king stage.

Framer Motion: wrap the app in `<MotionConfig reducedMotion="user">`.

---

## 8. Components

### 8.0 Rules for every component

- **States:** default · hover (pointer only, via `@media (hover:hover)`) · focus-visible · active/pressed · disabled · loading. Data widgets also need empty, error and stale.
- **Focus:** a 2px `outline-focus` ring with 2px offset, set globally. Never remove it.
- **Hit area:** ≥44 × 44px on touch. Use padding or `::after` expansion when the visual is smaller.
- **Disabled:** 45% opacity plus `cursor: not-allowed`, and a reason shown nearby when it isn't obvious.
- **Logical properties** everywhere (`ps-*`, `me-*`, `start-*`, `text-start`) so RTL works automatically.
- **Copy** comes from `messages/<locale>.json` (next-intl). No hard-coded strings.
- **Build on Radix primitives** (or React Aria) for Dialog, Popover, Tabs, Accordion, Tooltip and Switch; style them with tokens.

### 8.1 Button

| Variant | Ground | Text | Border | Shadow | Hover | Use |
|---|---|---|---|---|---|---|
| **Primary** | `bg-inverse` (Ink) | White | — | `shadow-control` | Ground → Royal `#0A2D67` | The one main action per view: **Play in Telegram** |
| **Secondary** | `bg-surface` / transparent | Steel | 1.5px `border-line-strong` | — | Text and border → Royal | Supporting action: "See how wagers work" |
| **Inset** | `bg-inset` (Fog) | Royal, `text-chip` | 1px `border-line` (Silver) | `shadow-control` | Border → Royal | Nav chips, store/platform links (the measured Fold nav chip) |
| **Ghost** | Transparent | Ink | — | — | `bg-inset` | Quieter actions beside the primary, including the home puzzle link; shared `Button` / `ButtonLink` variant `ghost` |
| **On dark** | White | Ink | — | — | Ground → Mist | Primary action on Ink or Night surfaces |
| **Link** | — | `text-fg-link` | — | — | Underline | "Read the manifesto →" |
| **Icon** | `bg-surface` | Steel | — | `shadow-control` | Ground → Fog | Close, copy, theme toggle. 8px radius, 8px padding. |

| Size | Height | Padding (x) | Type | Radius | Icon |
|---|---:|---:|---|---|---:|
| sm | 36px (hit area 44) | 14px | `text-button-sm` | pill | 16 |
| md | 48px | 20px | `text-button` | pill | 20 |
| lg | 56px | 28px | `text-button-lg` | pill | 20 |

- **Inset chip size** (measured): 40px high, 7/12 padding, `rounded-control`.
- **Pressed:** `scale(.98)`.
- **Loading:** label stays in place (invisible) with a 16px spinner centered, `aria-busy="true"`, width locked.
- **Icon placement:** leading icon for objects ("Telegram"), trailing arrow for navigation. Arrows flip in RTL.
- **Never:** Signal- or Voltage-filled buttons, gradients, more than one Primary in view, all-caps labels.

### 8.2 Play in Telegram CTA

The conversion component, used in the hero, the sticky nav pill, the mobile CTA bar, the final CTA and pricing.

- **Anatomy:** Primary button with the Telegram logo (monochrome White) + the label **"Play in Telegram"**. Beneath it, a `text-caption text-fg-muted` note: "Free to play · No download".
- **Link:** `https://t.me/<BOT_USERNAME>/app`. `BOT_USERNAME` comes from the backend `TELEGRAM_BOT_USERNAME` (currently defaulting to `FinChess_bot`; the codebase also references `Web3ChessBot`, so confirm the canonical bot before launch, §14.4). Read it from an env var at build time, never inline.
- **`startapp` warning.** The Mini App's home route treats **any `start_param` that isn't `ref_…` or `arena` as a game id** and navigates to `/game?id=…`, in `frontend/src/app/[locale]/home/page.tsx`. So, until the app whitelists a campaign prefix:

  | Parameter | Behaviour |
  |---|---|
  | none | Opens home. **Default for website CTAs.** |
  | `startapp=arena` | Opens matchmaking. Use on "Find a game" CTAs. |
  | `startapp=ref_<code>` | Referral landing pages only |
  | `startapp=mk_<id>_<channel>_<target>` | Marketing deep link the app already understands: `mk_` + a numeric content-card id + a 1–3 letter channel + an optional target (`arena`, `academy`, `challenges`, `wallet`). It fires a `marketing_launch` telemetry event and routes to the target. Usable for website attribution **only with an id reserved from the Marketing Content OS** — don't invent one. |
  | anything else | **Broken.** Any other value is read as a game id and sends the player to a game that does not exist. Track clicks on the website side instead (§12.4). |

- **Desktop behaviour:** the link still works (it opens Telegram Desktop or Web). Next to it, show "or scan with your phone" pointing to the QR dock.
- **In the Telegram in-app browser:** the same link opens the Mini App natively.

### 8.3 Navigation

**Top bar** (static, scrolls away):

- **Layout:** `shell-main`, 88px tall on desktop, 64px on mobile. Logo lockup at the start; inset link chips in the middle; Primary CTA at the end.
- **Desktop links:** How it works · Academy · Premium · Fair play · Blog, plus the language switcher.
- **Active page:** the chip gets a Royal border and `aria-current="page"`.

**Sticky nav pill** (`lg+`, after the hero actions scroll away; 480px fallback on pages without a hero):

- Centered, `top: 16px`, `rounded-panel` (24px).
- Ground: Fog at 85% + `backdrop-blur-sm` (8px). This single element is the only blur on the page besides the QR dock.
- `shadow-float`, 8px padding.
- Contents: mark only + 4 text links (`text-body` 600, Ink; active in Royal with a 4px Signal dot below) + a Primary sm CTA.

**Mobile** (<`lg`):

- **Bar:** logo + language icon button + menu icon button.
- **Menu:** a full-height sheet (`rounded-panel` top corners, `z-modal`) containing:
  - Links as `text-heading-md` rows with 56px targets.
  - The language list.
  - A Primary lg CTA pinned at the bottom with `padding-bottom: max(24px, env(safe-area-inset-bottom))`.
- **Behaviour:** focus is trapped inside; Esc and swipe-down close it.

**Language switcher:**

- Inset icon button (globe) → a popover listing the 10 languages **in their own names** (English, Español, Français, Deutsch, Русский, Português, 中文, हिन्दी, العربية, 日本語). The current language is checked.
- Changing language keeps the path (`/de/premium` → `/ru/premium`) and stores the preference in a cookie `NEXT_LOCALE`, matching next-intl.

**Skip link:** "Skip to content", visible on focus, top-start, `z-toast`.

### 8.4 QR dock (desktop) and mobile CTA bar

**QR dock** (`xl+`, every page):

- **Placement:** `position: fixed`, `inset-inline-start: 20px`, `bottom: 24px`, `z-dock`.
- **Breakpoint note:** Fold shows this from `lg`, but at 1024px our content column reaches the viewport edge and the dock overlaps it. Show it from `xl` instead.
- **Look:** 116 × 116px, Mist at 50% + 8px backdrop blur, `rounded-card`, 8px padding. Measured on Fold.
- **Contents:** a 100 × 100px QR code in an `inset-shadow-well` encoding the §8.2 link; a label tooltip on hover reads "Scan to play in Telegram".
- **Expanded on hover or focus** (200ms): the dock grows into a card with "Play on mobile" (`text-heading-sm`), "Scan with your phone camera" (`text-caption text-fg-muted`) and a Copy link icon button.
- **Hidden** when the final CTA section, which has its own QR, is in view.

**Mobile CTA bar** (<`lg`):

- **Appears** after the hero CTA scrolls out of view.
- **Placement:** fixed to the bottom, `z-sticky`, Fog at 92% with a top hairline, padding `12px 16px max(12px, env(safe-area-inset-bottom))`.
- **Contents:** a Primary md CTA at full width.
- **Hidden** while the mobile nav sheet is open or the footer is in view.

### 8.5 Badges, metadata and section labels

Use `website/src/components/ui/Badge.tsx` for static metadata. `Badge` has neutral, accent and outline tones; `BadgeRow` wraps metadata; `Eyebrow` is a quiet section label. This Concrete Poster recipe supersedes the older Fog chip table.

- **Geometry:** Onest 14px/1.4, weight 500, normal case and tracking; minimum 28px high; 4px block / 10px inline padding; 8px control radius; 1px border. Optional Phosphor icon is a fixed 16px with a 6px gap. Icons never shrink and labels wrap without shrinking type, truncating a claim, or stretching the container.
- **Meaning:** neutral for categories and verified status; mint accent for one introductory badge per hero; outline for age restrictions or qualifications. Do not label a feature Live, New, Premium or Free without evidence. Color accompanies text, never supplies meaning alone.
- **Position:** stay in normal flow at intrinsic width; never stretch a text badge to fill a row. Metadata rows wrap with 8px gaps, keeping badges non-shrinking and labels inside the parent width. Hero badges live in the introductory stack, 20px away from the headline; card metadata is at least 16px away from a heading. Do not absolutely position text badges over logos, illustrations, a board, a CTA or another badge. An online dot may attach to an avatar, but text metadata gets its own row.
- **Hierarchy:** supporting sections use `Eyebrow`, not repeated mint badges. An age note belongs beside the relevant wager information and in the shared footer. Category badges belong with article metadata. Decorative badges are not added merely to fill empty space.
- **Interaction:** static `Badge` is not a control. Filters, time controls and actions use shared `Button` with an at-least-44px hit area and their own selected state; do not make a tiny clickable badge.
- **Responsive / RTL:** allow both row and label to wrap, use logical spacing, test 320px, longer labels and RTL. Keep the icon and text together. Do not lower font size to avoid a collision.
- **Marketing exports:** use the same passive-label hierarchy, Onest and fixed icon/text gap. Native 1080px badges use 30px type, 30px icons, 20px inline padding and at least 54px height. Templates keep the badge in the header with half-mark clear space; a long label moves to its own row. The complete badge is inside the selected safe guide and counted in collision checks. See `marketing/templates/renderer.js` and `AUDIT.html`.


### 8.6 Cards and tiles

| Card | Spec |
|---|---|
| **Default card** | `bg-surface`, `rounded-card`, `p-card`, `shadow-card`, no border. Title `text-title`, body `text-body-sm text-fg-muted`, 8px row gap. |
| **Nested card** | `bg-surface` inside a `bg-wash` panel, or `bg-canvas` inside a card; `shadow-nested`, 16px padding. |
| **Interactive card** | Default card wrapped in a link/button with hover lift (§7.3) and a trailing arrow icon. The whole card is clickable, and it contains no other interactive elements. |
| **Bento tile** | `rounded-panel`, 24–32px padding, spans on a 12-column grid. Surfaces: Surface, Signal (1), Voltage (1), Night (1). |
| **Voltage card** | `data-surface="voltage"`, `rounded-card` or `rounded-panel` (bento), `shadow-edge`, content in Abyss at `text-heading-md` 600. One per page. |
| **Signal tile** | `data-surface="signal"`, `rounded-panel`, Ink text. Home: "Scan & play" QR tile in the footer. |
| **Night panel** | `data-surface="night"`, `rounded-panel`, `p-panel`, grain. Holds device mockups or app UI, with `bg-surface` (Night Raised) cards and hairline borders. |
| **Statement card** | No card at all: plain text on Canvas. Not everything is a card. |

### 8.7 Chess and game components

**Match card** (live and recent matches):

- **Container:** default card, 16px padding, 3-row grid.
- **Row 1:**
  - Badge (Live/Finished).
  - Time control in Mono (`3+2`).
  - Stake: `5.00 USDT` in `text-label tabular-nums`, or the "Free" chip.
- **Rows 2–3, one per player:**
  - 32px avatar (initials fallback on Mist).
  - Display name (`text-body` 600, truncated at 1 line, **HTML-escaped**).
  - Rating (Mono, Dusk).
  - Result or clock at the end.
- **Data honesty:** show public data only; respect privacy settings; examples must be labelled "Example" in demos.

**Leaderboard:**

- **Container:** white card holding a table, `shell-wide`.
- **Columns:** # · Player · Rating · Games · Win % · (Winnings USDT, only if the product publishes it).
  - Header in `text-label text-fg-muted`; rows 56px tall with `border-line-soft` dividers.
  - Top 3 get their rank in `text-stat` (1st in Ink on a Voltage wash is **not** allowed, to keep Voltage scarce; use `king` gold for the rank-1 crown icon only).
  - Current season switch: segmented control (Season / All-time).
- **Mobile:** collapses to rank + player + rating, with the rest in an expandable row.
- **States:** skeleton rows (10 × 56px), empty ("The season just started — play to take the first spot"), error (retry).

**Fog Board widget:**

- Square, `max-width: 480px`, `rounded-card` frame, `shadow-card`, colors from §2.5.
- **Modes:**
  - *static FEN*
  - *auto-play PGN* (1.6s per move, pauses on hover or when off-screen)
  - *puzzle* (a player drags or taps a move; correct → Win flash; wrong → Loss flash on the square + "Try again")
- **Engine:** `chess.js` for rules, `react-chessboard` for rendering (both already used in `frontend/`).
- **Accessible alternative:** a visible move list plus a text input for moves ("Type a move, e.g. Nf3").

**Move list:** Mono `notation`, two columns (white/black) with move numbers in Dusk; the current move gets a Mist wash; `ol` semantics.

**Clock:**

- Mono `clock`, `tabular-nums`, in a pill with `bg-surface`.
- The active side has an Ink fill and White digits; under 10s the digits turn `caution`.
- Format: `m:ss`, plus tenths under 10s.

**Wager tier selector (demo):**

- A segmented grid of pills, three per row: 1 · 5 · 10 · 25 · 50 · 100 · 250 · 500 · 1,000 USDT, mirroring the app lobby's stake presets (`LOBBY_STAKE_PRESETS` in `website/src/lib/config.ts`). A note says the app also takes a custom amount from 1 USDT, so the presets never read as a maximum.
- Below it: "Winner receives" computed as `2 × stake − commission`, with the commission read from config. A `text-caption` risk note sits directly under it (§10.4).
- On the marketing site this is a **non-transactional demo**. It never takes input that implies a real bet.

**Rating delta:** `+12` in `text-fg-win` / `−8` in `text-fg-loss`, Mono, with a ▲/▼ icon for non-color redundancy.

### 8.8 Money and Web3 components

**Transaction row** (wallet demo on the Night panel):

- Leading 36px icon tile: deposit ↓, withdrawal ↑, wager ♟, winnings 🏆 — as SVG icons, not emoji.
- Title `text-body` 600 + meta `text-caption` (time).
- Trailing amount in `text-body` 600 `tabular-nums`: `+18.24 USDT` in win color, `−5.00 USDT` in default Ink/White (spending isn't a "loss").
- A status chip when not complete: "Pending confirmation" (caution) or "Processing".

**Address chip:**

- Mono `text-label`, truncated middle `UQBt…x7Qk`, `bg-inset`, `rounded-control`, followed by a Copy icon button.
- Toast "Address copied".
- Full value in `title` and `aria-label`.

**Transaction link:** "View on Tonviewer ↗" (`link`, `rel="noopener noreferrer"`, opens in a new tab with an external icon plus visually hidden "(opens in new tab)").

**Fee table:**

- Ledger pattern with Item · Fee · When it applies. Rows: Deposit fee · Win commission · Withdrawal fee · Premium price.
- **Values come from a config endpoint or CMS at build time. Never hard-code.**
- Footnote with the last-updated date.

**Asset marks:** USDT and TON official logos at 20px next to amounts in explanatory sections only (not in every row).

### 8.9 Pricing (Premium)

**Billing switch:**

- Segmented control, `rounded-pill`, Fog track, White thumb with `shadow-control` moving on `spring.snappy`.
- Options: "Monthly" / "Annual", with a "−15%" badge on Annual (real app copy).

**Plan cards (2):**

- **Basic**
  - Default card.
  - Plan name `text-title`, price `text-stat` (accent face) + `/month` `text-caption`.
  - A feature list (Check icons in Steel).
  - Secondary CTA.
- **Premium**
  - Default card with a 1.5px `border-line-strong` in Premium color and a "Premium" badge.
  - Primary CTA "Get Premium in Telegram".
  - **Premium never uses Voltage.**

**Feature rows (from real copy):**

- Play-to-Earn access
- Global ranking sync
- Custom board skins
- Ad-free
- 2× rewards & XP boost
- Priority matchmaking

**Comparison table:** a sticky header row on `md+`; `✓`/`—` with visually hidden "Included"/"Not included".

**Legal line:** "Subscriptions auto-renew until cancelled." (`text-caption`) under the cards.

### 8.10 Content components

| Component | Spec |
|---|---|
| **Section header** | Optional overline → H2 (`text-heading-lg`) → lead (`text-lead text-fg-muted`, ≤36ch). Start-aligned in splits, centered in hero/statement. |
| **Feature list** | 2-column grid on `md+`: 40px icon tile (Fog, Steel icon, `rounded-control`) + `text-title` + `text-body-sm` Dusk. |
| **Stat** | `text-stat` accent face + `text-caption` label beneath. **Real, sourced numbers only**, with a "Last updated" date where they change. No stats is better than invented stats. |
| **Testimonial** | White card, quote `text-body-lg`, 40px avatar, name + Telegram handle (with permission) + rating. Show a "Wall of love" as a masonry of 6–9 cards, real quotes only. |
| **FAQ accordion** | Each item: button row (`text-title`, 64px min height, plus/minus Steel icon rotating 45°, 150ms), panel `text-body text-fg-muted` ≤65ch, `border-line-soft` dividers. Uses `<details>`/Radix Accordion; deep-linkable by `#id`; `FAQPage` JSON-LD. |
| **Tabs** | Underline tabs: `text-body` 600 Dusk → Ink when active, with a 2px Ink indicator sliding 200ms. Arrow-key navigation. |
| **Tooltip** | Ink ground, White `text-caption`, `rounded-control`, 6/10 padding, 150ms fade, 8px offset. Never holds essential information. |
| **Toast** | `rounded-card`, Ink ground, White text, optional icon, bottom-center (above the mobile CTA bar), `z-toast`, `role="status"`. |
| **Modal / Sheet** | Ink backdrop at 40%. Modal: `rounded-panel`, White, 32px padding, max 560px, title `text-heading-md`. Sheet (mobile): top corners 24px, grab handle 36 × 4 Silver. Focus trap, Esc closes, `aria-modal`. |
| **Inputs** | 48px, `bg-surface`, 1px `border-line`, `rounded-control`, `inset-shadow-well`, `text-body`. Label `text-label` above, helper `text-caption` below, error `text-fg-loss` + icon. Focus: border Steel + ring. |
| **Newsletter / waitlist** | Email input + Secondary button in one row (stacked on mobile); consent caption with a privacy link. Success: inline "You're on the list." |
| **Toggle switch** (measured) | 38 × 22, 3px padding, `rounded-pill`; off = Smoke track, on = Ink track; White 16px thumb on `spring.snappy`; `role="switch"`. |
| **Device frame** | See §6.3; a "Toggle theme" Inset chip above the frame. |
| **Article** | `shell-prose`; H1 `text-heading-xl`; meta row (category pill, date, reading time); body `text-body-lg`, 24px paragraph gap; images `rounded-media` breaking out to `shell-content`; blockquote `text-heading-sm` with a 2px Ink start border; code in Mono on Fog. |
| **Breadcrumb** | `text-caption` Dusk, `/` separators, current page Ink; `BreadcrumbList` JSON-LD. |

### 8.11 Footer (bento)

- **Placement:** `shell-wide`, 160px above the footer.
- **Bento row** (12 columns, row-span 2 where noted):
  1. **Signal tile** (4 cols × 2 rows): QR 140px on White with `rounded-card` + "Scan & play" `text-heading-sm` in Ink.
  2. **Voltage tile** (4 × 2): team photo + "Built by chess players" + a Careers link. *(If no real team photo exists, use the move-of-the-day board instead. Never use stock photos.)*
  3. **Statement link** (4 × 2, no tile): "How money moves on Web3Chess." as a `text-heading-md` link → `/trust`.
- **Link columns** (3 on `md+`, accordions on mobile):
  - **Play:** Play in Telegram · Academy · Premium · Leaderboard · Referral program
  - **Company:** Manifesto · Blog · Brand kit · Careers · Contact
  - **Trust:** Fair play · How money moves · Responsible play · Terms · Privacy · Cookie settings
- **Community row:** Telegram channel and chat, X — official links from config only.
- **Legal line:** `text-caption` Dusk with © year, legal entity name, a risk sentence (§10.4), "18+".
- **Language switcher** repeated at the end.

### 8.12 Compliance components

| Component | Spec |
|---|---|
| **Risk note** | `text-caption text-fg-muted` with a 16px info icon: "Wager matches involve real money and you can lose your stake. Play responsibly. 18+." Required directly under **any** mention or demo of wagers, fees or winnings. |
| **Region notice** | Banner above the hero when geo headers indicate a restricted region: Mist wash, `text-fg-caution` icon, `text-body-sm`, dismissible. Copy owned by legal, reusing the app's `RegionPrompt` messages. The **free-play** CTA stays available. |
| **Cookie banner** | Bottom-start card (`rounded-card`, `shadow-float`, max 420px): Necessary-only is the default; "Accept all", "Necessary only" and "Settings" have equal visual weight (Secondary buttons). No analytics fire before consent (§12.4). |
| **Age note** | "18+" badge next to wager features and in the footer. |

### 8.13 Data states (live widgets: leaderboard, live matches, stats)

| State | Treatment |
|---|---|
| Loading | Geometry-matched skeletons: Mist blocks with a slow shimmer (1.6s), static under reduced motion |
| Stale / refreshing | Keep content visible; show a small "Updated 2 min ago" caption |
| Empty | Friendly one-liner + CTA, e.g. "No live games this minute — start one." |
| Error | Keep the section shell; show "Live data is unavailable right now." + Retry (Secondary sm). Never show raw errors. |
| Build-time fallback | Pages are statically generated with the last good snapshot, so the site never renders a blank widget when the API is down |

---

## 9. Pages

### 9.1 Sitemap

Every route is prefixed by locale: `/{en|es|fr|de|ru|pt|zh|hi|ar|ja}/…`

| Route | Page | Primary job |
|---|---|---|
| `/` | Home | Get to the first match |
| `/how-it-works` | How it works | Matchmaking, time controls, free vs wager matches |
| `/academy` | Academy | Daily puzzle demo, mastery tracks |
| `/premium` | Premium | Plans, comparison, FAQ |
| `/fair-play` | Fair play | Rules, anti-cheat approach, disconnects, disputes |
| `/trust` | How money moves | Deposits, balances, commission, withdrawals + confirmation, fees table, Tonviewer |
| `/leaderboard` | Leaderboard | Public season standings |
| `/referral` | Referral program | Economics + "Get your link in Telegram" |
| `/manifesto` | Manifesto | Long-form brand statement |
| `/blog`, `/blog/[slug]` | Blog | SEO, openings, product news |
| `/brand` | Brand kit | Logo downloads, colors, usage |
| `/legal/terms`, `/legal/privacy`, `/legal/responsible-play`, `/legal/cookies` | Legal | — |
| `/play` | QR / deep-link landing | Auto-opens Telegram on mobile; shows QR + CTA on desktop |
| `404`, `500` | Errors | A toppled king + "This position doesn't exist." + Home / Play |

### 9.2 Home, section by section

Headlines are drafts for copy review. Figures in {braces} come from config.

| # | Section | Pattern · surface | Content |
|---|---|---|---|
| 1 | Nav | Top bar | §8.3 |
| 2 | Hero | Poster hero · Canvas | Object cluster (clock, pawns, scoresheet, phone). **"Skill is the only edge."** with the Pawn Tittle on the "i" of *Skill*. Lead: "Real-time chess inside Telegram. Play rated games for free, or put USDT on the board against players at your level." CTA: Play in Telegram + "Free to play · No download". Beta badge if applicable. |
| 3 | Proof chips | Chip field · Canvas | "Runs inside Telegram" · "No download" · "10 languages" · "Free games, always" · "USDT & TON wallet" |
| 4 | Matchmaking | Split (text start) · Canvas | **"Find a game in seconds."** Lead from app copy: close the app and Telegram tells you when an opponent is found. Demo: match card cycling "Searching…" → found; time-control filter tags `1+0 3+2 5+0 10+0`. |
| 5 | Wagers | Split (demo start) · Canvas | **"Put something on the board."** Wager tier selector demo, "Winner receives" maths with {commission}, risk note. Secondary CTA "How money moves" → `/trust`. |
| 6 | Academy | Split · Canvas | **"Train before you stake."** Puzzle-mode Fog Board (daily puzzle, mate in 2) + mastery track chips + "Train against the A.I." |
| 7 | Inside the app | **Night panel** | **"This is the arena."** Light/dark device pair of real Mini App screens (home, game, wallet) + toggle. Bridges to Obsidian Chess. |
| 8 | Progression | Bento · Canvas | **"Every win moves you up."** Tiles: XP and levels · Seasons & leaderboard preview (top 5) · Mystery Vault drops · Board themes. |
| 9 | Money | **Ink band** | **"Your balance, in plain sight."** Transaction rows demo, "Withdrawals confirmed in Telegram", "Every payout verifiable on Tonviewer", fee table link. No custody claims (§1.1). |
| 10 | Premium teaser | Split · Canvas | Two plan cards (compact) + "Compare plans" → `/premium`. |
| 11 | Mission | Statement · Canvas | **"OUR GOAL / To make skill the only thing that counts."** + a short paragraph + "Read the manifesto →". |
| 12 | Philosophy | Toppling king · Canvas | **"YOU KNOW, / It's only a game, after all."** Scroll-scrubbed 6 stages; caption on responsible play. |
| 13 | FAQ | Accordion · Canvas | 6 questions: Is it free? · How do wager matches work? · What are the fees? · How do withdrawals work? · What if I disconnect? · Is it available in my country? |
| 14 | Move of the day | **Voltage** card · Canvas | One position (static FEN) + "Find the winning move — then play it for real." + CTA `startapp=arena`. |
| 15 | Footer | Bento footer | §8.11 |
| — | Persistent | QR dock (desktop) · mobile CTA bar | §8.4 |

**Page budget check:** 1 display headline · 1 Pawn Tittle · 1 Night · 1 Ink · 1 Voltage · 1 Signal (footer) ✓

### 9.3 Other page recipes

- **How it works:** poster hero ("From tap to checkmate.") → a 4-step sequence (open the bot → pick a time control → match → result and rating). Numbered, because it is a real sequence. Then free vs wager comparison → disconnect rules → CTA.
- **Academy:** hero with a live puzzle board → track cards (Beginner / Intermediate labels from app copy) → "Recent analysis" mockup → CTA "Start the daily puzzle" (link: no `startapp`).
- **Premium:** hero "Play with every advantage the rules allow." → billing switch + plan cards → comparison table → Premium FAQ → legal line.
- **Fair play:** prose page (`shell-prose`) — rules, what happens on disconnect/timeout, how disputes work. Only describe mechanisms that exist in the backend; legal review is required.
- **How money moves** (`/trust`): diagram (deposit → platform balance → match stake → winnings → withdrawal → owner confirmation → chain), fee table (§8.8), withdrawal timing expectations, Tonviewer explainer, risk note. Diagram as an inline SVG using Steel lines, `animate-dash` on scroll.
- **Leaderboard:** season switch + table (§8.7) + "Your rank lives in the app" CTA.
- **Referral:** hero "Bring a rival." → how commission works ({referral rate} from config) → example earnings clearly marked "Example" → CTA "Get your link in Telegram".
- **Blog:** index = featured article card (media 16:9) + a 3-column grid of article cards; article per §8.10; related articles; newsletter block.
- **Legal:** `shell-prose`, table of contents sidebar on `lg+`, last-updated date at the top.
- **`/play`:** on mobile, redirect immediately via `location.replace(t.me link)`, with a visible button as fallback. On desktop: a big QR (240px) in a white card + CTA + "Open Telegram Desktop".

---

## 10. Content and voice

### 10.1 Voice

Short. Direct. Chess-literate. Calm about money. A little dry humour, once per page.

| Do | Don't |
|---|---|
| "Find a game in seconds." | "Experience lightning-fast next-gen matchmaking!" |
| "Withdrawals are confirmed in Telegram before they're sent." | "Instant, secure, trustless withdrawals." |
| "You can lose your stake." | "Risk-free earnings." |
| "Play rated games for free." | "Unleash the Alpha." |

### 10.2 Vocabulary

| Use | Avoid |
|---|---|
| game, match, opponent, rating, time control, stake, winnings, commission, balance, withdrawal | combatant, protocols, matrix, degen, jackpot, bet (in headlines), profit, passive income, APY |
| "wager match" | "gambling", "betting" (unless legally required) |
| "Play in Telegram" | "Launch dApp", "Connect to start" |
| Chess terms used correctly (fork, pin, endgame, `3+2`) | Pieces used as decoration without meaning |

### 10.3 Formatting

- **Sentence case** for headings, buttons and navigation. Headlines, titles, and buttons never end with a full stop. Keep sentence punctuation in body copy, not at the end of a title.
- **Money:** `12.40 USDT`, `0.5 TON`.
- **Percentages:** `3%` (no space).
- **Ratings:** `1,842` (locale-formatted).
- **Time controls:** `3+2`.
- **Dates:** localized via `Intl.DateTimeFormat`.
- **Numbers and currency** always use `Intl.NumberFormat` with the locale. Arabic keeps Western digits.

### 10.4 Money honesty rules

1. **No custody claims** that aren't true: never "non-custodial", "trustless", "your keys", "on-chain games".
2. **No outcome promises:** never "earn", "guaranteed", "passive income" or "profit" as a promise. "Win USDT from opponents" is acceptable next to a risk note.
3. **Every fee and percentage is rendered from config** with a last-updated date. The Mini App copy "3% win commission" is the current value but not a constant.
4. **A risk note** (§8.12) sits under every wager, fee or winnings mention.
5. **Examples are labelled "Example"** when they show amounts, players or balances.
6. **Region and age:** 18+ on wager features; free play is offered to everyone.
7. **Legal review** of `/trust`, `/fair-play`, legal pages and every wager-related headline is required before launch.

### 10.5 Localization

- **Source of truth:** `website/messages/{locale}.json` with ICU plurals. Reuse existing app strings where the meaning is identical.
- **Headline length:** keep the English hero ≤ 30 characters so de/ru fit in 4 lines at 375px.
- **Never** concatenate translated fragments. Pass variables (`{amount}`, `{commission}`).
- **RTL (ar):** `dir="rtl"` on `<html>`, logical CSS, mirrored splits (demo and text swap automatically), `flip-rtl` on arrows. The chessboard is **not** mirrored.
- **hreflang** for all 10 locales plus `x-default` → en.

---

## 11. Accessibility (WCAG 2.2 AA)

- [ ] **Contrast.** Only the approved pairs in §2.1/§2.2. Text ≥4.5:1, large text and UI boundaries ≥3:1. Signal, Hyacinth and Smoke are never text on light surfaces.
- [ ] **Keyboard.** Every interactive element is reachable in DOM order with a visible focus ring; no keyboard traps outside modals; Esc closes overlays.
- [ ] **Semantics.**
  - One `h1` per page and no skipped heading levels.
  - Landmarks: `header`, `nav`, `main`, `footer`.
  - Buttons are `<button>`, links are `<a>`.
- [ ] **Hit areas.** Targets ≥44 × 44px on touch and ≥24 × 24px everywhere (WCAG 2.5.8).
- [ ] **Links.** Inline links are underlined. External links say so. Link text makes sense out of context (no "click here").
- [ ] **Pawn Tittle.** The headline reads correctly to screen readers (sr-only duplicate, §3.5).
- [ ] **Chessboard.**
  - `role="img"` with `aria-label` describing the position, e.g. "Puzzle: White to move, mate in 2".
  - An adjacent move list plus a typed-move input for puzzles.
  - Coordinates are not the only way to identify squares.
- [ ] **Motion.** Reduced-motion variants for every motion (§7.4). No auto-playing content longer than 5s without a pause control: board demos pause on hover and focus and have a Pause button.
- [ ] **Media.** Descriptive alt text on mockups, `alt=""` on decoration, captions on any video.
- [ ] **Forms.** Visible labels, errors tied with `aria-describedby`, no placeholder-only labels.
- [ ] **Language.** `lang` on `<html>` and on inline foreign phrases.
- [ ] **Zoom.** Layout works at 200% zoom and 320px width without horizontal scrolling. Wide tables scroll inside their own container.
- [ ] **Live regions.** Toasts use `role="status"`; live match updates are throttled and not announced every tick.

---

## 12. Performance, SEO, analytics

### 12.1 Budgets (home page, mid-range Android over 4G)

| Metric | Budget |
|---|---|
| LCP | < 2.0s. The LCP element is the display headline text, **never an image**. |
| CLS | < 0.05 (font fallback metrics, fixed media dimensions) |
| INP | < 200ms |
| JS | ≤ 170 KB gz on first load; board and demos lazy-load when near the viewport |
| Fonts | Onest preload only; ≤ 3 families per locale |
| Images | AVIF/WebP via `next/image` with explicit `sizes`; hero cluster ≤ 120 KB total |

**Rendering rules:**

- Blur is limited to the QR dock and the sticky nav pill. No blur on scrolling lists.
- No infinite animations except the Live dot.
- Pages are statically generated (SSG/ISR) for every locale.

### 12.2 Metadata

**Per page:**

- `title` pattern: `{Page} · Web3Chess`. Home: `Web3Chess — Chess in Telegram`.
- Meta description ≤155 characters.
- Canonical URL, hreflang set, OG and Twitter tags using the §6.4 template.
- `theme-color` `#20294C`.

**Site-wide:**

- Manifest and icons derived from the king mark.
- `robots.txt`, and a `sitemap.xml` covering all locales.

### 12.3 Structured data (JSON-LD)

| Page | Schema types |
|---|---|
| Home | `Organization`, `WebSite`, `VideoGame` (genre Chess, `gamePlatform` "Telegram", `applicationCategory` "Game") |
| FAQ sections | `FAQPage` |
| Articles | `Article` + `BreadcrumbList` |
| Premium | `Product` with `Offer` values from config (only if prices are public) |

### 12.4 Analytics

Privacy-preserving (e.g. Plausible, or PostHog with cookieless mode), and **nothing fires before consent** where consent is required.

| Event | Properties |
|---|---|
| `cta_play_click` | `location` (hero, sticky_nav, mobile_bar, final, pricing, footer), `startapp` (none, arena, ref) |
| `qr_dock_expand` | — |
| `qr_dock_copy_link` | — |
| `language_change` | `from`, `to` |
| `faq_expand` | `id` |
| `pricing_toggle` | `period` |
| `demo_interact` | `demo` (puzzle, wager, matchmaking, theme_toggle) |
| `outbound_click` | `domain` |

Attribution is website-side by default. App-side attribution is possible through the `mk_` marketing deep link (§8.2), but it needs a content-card id reserved from the Marketing Content OS (`backend/app/services/marketing/`), so agree that with the marketing system before using it.

---

## 13. Tokens in code

**Tailwind v4:**

```css
/* website/src/app/globals.css */
@import "tailwindcss";
@import "../../../design-system/website/theme.css";
```

```tsx
<section className="section-y">
  <div className="shell-content grid gap-6 md:grid-cols-12">
    <div className="md:col-span-5">
      <h2 className="text-heading-lg text-fg">Find a game in seconds.</h2>
      <p className="mt-4 text-lead text-fg-muted max-w-[36ch]">…</p>
    </div>
    <div className="md:col-span-7 rounded-card bg-surface p-card shadow-card">…</div>
  </div>
</section>

<section data-surface="ink" className="section-y">…</section>
```

**Naming conventions:**

- **Primitives** are named after the thing (`ink`, `fog`, `signal`) and used only inside `theme.css` or illustrations.
- **Components** use semantic utilities (`bg-surface`, `text-fg-muted`, `border-line`).
- **Radii** are roles (`rounded-card`), not sizes.
- **Spacing** is the Tailwind scale plus `gutter` / `section` / `card` / `panel`.

**JavaScript values:** `import { motion, board, z, breakpoints } from 'design-system/website/tokens'` (for framer-motion, react-chessboard, canvas).

**Changing a token:**

1. Edit `tokens.json`.
2. Mirror the change in `theme.css` and `tokens.ts`.
3. Update the tables in this file.
4. Re-run the contrast check for affected pairs.

Style Dictionary can automate the mirroring later; for now the three files are kept in sync by hand.

---

## 14. Build plan

Use the [current implementation plan](UI_ACTION_PLAN.md) for sequencing, status and release criteria. Sections 14.1–14.5 below preserve the initial proposal. The [current QA matrix](QA.md) takes precedence over historical validation.

### 14.1 Stack

- **Framework:** Next.js 16 (App Router, SSG/ISR), TypeScript, Tailwind CSS 4.1.
- **i18n and motion:** next-intl (same locale set as the app), framer-motion (with `MotionConfig reducedMotion="user"`).
- **UI libraries:** Radix UI primitives, `lucide-react`; `chess.js` + `react-chessboard` for boards (versions aligned with `frontend/`).
- **Media and testing:** `next/og` for OG images; Playwright for visual and accessibility smoke tests (axe).

### 14.2 Repository layout (proposed)

```text
website/                         # new Next.js app — separate from frontend/ (Mini App)
├── messages/{locale}.json
├── public/{illustrations,mockups,brand}/
├── src/
│   ├── app/[locale]/(marketing)/…   # routes per §9.1
│   ├── app/fonts.ts                 # §3.2
│   ├── app/globals.css              # imports design-system/website/theme.css
│   ├── components/ui/               # Button, Chip, Badge, Card, Input, Switch, Segmented, Tabs, Accordion, Tooltip, Toast, Modal, Sheet
│   ├── components/chess/            # FogBoard, MoveList, Clock, MatchCard, WagerTierDemo, RatingDelta
│   ├── components/money/            # TransactionRow, AddressChip, FeeTable, RiskNote
│   ├── components/brand/            # Logo, PawnTittle, TopplingKing, DeviceFrame, QrDock, PlayInTelegram
│   ├── components/sections/         # Hero, Split, ChipField, Band, Bento, Statement, FAQ, Footer
│   └── lib/{config.ts,analytics.ts,telegram-link.ts}
└── e2e/
```

It is a separate app so the Mini App's invariants (safe areas, navbar, static-export CI guard) stay untouched. It deploys as its own Railway service.

### 14.3 Phases

| Phase | Deliverables | Exit criteria |
|---|---|---|
| **P0 Foundations** | App scaffold, `theme.css` import, fonts, next-intl with 10 locales + RTL, layout shell, Logo, SEO base | Specimen page renders in all locales; Lighthouse ≥95 on an empty page |
| **P1 Primitives** | Button (all variants), Chip/Badge, Card family, Input, Switch, Segmented, Tabs, Accordion, Tooltip, Toast, Modal/Sheet, Skip link | Each has all states; axe clean; keyboard verified |
| **P2 Brand and chess** | PlayInTelegram, QrDock + mobile CTA bar, Nav (top, sticky pill, mobile sheet, language switcher), PawnTittle, FogBoard (static/auto-play/puzzle), MoveList, Clock, MatchCard, RatingDelta | Board accessible alternative works; tittle reads correctly to screen readers |
| **P3 Sections** | Hero, Split, ChipField, Night panel + DeviceFrame, Ink band + TransactionRow, Bento, Statement, TopplingKing, FAQ, Footer, RiskNote, CookieBanner | Home assembled with example data; page budget check passes (§9.2) |
| **P4 Pages** | Home, How it works, Academy, Premium, Trust, Fair play, Leaderboard, Referral, Blog, Legal, `/play`, 404/500 | Content reviewed; live data wired with fallbacks |
| **P5 Launch polish** | Illustrations, real screenshots, OG images per locale, analytics + consent, performance pass, QA matrix | Definition of Done met on every page |

### 14.4 Owner decisions (needed before or during P0)

1. **Domain.** `web3chess.online` currently serves the Mini App (root redirects to `/en/home`), and `frontend/src/lib/api.ts` maps that host to the API.
   - **Option A:** move the Mini App to `app.web3chess.online`. This needs a BotFather Web App URL change and an `api.ts` host-mapping update.
   - **Option B:** put the website on a new host.
2. **Canonical bot:** `FinChess_bot` (backend default) vs `Web3ChessBot` (in one lesson share link). Needed for every CTA and QR.
3. **Campaign attribution:** whether the Mini App should ignore a `src_` `startapp` prefix, which would allow website→app attribution (§8.2).
4. **Fonts:** ship the free trio, or buy GT Walsheim Pro + GT America web licenses (confirm Cyrillic coverage).
5. **Illustrations:** commission an illustrator (recommended) or use AI-assisted art with retouching (§6.2).
6. **Legal:** entity name for the footer, region restrictions, and review of wager, fee and trust copy (§10.4).
7. **Public data:** which figures may be shown publicly (leaderboard winnings, player counts) and their API source.
8. **Beta label:** whether "In public beta" appears in the hero.

### 14.5 QA matrix

| Axis | Cover |
|---|---|
| Viewports | 360 · 390 · 768 · 1024 · 1280 · 1536 |
| Browsers | iOS Safari · **Telegram in-app browser (iOS + Android)** · Chrome · Firefox · Samsung Internet · Safari macOS |
| Locales | en · de (long) · ru (Cyrillic) · ar (RTL) · ja/zh (CJK) · hi (Devanagari) |
| Preferences | Reduced motion · 200% zoom · keyboard only · VoiceOver/TalkBack spot check |
| Network | Slow 4G throttle · API down (fallback snapshots) |

### 14.6 Definition of Done (per page)

- [ ] Uses only system tokens and utilities; no raw hex values, no Tailwind default colors.
- [ ] Page budget: ≤1 display headline, ≤1 each of Ink / Night / Voltage / Signal.
- [ ] Every component state implemented; data widgets have loading, empty, error and fallback states.
- [ ] All copy in message files for 10 locales; no concatenation; ar RTL verified.
- [ ] Money copy passes §10.4; risk notes present; fees from config.
- [ ] CTAs use the canonical bot link and only allowed `startapp` values.
- [ ] Accessibility checklist (§11) passes; axe reports zero serious issues.
- [ ] Performance budgets (§12.1) met on a throttled mobile run.
- [ ] Metadata, OG image, JSON-LD and hreflang present.
- [ ] Reduced-motion and 360px layouts reviewed.

---

## 15. Do / Don't

**Do**

- Set the hero at `text-display` (700, −0.03em) and let nothing else compete with it.
- Keep text Ink, secondary Dusk, structure Steel, and shadows navy-tinted.
- Put White cards on Fog with `shadow-card`, and no borders on Canvas.
- Use radius roles: 8 control · 12 card · 16 media · 24 panel · pill for interactive pills.
- Spend Signal on dots, active marks and one tile; spend Voltage once.
- Demonstrate features with real boards, notation and real app UI.
- Render fees from config and add a risk note under every money mention.
- Underline inline links in body copy.

**Don't**

- Use Signal `#459AF8`, Hyacinth or Smoke as text on light surfaces.
- Put White text on Signal or Voltage.
- Add gradients, glows, neon or glassmorphism beyond the two approved blurs.
- Use pure black, grey shadows, or Tailwind default colors.
- Stack more than three surface levels.
- Center paragraphs longer than two lines.
- Use emoji as icons, or chess pieces as wallpaper.
- Claim "non-custodial", "trustless", "guaranteed" or "passive income".
- Add a `startapp` value the Mini App would misread as a game id.
- Import these tokens into `frontend/`.

---

## 16. Agent prompt guide

**Quick reference:** text `#20294C` · canvas `#F0F1F5` · card `#FFFFFF` · hairline `#C7CBDB` · secondary text `#676B89` · link `#1A63BF` · structure/icons `#375390` · accent dot `#459AF8` · shock `#FFFF00` (once) · dark panel `#071A22` · fonts Onest / Golos Text / IBM Plex Mono.

**Example component prompts:**

1. **Hero:**
   > Centered poster hero on `bg-canvas`. `text-display text-fg` headline "Skill is the only edge." with PawnTittle on the i of Skill. `text-lead text-fg-muted` max 36ch, 16px below. 32px below that, a `PlayInTelegram` lg button and a `text-caption text-fg-muted` note "Free to play · No download". Illustration cluster above, `alt=""`. Height from content, never 100vh.
2. **Split feature:**
   > `section-y`, `shell-content`, 12-column grid. Text in 5 columns (`text-heading-lg` + `text-lead text-fg-muted`), demo in 7 columns inside `rounded-card bg-surface p-card shadow-card`. On mobile the text stacks first. Alternate sides on the next section.
3. **Night panel:**
   > `data-surface="night"` `rounded-panel p-panel`, grain on. `text-heading-xl text-fg` "This is the arena." plus a light/dark DeviceFrame pair with a "Toggle theme" Inset chip. Cards inside use `bg-surface` with `border border-line`, no shadows.
4. **Feature chip:**
   > `bg-chip border border-line-ghost rounded-pill px-4 py-2 text-chip text-fg-action`, optional 20px `lucide` icon `strokeWidth 1.5` `text-icon`, `gap-2`.
5. **Match card:**
   > `rounded-card bg-surface p-4 shadow-card`. Row 1: Live badge, Mono `3+2`, stake `5.00 USDT` `tabular-nums`. Rows 2–3: avatar 32, escaped name `text-body font-semibold truncate`, rating Mono `text-fg-muted`, clock pill at the end. Label "Example" when data is not live.

---

*Changelog: 1.0 (2026-09-11) — initial system from the Fold audit, adapted to Web3Chess.*

### Readability-first marketing headers (2026-12-17)

This replaces the older art-first mobile hero convention for Home and shared PageHero routes. The primary reading and DOM order is product label, title, lead, actions, qualifications, then artwork. On wide screens artwork sits beside the narrative; on narrow screens it follows it. Keep hero actions within the first content block, use static display typography, reserve mint/brand colors for meaningful actions and one quiet artwork wash, and never animate the headline or the primary CTA by default. Loading states follow the same structure. The Play launch route is deliberately text-first, with both launch choices visible at every breakpoint. The homepage shows actual application example screens before marketing demonstrations; optional referral and Telegram feature previews use a native labelled disclosure. Use the visible H2 instead of an ornamental numbered section header where no sequence exists. Existing stake, match-credit, withdrawal and risk qualifications remain required.


### Task-first financial examples (2026-12-17)

The Wagers calculator owns the stake input and complete outcome ledger. Invalid, incomplete, excessive-precision or out-of-range example inputs show an explicit error state instead of retaining previous results. Accept up to two decimal places (decimal comma or period). The existing 100,000 USDT example ceiling is not a platform limit. Model fees by truncating to integer cents before allocating the residual pot to the winner, matching the backend; explain that the 95% figure is approximate when rounding applies. Show draw refunds and loss beside the winner credit. Match launch links must not imply that an example preselects a stake. The settlement flow uses independently selectable stake and outcome, static sequential panels and one brief selection feedback transition, not perpetual beams or live-status claims. Move wallet details out of the calculator task and retain optional safeguards in a disclosure.
