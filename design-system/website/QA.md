# Marketing website validation

[Live phone audit and route inventory](LIVE_ROUTE_AUDIT.md)

## 23 December 2026 • Deep visual, contrast, touch-target & skeleton audit pass

**Verified locally (CI, build, and Lighthouse gates).**
- `npm run tokens -- --check`: PASS (`color.emerald-deep` deepened `#15803d → #0f6a30`, `emerald-deep-hover` `#166534 → #0b5225`, synced to `tokens.generated.css` and `theme.css` `--color-win`).
- `npm run typecheck` + `npm run lint` (`eslint src`): PASS (0 errors, 0 warnings).
- `npm run content:check` + `node scripts/stakes.spec-node.mjs` (3/3) + `node --test scripts/requests.spec-node.mjs` (1/1): PASS.
- `npm run build` (`next build --webpack`): PASS (107/107 static pages).
- `npm run ui:check`, `--self-test`, and `--compiled`: PASS (103 generated utility classes plus new static guards forbidding `bg-inverse` paired with `text-mint`/`text-white`, sub-12px CSS `font-size`, `background-attachment: fixed` on `.loading-sheen::after`, and enforcing `.detail-slider-dot` `min-width: var(--control-sm)`).
- `npm run seo:check`: PASS (50 public pages, 49 sitemap URLs, 2,513 internal links, 150 unique keywords).
- **Lighthouse CI (`audit:lighthouse:desktop` & `audit:lighthouse` mobile):** PASS (all assertions green; Mobile **A11y 100 / BP 100 / SEO 100 / CLS 0** across `/`, `/how-it-works`, `/wagers`, `/academy` — Perf 90 / 92 / 91 / 80).

**Verified in headless Chromium (13-route × 6-profile + 10-breakpoint-seam Playwright forensic sweep against `next start`):**
- **0 / 13 routes with any findings** across all 6 profiles (`dark1440`, `light1440`, `dark375`, `light375`, `tablet768`, `laptop1024` scrolled), **0 / 130 breakpoint-seam overflows** (`320–1600px`), and **0 console errors**.
- **Sticky header bleed-through eliminated:** switched `.site-sticky-wrap` in `Nav.tsx` from `opacity`+`transform` to `transform`+`visibility` only and consolidated solid `var(--surface-canvas)` without `backdrop-filter` in `globals.css`.
- **Dark-mode `1.01:1` invisible text & legacy pastel mint toolbar fixed:** migrated `/canvas` & `/CREATIVES` (`CanvasStyleGuide`, `CanvasStudio`, `CreativeStudio`) off `bg-inverse` + `text-mint`/`text-white` and `bg-mint text-black` onto `bg-mint-tint text-fg-win border-mint-border`, `bg-surface text-fg`, and `.site-button-primary`.
- **Light Mode WCAG AA contrast fixed across 6 core routes:** deepening `emerald-deep` (`#0f6a30`) and binding `--color-win` in `theme.css` resolved all 25+ `4.04–4.13:1` inset-surface contrast failures.
- **100% 44×44px touch targets & zero mobile clipping:** fixed `/academy` `375px` `ShareButtons` clipping, raised `Footer` links (`min-w-11`), `ChessEcosystemOrbit` (`iconSize={44}`), `.detail-slider-dot` (`min-width: var(--control-sm)`), `BlogCard` `.journal-link` (`min-h-11`), article breadcrumbs + mobile TOC `<summary>`, and `CanvasStudio` `Bot Command` button.
- **12px floor, tabular numerals & GPU skeletons:** lifted all `0.6875rem`/`0.625rem` CSS rules to `0.75rem`, added `tabular-nums` to all KPIs/stakes/steppers (`ViralBentoShowcase`, `EscrowFlowDiagram`, `SettlementBreakdown`, `wagers/page.tsx`, `globals.css`, `bento-modals.css`), replaced `background-attachment: fixed` in `.loading-sheen::after` with GPU `transform`, and added `heroArt="board"|"chronicle"` skeletons for `/rules` and `/blog`.

## 22 December 2026 • Design System 3.0 ("Grandmaster Editorial") overhaul

**Verified locally (CI & build gates).**
- `npm run tokens -- --check`: PASS (`tokens.generated.css` matches W3C DTCG `tokens.json`).
- `npm run typecheck` + `npm run lint` (`eslint src`): PASS (0 errors, 0 warnings across the full `website/src` tree).
- `npm run content:check` + `node scripts/stakes.spec-node.mjs`: PASS (39 articles, fair-play fixture, 3/3 stake & integer-cent suites).
- `npm run build` (`next build --webpack`): PASS (107/107 static pages).
- `npm run ui:check`, `--self-test`, and `--compiled`: PASS (112 generated utility classes, import order, safe gutters, `content-visibility: auto` blank-void guard, reduced-motion keyframes).
- `npm run seo:check`: PASS (50 public pages, 49 sitemap URLs, 2,513 internal links & fragment targets, 150 unique keywords).
- `node --test scripts/requests.spec-node.mjs`: PASS (standalone mutation probe rejection & public route serving).

**Verified in Lighthouse CI (Mobile & Desktop against `npm run start` production server, Chromium):**
- **Accessibility 100 / Best Practices 100 / SEO 100 / CLS `0.000` / `0` contrast failures** across all 4 CI URLs on BOTH Mobile and Desktop:
  - **Desktop:** `/` Perf **96** (LCP 1030ms) · `/how-it-works` Perf **100** (LCP 715ms) · `/wagers` Perf **100** (LCP 789ms) · `/academy` Perf **99** (LCP 986ms).
  - **Mobile:** `/` Perf **92** (LCP 3178ms) · `/how-it-works` Perf **97** (LCP 2315ms) · `/wagers` Perf **89** (LCP 3598ms) · `/academy` Perf **74–82** (LCP 3791ms).
  - Resolved two dark-mode WCAG contrast failures surfaced during the initial Lighthouse run: `.site-currency-badge` dark-theme ink (upgraded from 2.96:1/2.47:1 to >10:1 AAA via `color-mix`) and `.match-rule-num` step numerals (upgraded from 3.51:1 to >7:1 AAA).

**Verified in headless Chromium (Playwright against standalone build on `127.0.0.1:3109`).**
- **P0 Blank-Void Fix Confirmed:** Full-page Dark Mode Home capture (`1440px`) renders all 10 sections continuously down to the architectural Footer with zero blank blocks.
- **100% Mobile Zero-Overflow Confirmed (20/20):** Zero horizontal overflow (`documentElement.scrollWidth <= innerWidth` AND `body.scrollWidth <= innerWidth`) across ALL 16 core route/width pairs (`/`, `/play`, `/wagers`, `/how-it-works`, `/academy`, `/rules`, `/fair-play`, `/blog` at both `320px` and `375px`) plus `/terms`, `/privacy`, `/canvas`, and `/blog/fen-vs-pgn-chess-position-or-game-record` at `375px`. Root-caused and fixed `/how-it-works` `documentElement.scrollWidth` leak by adding `relative` containment to `NumberTicker`, `RollingNumber`, and `.arena-bento` (preventing `position: absolute` `sr-only` spans from escaping horizontal flex rails onto `html`) and `grid-template-columns: minmax(0, 1fr)` on `.page-flow` and `.detail-slider-region`.
- **Unified Visual System & Final Polish Confirmed:** Dark (`#060608`) & Light (`#F4F3EF`) Home, `/play`, `/wagers`, `/how-it-works`, `/rules`, `/fair-play`, `/blog`, `/blog/[slug]`, `/terms`, and `/canvas` inspected visually — unified Grandmaster Emerald CTAs, complete retirement of electric lime (`#C8FF3D` / `#d7ff54` / `rgba(200, 255, 61, ...)` across buttons, gradients, `.escrow-hub`, and board highlights), crisp `0.5px` optical hairline `.site-badge` surfaces, gliding `WagersQuickSimulator` (`RollingNumber` + `BlurCrossfade`) and `TimeControlsCard` controls, sentence-case `Onest 600` subpage/legal/canvas titles, bespoke `/rules` coordinate board & `/blog` notation card, live pinned-bishop `FogBoard` inside `FairPlayVerifier`, clean architectural Footer, and 0 JS console errors across all tested routes.

## 22 December 2026 • Affect UI motion & micro-interaction pass

**Verified locally (CI & build gates).** Production webpack build generated all 107 static outputs; `content:check` verified 39 articles and the fair-play fixture (`Nf3` legal / `Bd3` pinned rejection); `ui:check`, `ui:check --self-test`, and `ui:check --compiled` passed across 108 utility classes, dependencies, import order, safe gutters, and reduced-motion-gated animation keyframes; `typecheck` and ESLint passed on all changed primitives and components (0 errors, 0 warnings); `seo:check` passed across 50 public pages, 49 sitemap URLs, 2,491 internal link occurrences, and 150 keyword candidates; `stakes.spec-node.mjs` passed all 3 suites (integer-cent conservation and backend parity).

**Verified in headless Chromium (Playwright against standalone production build on `127.0.0.1:3107`).**
- Inspected live `affectui.com/design-system` (9 sections) and `affectui.com/components` (331 items) in the built-in browser prior to implementation.
- Tested interactive flows across Light and Dark themes (`data-theme="dark"`):
  - **Home (`/`):** `AppScreens` modal opens smoothly with dark `0.5px` optical hairline, advances `01 / 04 → 02 / 04` via `BlurCrossfade`, closes on `Escape`, and restores focus to the trigger button; `MatchLifecycleTrace` expands stages with rotating carets and matching `hidden`/`aria-expanded`; `HomeShowcaseHub` gliding `SegmentedControl` and gliding tempo/rail strips activate `data-has-indicator="true"` / `data-glide-active="true"`; `Faq` disclosure opens cleanly with spring `+` rotation; `#mobile-menu` opens and closes cleanly on `375px`.
  - **Wagers (`/wagers`):** `SegmentedControl` glides cleanly over borderless inactive tray items; `RollingNumber` rolls to `47.50 USDT` on `$25` and `190.00 USDT` instantly under `prefers-reduced-motion: reduce`; invalid input `0.1` sets `aria-invalid="true"` and clears stale results; `EscrowFlowDiagram` toggles cleanly to Draw (`Player A refund`, `0.00 USDT` fees).
  - **How It Works (`/how-it-works`), Fair Play (`/fair-play`), Rules (`/rules`), Academy (`/academy`), Play (`/play`):** `PlayerJourneyStepper` gliding step highlight + connected progress track verified; `FairPlayVerifier` gliding vertical topic pill + `Bd3` illegal move + `Nf3` SVG checkmark stroke draw (`.check-draw-path`) verified; `OutcomeRulesExplorer` migrated to shared gliding `SegmentedControl`; `ChallengePicker` gliding indicator verified; mobile `/play` `CopyLinkButton` morph/fallback verified.
- **Responsive & console checks:** Zero JS console errors and zero page errors across all tested routes; zero horizontal overflow at `1280px`, `375px`, and `320px` on `/`, `/wagers`, `/fair-play`, `/rules`, `/academy`, `/play`, and `/blog` (on `/how-it-works`, `document.body.scrollWidth === 375` while a pre-existing `ArenaBento` horizontal snap rail still reports extended `documentElement.scrollWidth` at mobile widths — tracked separately).

## 17 December 2026 • Journey and fair play

**Verified locally.** Production build passed with 107 static outputs, 109 checked CSS utilities, compiled self-test, lint, TypeScript, both stake tests and SEO for 50 HTML pages and 2,491 internal link occurrences. The shared fair-play position fixture is exercised in `check-content.mjs`: Nf3 passes, Bd3 is rejected and leaves the starting FEN unchanged. Generated HTML asserts one pressed choice in each of the three guide selectors, example-only labels and initial legal result. CSS guard verifies 44px minimum width and height for the clock buttons. No additional dependencies were added.

**Browser checks pending.** The saved browser permission for Affect UI still denies access. The standalone request test again fails before server launch with `listen EPERM` on loopback. Compare the stepper and guide at phone, tablet and desktop widths in both themes; switch through every step/topic and both move choices with touch and keyboard; test the fixed phone action and reduced motion. No production deploy performed.

## 17 December 2026 • Interactive homepage refinement

**Verified locally.** Final production webpack build generated all 107 static outputs; the content guard verified 39 articles, the source/compiled CSS guards and compiled self-test passed with 108 checked utility classes, lint and TypeScript passed, and both existing stake tests passed. SEO checked 50 HTML pages, 49 sitemap URLs and 2,491 internal link occurrences including fragments. Added a generated-HTML regression check for four distinct disclosure targets, matching hidden state and `aria-expanded`, neutral example status, two-choice selector, correct 3+0 default, tracked matchmaking link and two labelled animation pause controls. Confirmed the compiled reduced-motion marquee utilities for wrapping, unmasking, stopping animation and hiding duplicates.

**Not verified in a browser.** Fresh Affect UI catalog access was denied at the browser permission prompt. The standalone request test failed before launching the server with `listen EPERM` on 127.0.0.1; Lighthouse and visual verification of this revision remain open. The local build used the existing Node 24.12.0 / npm 11.6.2 installation, not the locked Node 20 / npm 10.8.2 CI environment. No dependency lock changes, Mini App changes, backend changes, or deployments were made by this iteration.

On a permitted preview, inspect both themes at 320/375/768/1024/1440px. Verify all disclosure buttons (including closing the same stage), the wallet selector, independent referral/Telegram pause and resume, motion after hiding the tab or scrolling offscreen, reduced-motion ticker wrapping, and focus visibility. Confirm the fixed phone action does not obscure the interactive cards.

## 16 December 2026 • Home and page families

Production build, lint, type checking, compiled UI self-test, SEO and both stake tests passed. The generated HTML check covered 50 routes, 49 sitemap entries and 2,491 internal link occurrences including fragment targets.

Temporary simulations covered platform selection, clipboard denial and recovery, journal reset, Arena filtering, 12 thumbnails and 48 template and format combinations. Mock canvas checks exercised guide exclusion and failure handling. They cannot verify pixels or font rendering.

Before release, inspect 320, 375, 768, 1024 and wide desktop layouts. Navigate from /academy#openings to #challenge, open /canvas#templates, select Arena and compare the last edit with a downloaded PNG. Confirm guides are absent. Deny clipboard access on Play and an article. Check focus return, zoom, reduced motion and fixed controls. The local preview restriction below still applies.

## 16 December 2026 • Responsive structure and loading

[Audit and release plan](UI_ACTION_PLAN.md) · [Design contract](DESIGN.md)

**Verified locally.** Production webpack build generated 107 static outputs. The content guard checked 39 articles, SEO checked 50 public pages and 49 sitemap URLs, and source and compiled CSS checks passed. Lint, TypeScript, the compiled UI self-test and two stake tests passed. The UI guard checks the loading keyframes and the shared target height declarations. It cannot establish final computed dimensions.

**Open verification.** The local preview and standalone request test could not bind a loopback listener (EPERM). The browser blocked local file previews. No post-change browser, Lighthouse, screen-reader or field results are claimed. Live observations in the plan cover the pre-change site. Historical results below apply to their own revisions only.

### Preview release checklist

- [ ] Run locked website CI, including standalone requests and both Lighthouse profiles. Record commit, browser, viewport, theme, motion preference and screenshots with results.
- [ ] Cover 320, 375, 390, 640, 768, 1024, 1280 and 1600 CSS pixels. Check 639/640, 767/768 and 1023/1024 with the same tab resized. Inspect 200% zoom, landscape, dark, light and reduced motion. Require no page-level horizontal scrolling. Inspect offscreen content after scrolling into view.
- [ ] At 375×667 compare Home with the live baseline. Confirm Play is fully visible, reward qualifiers remain legible and the secondary link goes to the guide. Open and close the menu by keyboard. Confirm Skip to content reaches main during loading and after navigation.
- [ ] At 320px inspect both settlement headers on Wagers and How It Works. Verify four 44px-high controls in a two-by-two arrangement and three match presets in one row. Trigger each with Enter or Space. Check pressed state, unchanged arithmetic and visible focus.
- [ ] Check rails on Home, Play, How It Works, Rules, Wagers and a related article. Swipe then use arrows and Home/End, including rapid presses and the last snap. At 768–1023px inspect AppScreens controls. At desktop widths verify no unnecessary tab stop or carousel announcement. Check focus return after closing the screenshot dialog.
- [ ] Compare cold transitions and warm navigation on every template. Verify the reserved header, heading, actions and next block before and after the response. Check a slow board, missing cover, empty search, offline retry and unsupported WebGL. Verify pause, resume and reduced motion. Record layout shift contributors and any moving focus target.
- [ ] Exercise both themes with keyboard and a screen reader. Check heading order, current location, region names, contrast and visible error text. Verify the QR dock, fixed action and sticky navigation never obscure a target.
- [ ] Compare all public routes against the [page matrix](UI_ACTION_PLAN.md). Record the actual launch destination, tracking placement and visible qualifications. Keep production changes separate from audit evidence.

## Historical validation • 7 October 2026

## Text-only website branding — 2026-10-11

- Applied the owner's latest direction: black CHESS with Play-to-Earn below, without an accompanying chess-piece icon. Header, sticky navigation, phone menu, play handoff, footer, and sharing previews use the same outlined Barlow Condensed 700 / Onest 400 lettering. The inverse footer uses white text.
- Regenerated the portable SVG lockups, favicon, touch icon, and avatar exports. Metadata icons use the C initial from the same lettering. Updated the website design guide and matching brand tokens.
- Checked 320px phone, 1024px sticky navigation, and 1440px desktop layouts: no horizontal overflow, no icon inside the lockup, and consistent 86.5 × 45px dimensions. Checked the phone menu branding. Visually inspected the phone header, inverse footer, desktop header, and generated 1200 × 630px sharing preview. Browser error logs were empty.
- Brand export generation, ESLint, content validation, production TypeScript checks, whitespace checks, and the production build pass. All 39 page/image routes generated. Changes are local; no production push or Mini App edit was performed.
- Proof: `website/docs/ui-audit/wordmark-desktop-2026-10-11.jpg` and `wordmark-mobile-2026-10-11.jpg`.

## Verified build

- Website type checking, ESLint, and production build pass. All 37 static page/image routes generate successfully, including the Apple touch icon.
- This website work does not modify Mini App or backend code; no static frontend export is required for these changes.
- Local preview only. No production deployment or push was performed.

## Responsive heroes

The production preview was checked in the browser at 320, 360, 390, 640, 768, 1024, 1280, and 1536px: **48 route/width combinations** across Home, How It Works, Academy, Wagers, Fair Play, and Journal.

Every combination has one H1, the correct page-specific artwork inside its hero, a loaded responsive image, and no horizontal overflow. Desktop and phone compositions were also inspected visually. Below 768px the artwork follows the headline; the supporting explanation and actions follow it. From 768px the hero uses two columns.

All five generated artwork files preserve alpha and use 1000px WebP sources. Source sizes are approximately 70–127KiB; Next Image serves smaller variants as appropriate. The browser selected a 640px image for the 403px desktop artwork in the 1024px viewport. Hero dimensions are reserved before loading. Social images are generated locally at build time with bundled fonts.

## Interaction and accessibility

- Mobile menu: opening focus, first/last Tab cycling, Shift+Tab, Escape, scroll restoration, and focus restoration verified.
- The 10+0 preview displays “Ten minutes. Room to think ahead.”
- Selecting a 25 USDT example displays a 47.50 USDT winner credit; this includes the original stake and performs no transaction.
- The Academy challenge accepts Ra8 and displays the checkmate outcome. Earlier checks verified the three solutions, incorrect-move recovery, tap input, hints/reveal/reset, and selected-puzzle share URLs.
- Journal category filtering, search, empty results, and reset verified.
- Pointer motion changes the artwork transform within its bounds, then returns to rest on pointer leave. Reduced-motion media rules, touch gating, visibility/offscreen cleanup, and listener cleanup reviewed in code. Motion is finite or event-driven, without an idle render loop.
- Browser console captured no errors during the final responsive checks.

## Content and search presentation

- Canonical URLs point to the production domain; all six main routes have matching social artwork.
- The 95/3/2 decided-match split is sourced from the backend settlement implementation.
- Main page copy distinguishes legal-move validation from detection of outside assistance, platform credit from wallet withdrawal, and personal-wallet swaps from platform deposits.
- Article dates use real content dates. Unknown static route modification dates are omitted from the sitemap.
- The Fair Play article preview and the Wagers social preview were visually inspected for clipping and hierarchy.

These are browser viewport checks, not measurements from physical phones or a Lighthouse performance score.

## Follow-up mobile audit and brand update

- Reproduced the reported Academy clipping at 320px: the challenge's form forced a 337px grid column into 232px of available space. Explicit shrinking grid tracks, `min-width:0`, and stacked narrow form controls fix the cause. The yellow panel now uses 16px phone padding; the loaded board fits at 248px in the 320px viewport.
- Checked all six main routes at 320, 375, 768, 1024, and 1440px (30 route/width combinations), with no document overflow. Separately checked the loaded challenge at 320, 375, 640, 768, 1024, and 1440px so lazy loading could not conceal the original fault.
- Verified all three puzzle solutions, incorrect-move recovery, hint expansion, solution reveal, and reset on the mobile layout. The fixed Play action becomes hidden/inert while the notation field has focus. Repeated taps on the section link return to the challenge.
- Journal cover icons and captions occupy separate rows: at 320px the cover is 144px tall and there is a 23px gap between the icon and caption. Shortened two long article titles and excerpts, including the stale FinChess name, while retaining existing article URLs.
- The header, footer, favicon, and generated social cards share the compact W3CHESS / PLAY-TO-EARN brand and geometric yellow knight. Full Web3Chess remains the metadata/legal name. The home social card and 320px/1024px headers were visually inspected.
- Reduced the Academy practice block and footer copy to fit phones without oversized paragraphs. Disabled the development status badge that overlapped the preview's mobile Play action.
- ESLint, type checking, whitespace checks, and the production build pass. The build used webpack because local Turbopack worker port binding was restricted in this environment; all 36 static page/image routes generated.
- Updated the existing local preview at port 3100. No push or production deployment performed.

## Dayos reference correction

- Re-audited the requested Refero style and the live Dayos source. The previous supporting audit described Fold, and the shipped convention incorrectly allowed a full yellow challenge surface. Added `DAYOS_AUDIT.md`, corrected the guide, and removed that surface scope from the theme.
- The challenge now uses the shared white Card and a gray desktop board workspace. Phones put the introduction before the board and retain its available width: 248px at a 320px viewport, 303px at 375px. The loaded board and controls fit at 320, 375, 768, 1024, and 1440px. All control buttons measured at least 44px tall.
- Ordinary headings now use Onest at 30–40px/500, with 1.1 leading; the hero and one dark statement retain the condensed poster voice. Supporting labels are neutral. Removed decorative hero grids, orbits, extra metadata, caption cards, and journal-cover circles. Existing contextual 3D art, image sizing, finite entrance, and reduced-motion handling remain.
- Checked all six main routes at 320, 375, 768, 1024, and 1440px: 30 route/width combinations, one H1 each, the corresponding hero artwork, and no document overflow. These checks used the development preview; the rebuilt production preview was then inspected on desktop and phone.
- Verified all three checkmate solutions in the new phone layout, plus hint expansion, solution reveal, and reset. Solved feedback and expanded content also fit without overflow.
- Inspected the compact phone footer: direct Play action, two-column links, desktop-only QR, and readable short legal copy. Saved desktop/mobile challenge and home-hero screenshots. The production browser reported no console errors.
- ESLint, type checking, content validation, whitespace checks, and the webpack production build pass; all 36 static page/image routes generated. Refreshed the local preview at port 3100. No push or production deployment performed.

## Telegram crown identity

- Replaced the rejected yellow knight with a vector crown based on the owner's Telegram logo: a rounded three-point outline and separate baseline in lilac on a deep violet tile. The website lockup uses lowercase `w3chess` in Onest 600 and a quieter `Play-to-earn` line. Full Web3Chess remains the metadata/legal name.
- The header, sticky navigation, mobile menu, footer, favicon, and generated social previews share the mark and wording. The 180px Apple touch icon is a real PNG; social previews use a bundled true semibold font. The home social image was inspected after the production build.
- Checked the production header at 320, 375, 640, 1024, and 1440px with no horizontal overflow. The mark measures 40px on phones and 44px from 640px; the complete lockup measures approximately 154px and 165px respectively. The mobile menu fits at 320px and the sticky navigation fits at 1024px.
- Visually inspected the inverse lockup in the phone footer. The final production browser reported no console errors, and temporary viewport overrides were reset.
- Added reusable transparent SVG lockups with outlined lettering, an SVG mark, a 512px avatar PNG, and font licensing/source notes under `website/public/brand/`.
- ESLint, type checking, whitespace checks, content validation, and the webpack production build pass; all 37 static page/image routes generated. Refreshed the production preview at port 3100. No Telegram avatar upload, Mini App change, push, or production deployment performed.

## Crown lockup refinement

- The website now uses an open violet crown with wider proportions, smooth corners, a separate base, and optical vertical centering. The rounded avatar tile is reserved for the favicon, touch icon, and avatar export. Light, dark, and monochrome SVG lockups share the same construction.
- Replaced the lowercase text with outlined `W3Chess` lettering in Onest 650, with font kerning and −0.035em tracking. Browser and social lettering share the vector paths; the brand does not depend on a font swap. Retained accessible text, the 12px live tagline, and full Web3Chess legal/metadata naming. Removed the obsolete build-time semibold font.
- The production header fits at 320, 375, 640, 1024, and 1440px, with no document overflow. The lockup measures approximately 184 × 44px on phones and 200 × 48px from 640px. The 320px menu keeps 44px between the logo and Close button. The 1024px sticky navigation measures 948px and fits inside the viewport.
- Visually inspected the mobile header/menu, dark footer, desktop header/sticky navigation, and generated home social image. Saved desktop and mobile proof. The browser reported no console errors; temporary viewport overrides were reset.
- Crown contrast is 5.82:1 on the canvas and 7.33:1 on white; the avatar crown/tile pair is 9.99:1. `npm run brand:build` regenerates reusable exports and metadata icons from shared sources.
- ESLint, type checking, content validation, whitespace checks, and the webpack production build pass; all 37 static page/image routes generated. Local preview only; no Telegram upload or production deployment.

## Publishing validation

- The default Turbopack production build used by Railway passes, with all 37 static page/image routes generated. ESLint, type checking, content validation, and whitespace checks also pass.
- The brand export script uses the installed TypeScript compiler to read shared constant modules, keeping it compatible with the project's Node 20 deployment runtime.

## Uppercase CHESS wordmark

- Applied the owner's shorter uppercase `CHESS` direction using the established Barlow Condensed 700 display font, with `Play-to-Earn` underneath in Onest 400. Browser, footer, menu, sharing previews, and reusable SVG lockups use the same lettering and crown sources. Export filenames remain compatible with existing links.
- The visible wordmark is 26px high on phones and 28px from 640px. The complete lockup measures approximately 133 × 44px on phones and 143 × 48px from 640px. Checked 320, 375, 640, 1024, and 1440px with no document overflow.
- Visually inspected the desktop header, mobile header/menu, inverse footer, and generated home sharing preview. The production preview reported no browser console errors. Included the existing Barlow Condensed OFL license with the reusable brand exports.
- Brand exports, ESLint, type checking, content validation, whitespace checks, and the default Turbopack production build pass; all 37 static page/image routes generated.

## Geometric rook logo

- Replaced the marketing website's crown with a flat geometric rook. The header and footer use the open violet/lilac mark; the favicon, touch icon, and avatar use the contained mark on the deep-violet tile. The Mini App and Telegram avatar are unchanged.
- Regenerated the light, inverse, and monochrome SVG lockups from one path in `src/lib/brand.ts`, along with the browser icon, touch icon, and 512px avatar. Removed the obsolete crown export.
- Inspected the mark at 16px, 32px, and 512px; the home page header and footer at 390px and 1440px; and the 1200 × 630px generated social image. The single filled silhouette remains identifiable without a gradient, outline detail, or glow.
- `brand:build`, type checking, ESLint, content validation, whitespace checks, and the webpack production build pass; all 37 static page/image routes generated.

## Home actions and product facts

- Replaced the competing outlined puzzle button with the shared 48px ghost action beside the 56px Play action. Condensed the supporting copy into a free-practice/no-download line and a separate readable 18+ risk line.
- The product facts now share one white Card with aligned figures, short Onest labels, an inline USDT unit, and a clear combined-pot split. Checked 320, 375, 640, 768, 1024, and 1440px: no page or figure overflow, consistent row heights, and a 44px Stakes & fees link.
- The phone Play action and desktop sticky navigation now follow the actual hero action boundary instead of fixed scroll thresholds. Verified both remain hidden while the hero actions are visible and appear after they pass; the phone action also hides during input focus and near the footer. Scroll/resize updates run once per animation frame.
- Verified the free-puzzle anchor opens the loaded challenge and the fee link opens Wagers. Checked the shared timing on the Wagers hero. Visually inspected the production preview on desktop and at 320px; its browser console reported no errors.
- ESLint, type checking, content validation, whitespace checks, and the default Turbopack production build pass; all 37 static page/image routes generated. No additional client widget, animated counter, image, or font was added.

## Full-site journey and product integrity audit — 2026-10-08

- Audited the production website at 390px and 1440px across Home, How It Works, Wagers, Academy, Fair Play, Journal, Play, Privacy, Terms, and an article. Crawled every internal link found on the main pages: all 16 destinations returned successfully. The pages had one H1, no horizontal overflow or broken images, and no browser errors.
- Moved the free chess challenge directly below the home hero so visitors can act before reading the longer product story. Solving each of the three positions updates session progress; sharing a solved position uses its exact challenge URL. No fabricated player count, countdown, or social proof is displayed.
- On phones, Play now offers direct Telegram and browser paths without asking visitors to scan a QR code on the same device. The desktop QR remains available. The browser path identifies its Telegram sign-in requirement.
- The wager example now shows winner net gain and loser stake loss in addition to the returned balance, using the same settlement assumptions as the existing example. Terms and Privacy copy was checked against implementation; unsupported claims about automated engine detection, TON wagers, and cool-off controls were removed.
- Production-preview browser checks at 390px verified challenge placement, all three solves and 3/3 completion, position-specific sharing, mobile/desktop QR visibility, both Play routes, 5/10 USDT wager math, policy wording, and no console errors or overflow. Type checking, ESLint, content validation, whitespace checks, and the webpack production build pass; all 37 static page/image routes generated. Local Turbopack build could not bind a worker port in this environment.
- See `SITE_AUDIT_2026-10-08.md` for the page-by-page assessment and prioritized follow-up work. Legal counsel should review policy completeness before relying on the revised copy as formal legal advice.

## Search discovery and acquisition audit — 2026-10-08

- Connected Search Console reports 11 impressions and one click over the last 28 settled days through 2026-10-05. The homepage inspection result is “URL is unknown to Google.” The public sitemap returns 200 and contains 17 URLs, but no sitemap is registered in the property. GSC Wizard's read-only OAuth scope rejected submission; enabling full scope is an external prerequisite. No GA4 connection or CrUX API key is available through that account.
- Reviewed five public landing pages with the connected on-page audit: all were 200, indexable, self-canonical, and had one H1, with no critical/high findings. The one empty-alt image is decorative and remains appropriately empty.
- Built a 150-phrase candidate inventory in 15 intent clusters. It makes no unsupported search-volume claim. Product-facing changes strengthen the Telegram play guide and Academy answers, add contextual internal reading links, correct Academy handoff labels, and add BreadcrumbList data to relevant hierarchy pages. The Stafford/Englund article title is shorter while retaining its slug.
- A production-build SEO check now validates 17 public pages and all 17 sitemap URLs, plus 150 unique keyword candidates. Turbopack build, type checking, content validation, and lint pass in the isolated checkout.


## Responsive construction and generated crown — 2026-10-08

- Audited all 17 public content pages (nine main/policy/handoff pages and eight articles), plus the missing-page state. The final production preview checked every content page at 320px and 1440px: one H1, no horizontal overflow, no broken loaded images, and no browser console errors. The nine main pages also passed geometry checks at 640px, 768px, and 1024px; key heroes and challenge states were visually inspected at 375px.
- Compressed the shared phone hero into headline/short lead, bounded artwork, and actions/support. Removed the redundant home row, used ghost practice actions consistently, corrected real 18px phone leads, and reduced the oversized artwork. The Wagers hero measures about 670px at 375px, keeping both actions and its readable risk line in the first 900px view.
- Shared cards now use 20/24/32px responsive padding and 24/32px radii. Dark statements use compact phone padding and headings. Corrected double home section spacing, a hidden sole section label, cramped tablet journal grids, featured-story empty space, wrapping author rows, oversized article titles/subheads, and policy heading hierarchy. Financial amounts remain on one line.
- Replaced guessed loading bars with a lightweight static board and matching inert controls. Measured identical initial/loading workspace heights at 320px, 375px, and 768px, with zero height change when controls load. A temporary local failure probe verified the error boundary retains the board and its Reload challenge action recovers; the probe was removed before the production build.
- Verified hint, incorrect move, reveal, reset, all three solutions, 3/3 progress, next position, exact-puzzle sharing, and copied-link feedback clearing on puzzle changes. Verified 1/25 USDT example math, journal search/empty/reset/category states, time-control selection, and one-open FAQ behavior. No external share message or financial action was performed.
- Mobile menu Tab/Shift-Tab cycling, Escape, focus restoration, and menu route navigation pass. Sticky effects rebind after route changes. The phone Play action is inert while editing and when the actual footer enters view; the desktop sticky navigation fits at 1024px. Phone anchors reserve the correct top and bottom space.
- Following the owner's new direction, generated a restrained 3D violet crown with the built-in imagegen tool. Kept CHESS in Barlow Condensed 700 and Play-to-Earn in Onest 400. The 128px WebP is approximately 7.4KB and reserves its display dimensions. Inspected the 44px phone header, 48px desktop header/sticky lockup, inverse footer, 64px favicon, and built 1200×630 home sharing image. Metadata icons and portable exports use the same source; color SVGs embed PNG artwork and the mono export remains vector. The exact prompt and optimized master are saved under website/public/brand/.
- Brand export generation, content validation, ESLint, type checking, whitespace checks, and the default Railway/Turbopack production build pass. All 37 page/image routes generated. No font, animation loop, WebGL widget, or runtime dependency was added. Responsive geometry was measured without asserting a throttled LCP/CLS performance budget.

## Space, hierarchy, and grouped content — 2026-10-08

- Reviewed the current preview against the owner's screenshots. The screenshots show the earlier rook and hero construction; the current crown identity and contextual hero artwork remain in use. This pass addresses remaining density and structural issues rather than treating a clean overflow check as a complete visual audit.
- Wagers now pairs the worked example with its allocation explanation from 1024px. Phones read introduction → calculator → allocation. Replaced the three large percentage cards with one explicit 95/3/2 breakdown; the percentage column reserves its width and figures are capped at 48px. Winner credit has a smaller inline USDT unit; net gain, stake loss, balance custody, withdrawal confirmation, and risk information remain explicit.
- Introduced the server-rendered InfoGrid for related explanations: one divided white surface on phones and a two-by-two grid from 768px. Applied it to balance steps, the player journey and questions, Academy tracks, and fair-play essentials. Shared section rhythm, lead sizes, compact statements, and full-width phone hero actions now align across the main pages.
- The challenge introduction spans both tablet/desktop columns; the board and controls begin on the same row. Progress is a light strip and controls use 16px gaps. At 768px the initial workspace is 591.5625px tall. Loading and loaded heights match exactly at 320px (1248.9766px), 375px (1092.7813px), and 768px (591.5625px).
- Removed the journal's repeated empty category-icon covers while preserving the featured illustration, categories, summaries, author rows, reading links, article bodies, and URLs. The compact time-control example retains all four controls; paired practice/match actions share a baseline. The phone footer has a full-width Play action, concise route labels, and two community columns. Ways to play now links to the Telegram/browser handoff.
- Checked all 17 content pages at 320px, 375px, and 1440px: one H1, no document overflow, no offscreen text/control geometry on phones, and no broken loaded images. Checked the nine main/policy/handoff pages at 640px, 768px, and 1024px. Inspected full-page Home, Wagers, Academy, How It Works, Journal, and Fair Play views. The missing-page layout also fits at 320px.
- Verified challenge hint, legal non-mating feedback, typed solve, reveal without extra solved credit, reset, and stable loading. Verified 1/25 USDT calculations, empty search and reset, 10+0 time selection, mobile menu Escape/focus restoration, editable-field CTA hiding, full-width hero actions, and actual footer-entry CTA hiding. No share message or money transaction was performed. Browser errors were absent during content-page checks; the intentional missing route returns its expected 404.
- Content validation, ESLint, type checking, SEO checks, whitespace checks, and the default Turbopack production build pass; all 37 page/image routes generated. No runtime dependency, font, image, animation loop, or Mini App/backend change was introduced in this pass.

## Academy composition and unobstructed previews — 2026-10-08

- Audited the owner's Academy screenshot against the current website. Tablet actions were squeezed into the copy column, and the 768px challenge split reduced the actual board to roughly 277px. PageHero now gives tablet actions a full-width row; the challenge stacks below 1024px, preserving a 400px tablet board. Desktop retains aligned board/control columns.
- Reused one ChallengePicker in both the preview and interactive state: a labelled native 16px select below 640px, three numbered choices above. This fixes full-name overflow on narrow phones without shrinking text. Added an explicit feedback inset and preserved distinct solved/revealed outcomes.
- MobileCta hides while the challenge, stake calculator, or time-control preview intersects the viewport. Verified it stays hidden with a non-editable button focused, returns after the workspace leaves, and hides when the actual footer enters.
- Academy actions now describe training and a free puzzle. The Italian Game board is accompanied by the purpose of e4, Nf3, and Bc4. Course tracks have a clearly explained Telegram handoff; paired guide actions align at the bottom. Existing crown, typography, contextual sculptures, legal qualifications, and article URLs remain in place.
- Checked all 17 pages at 320, 375, 768, and 1440px, plus the nine main/policy/handoff pages at 640 and 1024px: one H1, no document overflow or offscreen text/control geometry, no broken loaded images, and no browser errors. Inspected Academy tablet/desktop composition and the narrow-phone challenge.
- Initial/loading and interactive challenge heights match exactly at 320px (1201.7734px), 375px (1120.7734px), 768px (1141.1563px), 1024px (626.6094px), and 1440px (635.6953px). Verified hint, legal non-mating feedback, reveal without solved credit, reset, all three solutions and 3/3 progress, copied-link feedback and clearing on position change. Verified 25 USDT and 10+0 previews. No external share or financial transaction was performed.
- Type checking, ESLint, content validation, default Turbopack production build (37 routes), SEO checks, and whitespace checks pass. No runtime dependency, font, new bitmap, animation loop, Mini App, or backend change was introduced.

## Content-first header and launch reset — 2026-12-17

- Homepage H1 and primary action precede the sculpture in DOM order. Real Mini App example views precede the marketing overview; referral and Telegram previews are initially collapsed, not deleted. Removed looping headline/payout decoration and a duplicate payout badge. Retained existing explicit risk and balance qualifications.
- Both Play destinations are server-rendered without a mobile selector; launch FAQ now has an actual H2. Seven shared guide hero routes use the content-first layout. Removed ornamental numbered section indices where a section heading already exists.
- Production HTML inspection: Home six numbered section-index blocks to zero, badges 12 to 10. Total main-region controls remain 43 buttons in the markup because disclosures preserve existing features. Guide section-index counts after the pass: How It Works 0, Wagers 0, Rules 0, Fair Play 0, Academy 1, Journal 1, Play 0. These are structural counts, not screenshots or measured perceptual quality.
- Production build generated 107 outputs; compiled UI audit validated 109 utility classes; SEO audit checked 50 public pages, 49 sitemap URLs, 2,491 internal links and fragment targets. New HTML tests guard CTA/artwork order, both launch choices, native disclosure and shared-header order.
- Visual browser audit, interaction testing, reduced-motion verification at runtime and Lighthouse remain blocked by denied localhost/reference browser access and a loopback socket EPERM. No visual pass claimed, no deployment or Mini App/backend changes in this pass.

## Task-first guides and settlement calculator — 2026-12-17

- How It Works presents the getting-started journey before match rules. Shared guide hero CTA animations are disabled. Rules and wallet details stack vertically on mobile without decorative watermarks or carousel controls. Wallet safeguards remain available in a labelled native disclosure.
- Wagers: one calculator, no stale result for invalid input, decimal point/comma with two-digit precision, explicit example-only limit and accurate launch copy. Fee truncation is modelled in cents. A draw returns both stakes; the outcome ledger includes loss and draw. The new static settlement visual independently selects amount and win/draw.
- The calculator's unit tests passed for malformed, incomplete, below-minimum, over-limit, fractional-cent and valid values; cent conservation and a fractional-stake fixture are verified. Direct local comparison against the actual pure Python backend settlement function matched 10,004 stake values (1.00–101.00 USDT plus three larger samples) exactly.
- Browser access was attempted after the owner's go-ahead and denied by the saved origin policy for both localhost and Affect UI. Visual, runtime accessibility and interaction checks are not marked as passing.
