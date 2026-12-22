# Web3Chess website • UI audit and implementation plan

16 December 2026 · Marketing website · [Design rules](DESIGN.md) · [Validation](QA.md)

**Objective.** A new visitor can identify free practice, understand when a stake is optional, and reach the intended Telegram or browser destination on the first attempt. A returning visitor can find a rule, article or tool without fighting a rail, overlay or loading transition.

**Decision.** Start with shared controls and page geometry. The 320px settlement selector and false desktop carousel semantics have observable causes shared by multiple pages. Rebuilding each page independently would multiply the same fixes. Preserve the existing light and dark themes, editorial art, approved modules, tracked links, wager calculations and release boundaries.

## Implementation update • 16 December

| Phase | Local changes | Next acceptance check |
| --- | --- | --- |
| 2 | Simplified Home, navigation targets, menu resize and mobile prompt visibility | Follow each play path at phone widths and return using Back |
| 3 | Flattened overview and legal summaries, repaired Academy links, added journal recovery and Canvas filtering, preview and export changes | Check all 13 templates with keyboard, zoom and long text |
| 4 | Removed global scrolling effects and pointer tracking, isolated error fallback, added internal link checks | Test slow loading, blocked clipboard, failed assets and rendering in real browsers |
| 5 | Pending | Run standalone tests, Lighthouse and visual review before deployment. Compare first-play completion after release |

Home generated HTML went from nine shimmer markers to one, eight section numbers to six and three shine borders to one. Counts include responsive variants. Estimated gzip size of referenced JS fell from 282 to 271 KiB on Home and 259 to 247 KiB on each legal page. Referenced CSS fell from 38 to 37 KiB. These are build comparisons. Field performance remains unmeasured.

## Evidence and priorities

Live observations are from [production](https://web3chess.online/) before these local edits. Route checks sampled Home, Play, How It Works, Academy, Rules, Wagers, Fair Play, Blog, Canvas, Terms and Privacy at 320px. Homepage inspection also covered 375 and 1280px. Article and Creatives findings come from source and build output. These are spot checks, with no user study, field performance data or measured conversion lift.

| Priority | Evidence and consequence | Impact / confidence | Effort / risk | Disposition |
|---|---|---|---|---|
| P0 | At 320px the four settlement choices extended beyond the right edge on Wagers and How It Works. Both pages reported a 321px document. The control used a 28px minimum height. | High / high | Small / low | Local fix, confirm no clipping at 200% |
| P0 | At 1280px Home announced a carousel even with equal 1135px client and scroll widths. Wagers had two non-scrolling carousel regions. DetailGrid duplicated SnapRail. A global 768px rule also hid AppScreens controls before its 1024px grid. | High / high | Medium / medium | Shared rail implemented, interaction tests pending |
| P1 | On a 375×812 screen the headline started around y=450, Play around y=595. The reward caption came first, while the separate-withdrawal note was hidden on phones. | High / high for placement, unknown effect on conversion | Small / low | Support follows actions on phones, note visible |
| P1 | Five loading files covered 13 page templates. The generic fallback led with a circle and cards, omitted header space and had no main target. Journal loading skipped its illustrated hero. | High / high | Medium / low | All templates now have a route fallback. Compare slow and fast navigations |
| P1 | The initial source had 2,979 lines in globals.css plus 2,097 in two imported stylesheets. Static detail cards lifted like links. Multiple guides gave different padding values. | Medium / high | Medium / medium | Shared spacing and hover rules adjusted. Continue by component family |
| P1 | Even legal pages reference most of the JS weight seen on Home. Client modules and overlays warrant profiling. | High / medium | Medium / medium | Measure imports and actual execution before splitting |
| P2 | A new visual library would duplicate tokens, controls and motion. | Medium / high | Large / high | Keep the existing adapters. Adopt individual interaction ideas only |

### Build baseline

Approximate KiB per production HTML file. Deduplicate local Next static JS and CSS URLs in script and link attributes, gzip each referenced file separately and sum. Includes preload references. Excludes images, HTML, RSC payloads and external scripts. Actual transfer, execution cost and field metrics require separate measurement.

| Route | JS | CSS |
|---|---:|---:|
| Home | 282 | 38 |
| Play | 285 | 38 |
| How It Works | 277 | 38 |
| Wagers | 274 | 38 |
| Rules | 295 | 38 |
| Academy | 297 | 38 |
| Fair Play | 270 | 38 |
| Blog | 269 | 38 |
| Terms / Privacy, each | 259 | 38 |
| Canvas | 278 | 38 |
| Creatives | 272 | 38 |

## Delivery sequence

The first stage of each phase establishes evidence or a shared pattern. The second applies and verifies it. Effort estimates in engineer-days assume one engineer and an available preview. Keep each phase independently reversible.

### Phase 1 • Shared foundations | implemented locally, verification open

1. **Layout and controls.** Reuse Card, consolidate DetailGrid onto SnapRail, size controls from the 44px token, and reflow the settlement selector by available width. Move home reward support below phone actions. Remove false hover lift on static detail and arena panels. Cancel stale pointer frames.
2. **Loading.** Share the header, main target, guide and home hero structure. Keep Academy board, wager calculator, featured story and article rail slots. Use prose and studio variants. Delay decorative entrance 150ms with no JS timer. End shimmer after three sweeps. Add build checks for control heights and keyframes.
3. **Exit.** Run the [QA matrix](QA.md) on a hosted preview. Compare new Play position to y≈595 at 375px. Require a fully visible first CTA at 375×667 under default text sizing. Require no root overflow or clipped labels at 320px. Block release on inaccessible tabs, wrong destinations, changed money examples or failed required checks.

### Phase 2 • Navigation and first visit | 2–3 days

1. **Map entry points.** Trace Nav, sticky bar, FAQ anchors, MobileCta, QR dock and Footer through keyboard, narrow phone and desktop. Check Escape, restored focus, current page and browser Back. Record accidental double prompts and any focus covered by fixed UI.
2. **Rebuild the decision area.** Keep one primary Play action per visible decision area. Separate the free practice explanation, optional stake qualification and supporting proof. Use a secondary guide link. Keep the existing first-three, activity, reward, referral, ecosystem, Academy, journal and FAQ sections in order. Ensure each section has a distinct heading and one next action where appropriate.
3. **Exit.** Five first-time testers attempt free practice and locate stake rules. Target four independent successes per task. Record Telegram outbound clicks separately from confirmed app launches. Compare mobile hero clicks per eligible visit with a matched baseline by device and source.

### Phase 3 • Containers and page families | 4–6 days

1. **Inventory.** Capture each route in both themes. Mark each container as a page shell, section, related list, independent card, interactive workspace, inset or overlay. Remove outlines and shadows that convey no grouping. Use one owning surface with dividers for related facts. Keep scrollable controls localized.
2. **Migrate one family per change.** Use the route matrix below. Start with Play → How It Works → Wagers. Then learning, trust, journal and tools. Compare long titles, longest amounts, empty results, unbroken URLs, optional artwork, Arabic article direction and text zoom.
3. **Exit.** Every box has an owner and content-driven height. Paired actions align on desktop, mobile panels retain natural flow, and mobile reading order works by keyboard. Wager values, destinations, page metadata and copy remain equivalent.

| Template | Structure to implement or verify | Acceptance example |
|---|---|---|
| Home | Hero → proof → product demonstrations → guides and FAQ. Reduce nested frames in rewards, feed and referral examples. Keep sample labels next to previews | Pause motion, inspect a screen, close it and return to the same trigger |
| Play | Dedicated Telegram and browser choices, QR handoff and eligibility notes | A user identifies both destinations before leaving the site |
| How It Works | Journey steps, match sheet, settlement, ecosystem, FAQ | Switching a clock or stake leaves focus in place and updates only its preview |
| Wagers | Example input, gross pot, deductions and resulting balance in one reading sequence | All four cases including Draw work at 320px. No amount splits from its unit |
| Rules | Movement board with its controls, outcome explanations and special-rule cards | Compare both special rules without dragging. Board remains square |
| Academy | Practice choices, challenge, move form, feedback and roadmap | Enter a move by keyboard, retry and proceed without losing context |
| Fair Play | Explain limits and show a worked example | Readers can distinguish the demonstration from a live check |
| Blog | Featured article, search and topic row, results count, cards | A zero-result search has a clear reset. Back restores topic and position |
| Article | Breadcrumb, metadata, optional artwork, takeaways, prose, diagrams, sources, related reading | Long translated titles wrap. Jump links clear the sticky header. Test both cover variants |
| Terms / Privacy | Prose shell, revision date, compact summary, divided sections | Zoom to 200%, follow a long link and return without horizontal page scrolling |
| Canvas | Template filters, aspect-ratio previews and actions | Keyboard selection and reset work. Previews preserve their intended proportions |
| Creatives | Dedicated editor with preview, grouped properties and export status | Draft recovery, export failure and retry preserve text. Check portrait and wide output against the canvas style guide |

### Phase 4 • JS, CSS and state resilience | 3–5 days

1. **Measure.** Compare a cold visit and an internal transition on Home, Academy and Terms. Record transferred JS, parse/execute time, unused CSS, long tasks, LCP element and layout shift sources. Start with imports shared by Nav, Footer and layout. Separate route-specific editors and board code from common dependencies.
2. **Reduce.** Keep static card content server-rendered. Defer optional viewers until intent, preserve stable geometry and retain a server fallback. Group CSS by component ownership without changing layer order. Remove duplicate selectors after both themes pass visual diffs. Suspend timers and graphics offscreen and in hidden tabs. Recheck reduced motion when preferences change.
3. **Complete states.** Test initial, ready, empty, refreshing, recoverable error and unavailable states. Keep successful content during refresh. Preserve user input and actionable retry. Do not show invented balances or progress. Test a missing image, blocked WebGL and a slow route.
4. **Exit.** No route grows without a recorded reason. Target a 15% reduction in shared referenced JS if profiling supports it. Track p75 LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 separately by device when sufficient field data exists. Lab results alone cannot certify these targets.

### Phase 5 • Release and monitoring | 1–2 days plus observation

1. **Before release.** Run locked website CI and both Lighthouse profiles, inspect keyboard and screen-reader output, verify focus visibility and contrast, compare screenshots across the QA matrix, and check SEO, tracking destinations and money examples. Resolve P0 findings before merging.
2. **After approved deployment.** Smoke-test the public domain, match its build to the approved commit, compare 24-hour errors and 7-day funnel data against comparable traffic. Roll back the affected change on broken launch, incorrect amounts, inaccessible controls or a repeatable layout regression. Recheck the same route and viewport after rollback.

## Affect UI selection

Reviewed the live [Affect UI design system](https://www.affectui.com/design-system) (all 9 token/guideline sections) and [331-item animated component catalog](https://www.affectui.com/components) in the built-in browser on 22 December 2026. All primitives remain zero-dependency and local; no external registry code or Pro assets were imported.

| Reference | Local adaptation | Status |
|---|---|---|
| Motion & Surface Tokens | `--ease-settle`, `--ease-pop-spring`, `0.5px` dark hairlines (`--hairline-control`, `--hairline-overlay`), inset focus rings, `@media (pointer: coarse)` hover gating | Implemented |
| Segmented Control | Shared `useGlideIndicator` pill, constant weight, fine-pointer drag scrub, roving arrow keys, `scale(0.97)` dip across Home, Wagers, How It Works, Fair Play, Rules & Academy | Implemented |
| Blur Crossfade | Shared `BlurCrossfade` height-morph + subtle blur sharpen on HomeShowcaseHub, AppScreens modal, EscrowFlowDiagram, PlayerJourneyStepper, FairPlayVerifier, PieceMovementExplorer, OutcomeRulesExplorer & OpeningStepper | Implemented |
| Number Ticker | Zero-dependency right-anchored `RollingNumber` odometer (`requestAnimationFrame`, quartic ease-out) in `WagerDemo` and `EscrowFlowDiagram` | Implemented |
| Dialog & Popover | Top-layer `<dialog>` `@starting-style` entrance (desktop rise + mobile bottom-sheet slide) and focus restoration in `Modal` and `#mobile-menu` | Implemented |
| Button Morph & Check Draw | `CopyLinkButton` width morph + SVG checkmark stroke draw; `.input-error-shake` in `WagerDemo`, `FairPlayVerifier`, and `ChessChallenge` | Implemented |
| Skeleton / Shimmer Loader | Viewport-pinned wave `.loading-sheen` (`-65vw → 100vw`) with 150ms flash-prevention delay and finite 3 passes | Implemented |
| Progress Tracker | Connected `.journey-progress-track` rail in `PlayerJourneyStepper` | Implemented |
| Decorative grids and animated cards | Skip noisy idle loops on settlement, legal text, and instructional diagrams | Excluded |

### 17 December follow-up • homepage and selection motion

The live Affect UI catalog was requested again, but the browser permission prompt denied access. No new catalog-wide review or visual comparison is claimed. This iteration uses the previously documented card, disclosure, state and progress patterns above, not copied source or external assets.

| Adaptation | Implemented scope | Acceptance check |
| --- | --- | --- |
| Structured disclosure | Match lifecycle, example status, readable phone metrics and controlled description panels | All four stages open and close by keyboard; target visibility matches each expanded state |
| Segmented selection | Shared two-choice selector for matchmaking / Telegram wallet | Pressed state and focus remain correct; switch between examples without a live-status implication |
| Finite readout transition | Match lifecycle, clock/wallet, referral and Telegram selector | Only changed content animates for 160ms; no animation with reduced motion |
| User-controlled motion | Referral beam and Telegram beam, orbit, tilt and marquees | Pause/resume; leave viewport and return; hide tab; set reduced motion, with static readable ticker labels |
| Product accuracy | Flat 3+0 clock, separate balance credit and withdrawal, risk qualifiers, tracked match destination | Compare against configured rules and bot route; no financial action performed |

Remaining work: open the full catalog with permission; compare the revised homepage at 320/375/768/1024/1440px and both themes using a hosted preview; run both Lighthouse profiles and live native interaction checks.

### 17 December follow-up • guide workspaces

- Player journey uses two-column phone and four-column wider layouts, shared buttons, one selection readout, and wrapped supporting facts.
- Fair Play replaces illustrative server logs with a local chess-rules example and four readable topic choices; the selected readout uses the same finite motion pattern.
- Match-rule clock controls use 44px targets. Product copy distinguishes auto-matching eligibility, chosen opponents, practice, balance credit, and separate withdrawal.
- Validation: content fixture, compiled CSS, prerendered HTML, lint, typecheck, SEO and stake tests passed. Visual and request testing still blocked by local permissions.

## 17 December • Readability reset (proposed next direction)

**Owner feedback:** the current version is difficult to read and understand, visually noisy, and structurally inconsistent. Treat this as a change of direction: stop adding showcase effects and component variants. Passing compilation is a safety gate, not evidence of visual clarity. This proposal supersedes the earlier sequence of adding new demos. It is a plan, not a shipped design.

### Evidence and desired experience

A count of the latest local prerendered `<main>` markup (not computed visibility or a screenshot) found:

| Route | H2 elements | Buttons | Shared cards | Badges | Section-index blocks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 11 | 43 | 13 | 12 | 6 |
| How It Works | 7 | 45 | 15 | 15 | 3 |
| Wagers | 6 | 29 | 13 | 12 | 3 |
| Academy | 7 | 26 | 7 | 6 | 4 |
| Journal | 3 | 13 | 11 | 12 | 2 |
| Canvas | 5 | 62 | 14 | 1 | 0 |

Counts include responsive variants and legitimate interactive controls, so do not mechanically delete elements. The three website stylesheets total 4,914 source lines; overlapping overrides need an ownership audit rather than another cleanup layer. Home leads with a sculpture, animated headline, qualifier line, CTA pair, large payout figure, transaction trace, referral graph and Telegram console before visitors see the app itself. This puts several competing demonstrations and repeated stake claims ahead of product comprehension. The previously documented live phone audit provides historical evidence only; current visual inspection is still blocked.

### Design direction: quiet editorial chess product

- One page purpose, one primary action per visible decision area. Use Onest for ordinary text, not all-caps monospaced labels. Reserve Barlow Condensed for the single display statement, not every heading or metric. Use the existing Fog Board light/dark palette; mint is meaningful state/one focal action, not a decorative badge color. Body 16–18px; essential qualifiers at least 14px; use a 45–70 character reading measure for prose. Normal heading case and controlled wrapping. Preserve full copy and approved modules, but regroup secondary detail into dedicated guide sections or intentional disclosures. Moving approved modules off Home requires owner agreement; do not delete them.
- Standard layout: existing `shell-wide` and `shell-prose`, one aligned content grid, one spacing scale, 16–24px phone gutters (with safe area), 24–32px tablet, 32–48px desktop as allowed by the existing shell. In-card padding 20/24/28px, page sections separated by rhythm rather than boxes. One owning surface; no card inside card without a functional reason. No fixed heights for flowing content. Match siblings by baseline, not by forced whitespace. Keep labels and values together and allow wrap.
- Default: static content, one thin divider for related facts, shared controls, no shimmering borders, ping dots, decorative counters, mirrored ticker tracks or pointer tilt in reading flows. Motion is opt-in where it teaches or confirms an action: the existing finite selection transition and explicit pause/reduced-motion controls. Do not remove functional loading, error, success or live status.
- Preserve product accuracy and required risk information. Free Coach is free; human wager matches require equal stakes. Settlement credits the app balance, withdrawal is separate; do not imply guaranteed returns or reveal fake live activity. Keep canonical/tracked links, SEO, real app captures and existing content reachable.

### Proposed page architecture

| Page family | First screen / decisive task | Subsequent sections |
| --- | --- | --- |
| Home | Clear product statement, free practice / wager distinction, Play in Telegram, browser alternative, one useful product preview | Real app preview, two play modes, grouped reward/referral/ecosystem/Telegram demonstration, Academy and Journal, FAQ |
| Play | Telegram and browser handoff with distinct action labels | QR, what to expect, eligibility, help |
| How It Works | Three-step overview: open, choose mode, play | Match rules, wallet/settlement, detailed journey and ecosystem, FAQ |
| Wagers | Plain-language stakes and outcome, visible risk note, single calculator | Receipt/fee breakdown, withdrawals, fair play, FAQs |
| Academy / Rules | Choose learning task or rule; visible board and instruction | Lesson grid, examples and reference list, no competing starting points |
| Fair Play | Clear distinction between legal move checks and detecting external assistance | Four topics, one local chess example, reporting, FAQ |
| Journal / Article | Featured story or title, search/filter with visible results | Consistent article cards; readable prose, TOC and related content |
| Canvas / Creatives | Template or editing action; clear preview and aspect ratio | Grouped controls, contextual export, explicit recovery states; no external changes to Mini App |
| Terms / Privacy | Effective date, contents, readable text | Quiet prose sections, no marketing interruptions |

### Delivery order (impact/confidence/effort/risk)

1. P0 – Shared layout and type foundation (high/high/medium/low). Audit actual screenshots in both themes, inventory style owners and conflicting breakpoints. Freeze new component imports. Remove redundant metadata and conflicting wrappers in one prototype, set semantic scale, standardize focus and 44px targets. Do not introduce parallel theme.
2. P0 – Home + Play vertical slice (high/high/medium/medium). Design content order before styling. Group the current bento modules beneath product understanding; retain their functionality and authorized copy. Use one main action, one secondary action, one real preview. Compare the first viewport at 320/375/390/768/1024/1440px and obtain owner acceptance of the simpler design before applying it everywhere.
3. P1 – Guides and Wagers (high/high/medium/medium). Unify heading/description/action, one workspace per task, receipts and rule lists with consistent aligned values. Remove duplicate callouts and fake live status; no arithmetic or backend changes. Test all calculator choices and long values.
4. P1 – Learning, Journal, Canvas (high/medium/medium/medium). Apply family-specific patterns, not a uniform dashboard grid. Group filters, controls, feedback and export. Preserve board, article SEO, templates and export behavior. Test accessibility and state transitions.
5. P0 – Release quality gate (high/high/medium/low). Build/lint/typecheck/SEO, existing locked tests, full desktop/mobile visual QA across all route templates and themes, keyboard, 200% zoom, reduced motion and slow navigation. Check performance against current comparable build and baseline analytics. Release only an approved slice at a time.

### Acceptance gates

- Five-second comprehension: at least 4 of 5 new testers correctly identify what the product is, how to practice free and where to find wager information. This is a target, not a completed test.
- At 375×667 the first primary CTA and essential mode distinction fit without scrolling at default text; one dominant visual focal point. At 320px and 200% zoom no horizontal document overflow, clipped/colliding content or inaccessible controls. No fixed element covers focused content; 44px pointer targets; clear keyboard focus.
- Compare first viewport screenshot with a before snapshot at every breakpoint. No duplicate CTA inside the same decision region, repeated heading, orphan badge or gratuitous section index. Audit the home landing as narrative groups, not DOM count alone. Target eliminating at least half of nonessential badge and decorative-animation instances from the comparable initial Home view; preserve meaningful user controls and disclosures.
- All visible balance examples retain exact arithmetic, unit and risk disclaimer; no broken routes, tracking, exports or keyboard interactions. Motion only when it adds value, no idle decorative loop without pause.
- Aim for mobile p75 LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 when measured with sufficient field traffic; lab tests are proxies. No new dependency unless a measured need supports it. Record screenshots and actual test results in QA.md; blocked visual/standalone checks are not passes.

**Approval requested:** accept the quiet editorial direction and the Home/Play vertical slice before broad rollout. Existing modules can be regrouped without data loss; decisions to relocate owner-approved Home content or change hero artwork require review. No implementation or deployment was performed for this proposed reset.

### Implementation update — 2026-12-17

The owner requested continuation and rebuilding. Implemented the Home/Play slice and the common guide-header foundation in the local source: content and primary CTA precede artwork; the Home app preview precedes the bento; static typography and payout number replace perpetual decorative effects; referral and Telegram previews remain accessible within one native disclosure. Both Play destinations render together without client-side platform selection, and the launch-route skeleton matches the new direction. Shared headers now use the reading order on Academy, Rules, Wagers, Fair Play, Journal, How It Works and Canvas. Removed redundant numbered section labels while retaining genuinely useful puzzle/featured-story labels.

The next gate is a rendered visual comparison (320–1440px, both themes, keyboard and zoom). Local loopback bind returns EPERM in this execution environment; browser navigation to localhost was denied and Affect UI has a saved deny. Request access from the owner rather than bypassing those settings. Do not mark reference-site, Lighthouse, interaction or screenshot checks as passing until actually run. No new asset or dependency was introduced; the existing sculpture is preserved with a restrained Fog Board mint wash. No deployment performed.

### Follow-up — task-first guides and stake examples (2026-12-17)

- Move the getting-started journey and actual product screen previews ahead of match/wallet rules on How It Works.
- Give the Wagers calculator its own section and responsive internal grid, then present balance stages and optional detailed safeguards. Explicitly distinguish the illustrative result from a live transaction or an amount passed to the app.
- Replace the perpetual settlement beams with a static, readable three-stage model; independently select the stake and decided/draw outcome. DetailGrid now stacks on phones, without decorative numbering or hidden sideways reading.
- Fix custom entry validation and integer-cent fee truncation; preserve the 18+ and stake-loss warning, draw refunds and separate withdrawal. Backend was not changed. Keep the existing site launch tracking label and destination.
- The second authorised browser access attempt still returned a saved permission denial for localhost and Affect UI; no screenshot or reference review was possible. The next phase still requires user-granted browser authority before visual verification.
