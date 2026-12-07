# MedSupply Intel — Monday 7 Dec status (local prep only)

**Deadline:** Thu 10 Dec 2026, 16:30 PKT (11:30 UTC). Submit by early afternoon.
**Status:** Monday's work is done LOCALLY. Nothing has been pushed to GitHub,
deployed to Vercel, or posted to LinkedIn — those still need Sharjeel's go
and the repo-name confirmation (`medsupply-intel` proposed, or a new name).

## Done and verified today (Mon 7 Dec, ~14:30 PKT)

- `src/lib/forecast.ts` — deterministic forecast module (pure TypeScript,
  no Gemini, no network): days-of-cover = stock ÷ daily usage with seasonal
  surge, shortage date, risk levels (out / critical ≤4d / warning ≤10d /
  watch ≤21d / ok), expiry flags (urgent ≤14d, near ≤45d), reorder point
  (usage × lead time + 7-day buffer) and reorder qty, surplus units.
- `src/lib/forecast.test.ts` — **10/10 tests pass** (`node --test`):
  4-day Gojra paracetamol case, zero-stock, zero-usage, risk/expiry
  thresholds, reorder math, Faisalabad surplus, seed-scenario check,
  negative-input rejection.
- `src/data/seed.ts` — 8 facilities, 12 medicines, 16 stock rows, all
  labelled demo data. Includes the brief's scenario: Gojra PHC paracetamol
  runs out in 4 days in a surge while Faisalabad DHQ (~35 km away) holds
  surplus expiring in 45 days.
- `src/App.tsx` — first-glance dashboard (obsidian + lime, red critical):
  hero stats computed from the forecast, next-stockout banner, shortage
  alerts sorted worst-first, expiry watch, purchase list.
- **Production build passes** (`npm run build`: tsc + vite, 377 kB JS).
  Hero copy confirmed in the built bundle.

## Verified numbers (as of demo date Mon 7 Dec 2026)

- 3 critical / out of stock: amoxicillin @ Toba Tek Singh (0 days, out now),
  ORS @ Samundri (2.6 days), paracetamol @ Gojra (4 days)
- 2 batches near expiry: insulin @ Lahore (13 days, urgent),
  paracetamol @ Faisalabad (45 days, near)
- 5 items to order; 8 facilities; 12 medicines

## Visual check — done Mon 7 Dec ~15:20 PKT

- Ran the production build in a browser (Firefox/Playwright, desktop 1440px + mobile 390px) and read both screenshots with my own eyes.
- Verdict: renders cleanly on both. Hero, red critical card (3 critical), stats (2 near expiry, 8 facilities, 12 medicines), shortage alerts worst-first, expiry watch and 5-item purchase list all match the forecast numbers. Demo-data label and Thu 10 Dec 16:30 PKT deadline banner both visible. No overlap or broken layout on mobile.
- One fix made from the check: the "X days left · out Y Dec" label wrapped onto two lines (w-36 span). Widened to w-52 + whitespace-nowrap in `src/App.tsx`, rebuilt (`npm run build` passes, 377 kB JS) and re-screenshotted — now one line on desktop and mobile, bars still visible.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/visual-check-7-dec-desktop.png` and `visual-check-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still need Sharjeel's go + repo-name confirmation.

## FULL REBUILD — landing-page layout, Mon 7 Dec ~17:00 PKT (LOCAL only)

Per Sharjeel's "brand new layout and structure, landing page style, everything
not only react" — the whole app was rebuilt as a landing page. The old
dashboard-only layout is gone; the forecast engine, seed data and verified
numbers are untouched.

**New structure (in order):**
1. Sticky nav — logo mark + MEDSUPPLY INTEL, anchor links (The problem /
   How it works / Live board), submit-by chip (full text on desktop,
   "10 DEC · 16:30 PKT" on mobile)
2. Hero — giant Archivo headline ("Which medicine runs out first — and
   where the spare stock is."), subline, two CTAs (See the live board /
   How it works), deterministic-forecast note, and a LIVE focal panel with
   the top 3 critical stockouts (pulsing dot, OUT NOW / 2.6 DAYS / 4 DAYS
   pills, cover bars, "5 items to order" lime strip). Stat band below:
   3 critical (solid saturated red), 2 near expiry, 8 facilities,
   12 medicines — all computed, nothing hardcoded
3. The problem — "A stockout is discovered when the shelf is already
   empty." The brief's scenario as real forecast rows: SHORTAGE card
   (Gojra PHC, paracetamol 180 units, surge ×1.5, out in 4 days) →
   "≈ 35 km apart" connector → SURPLUS card (Faisalabad DHQ, 2,400 units,
   720 surplus, expiring in 45 days), plus the "without a match" line and
   3 pain-point cards (Found too late / Surplus wasted / No whole-district view)
4. How it works — 3 numbered steps: 01 Forecast, 02 Match, 03 Recommend,
   each with a formula chip (days of cover = stock ÷ daily usage, etc.)
5. Live board — the shortage alerts (worst-first) restyled with a left
   risk stripe, bigger type, nowrap "X days left · out DATE" labels;
   expiry watch + buy-now panels below
6. Footer — MedSupply Intel / PromptWars x TCU, seeded demo-data
   disclaimer, deterministic-forecast note

**Design:** obsidian + lime identity kept and elevated — deeper obsidian
(#070b05), Archivo display face + Inter body (Google Fonts, system-ui
fallback), faint lime grid + single-colour lime glow on the hero only,
saturated red #ff4438 / amber / teal accents, no pastels, no purple,
no rainbow gradient. Motion via motion/react (fade-up on scroll,
`MotionConfig reducedMotion="user"`); lucide icons throughout, no emoji
as icons. Three-layer tokens in `src/index.css` (primitive → semantic
→ component via Tailwind v4 `@theme inline`).
**Files:** `src/App.tsx` (composition only), `src/components/Nav.tsx`,
`Hero.tsx`, `Problem.tsx`, `HowItWorks.tsx`, `LiveBoard.tsx`,
`SiteFooter.tsx`, `src/components/format.ts`, `src/components/ui.tsx`.
`src/lib/forecast.ts`, `src/lib/forecast.test.ts`, `src/data/seed.ts`
NOT touched.

**Verification (Mon 7 Dec ~17:00 PKT):**
- `npm run build` passes (tsc + vite, 399.71 kB JS)
- Forecast tests still **10/10 pass** (`node --test src/lib/forecast.test.ts`)
- Served the production build locally, screenshotted with Firefox/Playwright
  at desktop 1440px and mobile 390px, scrolled through to fire all
  reveal animations, read both screenshots with my own eyes.
- Flaw found and fixed: mobile had 68px horizontal overflow (scrollW 458
  vs clientW 390) — the nav deadline chip was too wide at 390px. Shortened
  the chip text on mobile ("10 DEC · 16:30 PKT"), rebuilt, re-screenshotted:
  mobile scrollW == clientW == 390, desktop 1440 == 1440. No overlap,
  no broken layout, no wrapped labels, hero readable on mobile.
- Final screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/rebuild-7-dec-desktop.png` and `rebuild-7-dec-mobile.png` (page height 6651px desktop / 10415px mobile).
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## LIGHT BACKGROUNDS — colour revision, Mon 7 Dec ~17:00 PKT (LOCAL only)

Per Sharjeel's "add light color also in background so that it should not
look like slop ai" — the all-dark page now alternates dark → light → dark,
so it reads like a designed product page, not one continuous dark
AI-generated screen. Content, numbers, structure order and copy are
unchanged; this was a colour/background change only.

**Sections now (in order):**
- Nav: dark (unchanged)
- Hero: dark obsidian (unchanged — it works)
- The problem: LIGHT — warm paper `#f6f4ee`, obsidian text `#131a0c`,
  white cards `#fffdf8`, faint obsidian grid texture
- How it works: LIGHT — lighter paper `#faf9f6`, white cards, same
  obsidian text (so the two light sections are not one flat slab)
- Live board: dark (unchanged — the red critical card needs the dark
  contrast)
- Footer: dark (unchanged)

**Light-section accents:** lime washes out on paper, so light sections use
deep green `#276a18` for text accents (eyebrows, "already empty.",
"No guesswork.", surplus units, formula chips, pain-point icons);
saturated red stays for SHORTAGE / "Runs out" (deep red `#c22a1e` for
text on light), amber-700 for expiry. Lime stays as a solid tile/pill
accent on dark areas only (and the lime SURPLUS pill / icon tiles, which
are solid fills and read fine on paper). No pastels, no purple.
**Tokens:** paper palette added to `src/index.css` (`--paper`,
`--paper-2`, `--paper-ink`, `--paper-muted`, `--paper-card`,
`--paper-border`, `--green-deep`, `--red-deep`) and mapped in
`@theme inline`; `.bg-grid-light` texture added. `SectionHead` /
`Eyebrow` in `src/components/ui.tsx` gained a `tone="light"` variant
(default stays dark, so Hero/LiveBoard are untouched).
`src/lib/forecast.ts`, `src/lib/forecast.test.ts`, `src/data/seed.ts`
NOT touched.

**Verification (Mon 7 Dec ~17:00 PKT):**
- `npm run build` passes (tsc + vite, 400.19 kB JS)
- Forecast tests still **10/10 pass** (`node --test src/lib/forecast.test.ts`)
- Served the production build locally, screenshotted with Firefox/
  Playwright at desktop 1440px and mobile 390px, scrolled through to
  fire all reveal animations, read both screenshots with my own eyes.
- Light sections: dark obsidian text fully readable on both papers,
  deep-green accents legible, red/amber signals intact, no overlap,
  no broken layout, no horizontal overflow (desktop scrollW == clientW
  == 1440; mobile scrollW == clientW == 390). No flaws found — nothing
  to fix. Preview server stopped after the check.
- Final screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/rebuild-light-7-dec-desktop.png` and `rebuild-light-7-dec-mobile.png` (page height 6651px desktop / 10415px mobile).
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## ALL-LIGHT THEME + SHELBY PALETTE — Mon 7 Dec ~17:05 PKT (LOCAL only)

Per Sharjeel's "make everything light" and his palette direction (proper,
beautiful, matching — Shelby standard: restrained and tailored). The whole
page is now light; no dark section remains.

**Light palette (exact):**
- Backgrounds — one paper family: `#f6f4ee` (page/hero/problem/live board),
  `#faf9f6` (how-it-works/footer), cards `#fffdf8` / `#ffffff`
- Ink — `#131a0c` text, `#525b48` muted; borders `rgb(19 26 12 / 0.10)`
- ONE main accent — deep green `#276a18` (hover `#1e5313`): headline accent
  words, CTAs, logo tiles, badges, pills, icon tiles, chips, healthy bars
- Red `#ff4438` solid / `#c22a1e` deep — strictly critical/danger only
  (OUT OF STOCK + CRITICAL pills, critical stat card, risk stripes/bars,
  "LIVE — NEXT STOCKOUTS", "Runs out")
- Amber `#b45309` / amber-500/600 — expiry warnings only ("2 batches near
  expiry", WARNING chip/bar, expiry watch "13 days · use first" /
  "45 days · plan use", "in 45 days · use first")
- Teal `#0f766e` / teal-600 — watch states only (WATCH chip/bar)
- Lime `#c6f24e` is GONE from the UI (was a second accent competing with
  deep green; the only lime left is in unused `ThreeScene.tsx`, which the
  app does not import). `::selection` is deep green/white now.
- Tokens in `src/index.css` (`--paper`, `--paper-2`, `--paper-ink`,
  `--paper-muted`, `--paper-card`, `--paper-border`, `--green-deep`,
  `--red-deep`, `--amber-deep`, `--teal-deep`); shadcn `:root` tokens are
  light now; `SectionHead`/`Eyebrow` tone prop removed (light is the only
  tone). Content, numbers, structure order, and copy unchanged.
  `src/lib/forecast.ts`, `src/lib/forecast.test.ts`, `src/data/seed.ts`
  NOT touched.

**Verification (Mon 7 Dec ~17:05 PKT):**
- `npm run build` passes (tsc + vite, 400.26 kB JS)
- Forecast tests still **10/10 pass** (`node --test src/lib/forecast.test.ts`)
- Served the production build locally, screenshotted with Firefox/
  Playwright at desktop 1440px and mobile 390px, scrolled through to
  fire all reveal animations, read both screenshots with my own eyes and
  audited the palette section by section: every colour earns its place —
  deep green is the only accent, red only on critical/danger, amber only
  on expiry, teal only on watch; dark text fully readable on all papers;
  no overlap, no broken layout, no horizontal overflow (desktop scrollW
  == clientW == 1440; mobile scrollW == clientW == 390). No flaws found
  — nothing to fix. Preview server stopped after the check.
- Final screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/rebuild-all-light-7-dec-desktop.png` and `rebuild-all-light-7-dec-mobile.png` (page height 6651px desktop / 10415px mobile).
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## RESEARCH TAILORING — best-practice UI/UX, Mon 7 Dec ~17:15 PKT (LOCAL only)

Per Sharjeel's "research and find best UI/UX designs and then tailor it
according to that" — the app was reworked against the research report at
`~/workspace/research_notes/best-ui-ux-designs-medsupply-20261207-1208/report.md`
(§4 application table, §2 healthcare dashboard UX, §5 AI-slop mistakes).
Forecast engine, seed data and verified numbers are untouched.

**What changed, section by section:**
- Type system: ONE grotesk (Archivo) for everything, IBM Plex Mono for
  dates/countdowns/IDs, ONE serif italic (Newsreader) reserved for the
  single human line in the problem story. Max 3 weights: 400 / 600 / 800.
  Sentence-case headings everywhere — the letter-spaced uppercase kickers
  above every heading are gone. Numbering only where it IS the structure
  (board rows 01–16, how-it-works steps 01–03).
- Hero: one huge hand-broken headline in a single grotesk ("Which medicine
  / runs out first — / and where the / spare stock is.", green on the last
  line only), one sub-line, one primary + one secondary button, caveat
  beside the CTA ("Demo board — sample facilities, illustrative data."),
  bracketed cue `[ Scroll — worst first ]`. The 4 hero-metric stat cards
  became one mono proof strip (`3 critical · 2 near expiry · 8 facilities
  · 12 medicines`). All entrance animations and the pulsing dot are gone —
  the demo data is static, so there is no genuinely live motion moment.
- Hero panel = the real board component now: same `BoardRow` rows, same
  chips, same worst-first order as the live board. Panel chrome carries a
  persistent `DEMO — SAMPLE DATA` chip and `Updated 7 Dec 2026 · demo
  date · worst first`.
- Nav (§4): logo + 4 links (Board · Expiry · Buy now · How it works) +
  one green CTA + mono meta `DEMO · 7 Dec 2026`. No backdrop blur.
- Problem: editorial panels unchanged in content; the "Without a match…"
  line is now the single serif-italic human line; a mono caption sits
  under the scenario module; the 3 icon pain-point cards became 3 numbered
  lines (01/02/03).
- How it works: numbered lines, not cards — title + two-word label
  ("See the date" / "Move the stock" / "Place the order"), one-line body,
  formula chip, and one small visual per step (mini cover bar / transfer
  arrow / order line).
- Live board: counts header `3 critical · 3 act today · 10 healthy —
  16 rows · worst first` (computed from the forecast); one row per
  facility–drug, worst-first, plain-language reason on each row, state chip
  on each row (New / Acknowledged / Ordered — tap to cycle; demo-session
  state only), primary action on tier-1 rows (Order N units / Request
  transfer) next to the recommendation; tier-1 rows grouped by facility
  with `+N more` (code present — no facility in this dataset has 2+
  tier-1 drugs, so it is untriggered). Numbers right-aligned, tabular-nums,
  mono dates/countdowns/IDs, 13–14px body, 1px borders, no shadows.
  Recommendation lines show only where action is due (risk != ok), so the
  board and the buy-now list agree on what "to order" means.
- Expiry watch: forecast-based rule — only batches that will NOT sell
  through before expiry. That is 1 row, not 2: Faisalabad paracetamol
  (expires in 45 days, ~600 units will remain, action Transfer). Insulin
  at Lahore sells through in 7.5 days, before its 13-day expiry, so it is
  NOT listed — a footnote says so explicitly. Amber chip with dark-ink
  text, never amber text on a row.
- Buy now: verbs + reasons — `Order 462 Amoxicillin 250mg — covers 21
  days at 22/day — Order now` (deadline = shortage date − lead time;
  "Order now" when already past). No supplier named — none is on record.
- Footer: one honesty paragraph (seeded demo data: 8 facilities, 12
  medicines, 16 stock rows, demo date 7 Dec 2026; what forecasts are/are
  not), forecast method in one line, "Built by Sharjeel Sarwar, solo, for
  PromptWars x TCU.", "Early access — demo build for the 10 Dec 2026
  submission." No fake testimonials, logos, or invented stats anywhere.
- Closing CTA band above the footer repeats the primary button once.
- Palette discipline written as a comment block in `src/index.css`:
  paper = ground only; ink = text only; green = primary actions + the one
  hero accent word; red = tier-1 only; amber = expiry only; teal = watch
  only; neutral grey = admin/data only. No new hex values, no gradients,
  no glass/blur, no glow. Lime is gone from the UI entirely.
- Contrast check (WCAG 2.1 AA, measured with a node script, 7 Dec 2026):
  green #276a18 on paper 6.04:1 PASS (no darkening needed); red-deep
  #c22a1e on paper 5.24:1; amber-700 #b45309 on paper 4.57:1 (passes,
  marginal); teal-700 #0f766e on paper 4.98:1; muted #525b48 on paper
  6.48:1; white on green 6.64:1; white on red-deep 5.76:1. Two fixes from
  the audit: white on bright red #ff4438 FAILED (3.42:1) — every solid red
  chip/card with white text now uses #c22a1e; #ff4438 is graphics only
  (bars/stripes, 3.11:1). Amber-500 #f59e0b FAILED 3:1 on paper — warning
  bars/icons now use amber-700 #b45309.
- Deliberately NOT applied (and why): (1) A ticking `Updated HH:MM`
  timestamp — the dataset is frozen at the demo date, so a live clock
  would fake a live feed; the panel shows the honest stamp `Updated
  7 Dec 2026 · demo date`. (2) The expiry watch lists 1 batch, not 2:
  insulin Lahore sells through before expiry (see above) — the rule as
  stated yields 1 row. (3) Density toggle (Compact/Comfortable) — extra
  chrome for a 16-row demo; the default is already compact. (4) Frozen
  first column — applies to wide tables; the board is card rows. (5) A
  `Needs checking` strip — 0 rows have missing data, so nothing to show.
  (6) A dark-mode toggle, loading screen, 3D, custom cursor, scroll
  hijacking — explicitly banned by the report and the brief.

**Verification (Mon 7 Dec ~17:15 PKT):**
- `npm run build` passes (tsc + vite)
- Forecast tests still **10/10 pass** (`node --test src/lib/forecast.test.ts`)
- Served the production build locally, screenshotted with Firefox/
  Playwright at desktop 1440px and mobile 390px, read both screenshots
  with my own eyes: hero typography, board scannability, DEMO chip visible
  in the hero panel, no overlap, no broken layout, no horizontal overflow
  (desktop scrollW == clientW == 1440; mobile scrollW == clientW == 390).
  One flaw found and fixed from the check: a healthy row (rabies vaccine)
  showed an "Order 3 units" line that the buy-now list did not include —
  recommendation lines now show only where action is due (risk != ok);
  rebuilt and re-screenshotted.
- Final screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/tailored-7-dec-desktop.png` and `tailored-7-dec-mobile.png` (page height 6980px desktop / 10095px mobile).
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## Pill side nav — Mon 7 Dec, ~17:45 PKT (local prep only)

- New `src/components/SideNav.tsx`: floating vertical pill, fixed to the
  left edge, vertically centred, desktop only (`hidden lg:block`).
  Four items, icon + label, lucide 16px / 1.5px stroke: Board
  (LayoutDashboard), Expiry (Timer), Buy now (ShoppingCart), How it works
  (ListOrdered). Clicking smooth-scrolls to the section
  (`scroll-behavior: smooth`, `auto` under `prefers-reduced-motion`).
- Active-section highlighting via IntersectionObserver (middle-band
  `-45% / -50%` root margin); active item is deep-green filled with white
  text/icon, inactive items are dark ink on the white pill; click sets the
  active item immediately. Real `<nav aria-label="Sections">`, real links,
  `aria-current` on the active item, visible focus markers.
- Pill styling: white card `#fffdf8`, 1px border `rgb(19 26 12 / 0.10)`,
  fully rounded, no shadow, no blur, no glow, no gradients.
- Top nav slimmed: the four text links removed (they now live in the
  pill); logo + mono `DEMO · 7 DEC 2026` + green CTA remain.
- Layout offset: page root gets `lg:pl-48` (192px) so the pill (right edge
  173px) never covers content; verified by element probe at the pill edge.
- Untouched: `src/lib/forecast.ts`, `src/lib/forecast.test.ts`,
  `src/data/seed.ts`. No content, number, copy, or section-order changes.
- Verified: `npm run build` passes (tsc + vite, 266.96 kB JS);
  forecast tests still **10/10 pass**; served the production build locally,
  screenshotted with Firefox/Playwright at desktop 1440px and mobile
  390px and read both screenshots: pill visible and correctly placed on
  desktop, hidden on mobile (`display: none`, rect 0); active state
  confirmed live — scrolled to How it works, the pill's "How it works"
  item is green-filled; no overlap, no broken layout, no horizontal
  overflow (desktop scrollW == clientW == 1440; mobile scrollW == clientW
  == 390). No flaws found — nothing needed fixing.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/tailored-pillnav-7-dec-desktop.png` and `tailored-pillnav-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## Slim pill rail — green + parrot mix, Mon 7 Dec, ~17:50 PKT (local prep only)

Per Sharjeel's "that fat pill is good? Its color should be mic of green
and parot" — the side nav was slimmed and recoloured. Component only;
forecast engine, seed data, content, numbers, and copy untouched.

- **Slim (the main fix):** `src/components/SideNav.tsx` is now ICON-ONLY —
  a narrow vertical rail **56px wide** (w-14), four 44px circular icon
  buttons, lucide 18px / 1.5px stroke, same four icons (Board
  LayoutDashboard, Expiry Timer, Buy now ShoppingCart, How it works
  ListOrdered). Labels appear only as a small white tooltip on
  hover/focus; each link carries an `aria-label`, so the rail is fully
  usable without the tooltip.
- **Colour — green + parrot mix (his explicit call, overrides the
  single-green rule for this component only):** smooth vertical blend
  from deep green **#276a18** at the top to parrot green **#4a9624** at
  the bottom. #4a9624 is the same yellow-green hue family as the
  suggested #5cb531 / #7ac74f, one step deeper — chosen on measurement:
  white icons at 85% opacity on #5cb531 FAIL (2.27:1) and on #7ac74f
  fail worse (1.88:1), while on #4a9624 they PASS 3.12:1 (WCAG 3:1 for
  icons). The exact hex is recorded in a comment in the component.
- **Items on the blend:** inactive icons white at 85% opacity; ACTIVE
  item is a solid white chip with the icon in deep green #276a18
  (6.64:1 on white) — unmistakable at first glance.
- **Kept:** desktop only (≥1024px, `hidden lg:block`), fixed to the left
  edge, vertically centred, smooth-scroll on click, active-section
  tracking via IntersectionObserver, real `<nav aria-label="Sections">`,
  `aria-current` on the active item, visible white focus markers,
  reduced-motion respected.
- **Layout:** page left offset shrunk with the pill — `lg:pl-48` (192px)
  → `lg:pl-24` (96px) in `src/App.tsx`; pill right edge is 72px, so
  content still clears it with room to spare. Top nav stays slim
  (logo + DEMO meta + CTA).
- **Verified:** `npm run build` passes (tsc + vite, 267.34 kB JS);
  forecast tests still **10/10 pass**; served the production build
  locally, screenshotted with Firefox/Playwright at desktop 1440px and
  mobile 390px and read both screenshots with my own eyes: pill measures
  56×200px at left 16px, gradient reads deep green → parrot green,
  active state confirmed live (scrolled to How it works — its item is
  the white chip), hover tooltip "Buy now" shows, no overlap with
  content, no broken layout, no horizontal overflow (desktop scrollW ==
  clientW == 1440; mobile scrollW == clientW == 390), pill hidden on
  mobile (`display: none`). No flaws found — nothing needed fixing.
  Preview server stopped after the check.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/tailored-pillnav-slim-7-dec-desktop.png` and `tailored-pillnav-slim-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## Vibrant background — Mon 7 Dec, ~19:00 PKT (local prep only)

Per Sharjeel's "background is slop make it vibrant and lively" — the flat
paper ground is now a luminous light-green field. Background/visual-energy
change only; forecast engine, seed data, content, numbers, copy, section
order, and the pill nav are untouched.

- **New background system (`src/index.css`, "BACKGROUND SYSTEM" comment):**
  hero = most vivid wash — pale green base `#edf5dd → #f2f7e8 → #f6f4ee`
  (fades into paper at the section foot) + a drifting glow layer
  (parrot `#4a9624` glow top-right, deep-green `#276a18` glow
  bottom-left) + faint green dot texture (22px grid, 8% opacity);
  problem + closing CTA = soft pale-green wash `#eef5e2 → #f2f6e9` with
  a faint parrot glow at the top; how-it-works = clean near-white
  `#faf9f6` (grid texture removed); live board = paper `#f6f4ee` with a
  faint green glow at the top only; sticky nav header is pale green
  `#eef6df` so it blends with the hero top. New token `--parrot: #4a9624`.
- **Rhythm down the page:** vivid hero → soft problem → clean white
  how-it-works → paper board → soft CTA → paper footer. The eye feels
  movement without any section going dark. Still light, still green
  family only — no purple, no dark mode, no rainbow, no lime-neon, no
  glass/blur, no stock photos, no pulsing dots.
- **Motion:** one gentle moment — the hero glow drifts on a 26s
  ease-in-out infinite-alternate loop (`.hero-glow`, oversized inset
  -6% so the drift never exposes an edge). Fully respects
  `prefers-reduced-motion`: animation is `none` under that setting.
- **Data stays crisp:** board rows, hero panel, expiry/buy-now cards and
  all data panels stay on clean white/paper `#ffffff` / `#fffdf8` with
  1px borders — the vibrancy lives in the page background and section
  grounds, never behind the data itself.
- **Contrast re-check (WCAG 2.1 AA, node script `/tmp/contrast-vibrant.mjs`,
  7 Dec 2026):** every text colour that actually sits on each ground
  PASSES 4.5:1 — hero base: ink 15.84, green 5.92, muted 6.34, red 5.13;
  problem wash: ink 15.92, green 5.95, muted 6.37, red 5.16; board wash
  top: ink 14.59, green 5.45, muted 5.84, red 4.73 (the counts-header
  "3 critical" sits here); nav #eef6df: all six colours pass. Two
  adjustments came out of the audit: the first glow opacities (parrot
  0.30 / deep 0.22) put green text at 4.31:1 on a glow centre, so the
  glows were lightened to parrot 0.22 / deep 0.15 and pushed further
  off-canvas (green now 4.68:1 / 4.91:1 even at the exact glow centre).
  Honest caveat: amber-700 is 4.47:1 on the hero base and 4.49:1 on the
  problem wash (marginal), and red/amber/teal fall below 4.5:1 only at
  the exact centre of a glow — but NO amber, red or teal text sits on
  those spots: amber/teal text lives on white cards/rows (5.02:1 /
  5.47:1), the hero proof-strip red sits on the fading base (5.24:1),
  and the glow centres sit behind the opaque white hero panel
  (top-right) and off the bottom-left corner.
- **Verified:** `npm run build` passes (tsc + vite, 267.42 kB JS);
  forecast tests still **10/10 pass** (`node --test
  src/lib/forecast.test.ts`); served the production build locally,
  screenshotted with Firefox/Playwright at desktop 1440px and mobile
  390px and read both screenshots with my own eyes: the background reads
  vibrant and lively at first glance (green wash + glow + dots, clearly
  not flat paper), the hero is still instantly readable, the board stays
  scannable, the slim pill nav is intact on desktop and hidden on
  mobile, no overlap, no broken layout, no horizontal overflow (desktop
  scrollW == clientW == 1440; mobile scrollW == clientW == 390).
  No flaws found — nothing needed fixing. Preview server stopped after
  the check.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/tailored-vibrant-7-dec-desktop.png` and `tailored-vibrant-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## Vibrant background — TURNED UP (7 Dec evening, user: "Turned up moreeeee")

- The pale wash was too subtle for Sharjeel, so the saturation was dialled
  up hard, section by section (all in `src/index.css`, plus one class each
  in `Nav.tsx`, `App.tsx`, `HowItWorks.tsx`):
  - **Hero:** bold vivid light-parrot field `#c7e29a → #d8edb8 → #eef5dd →
    #f6f4ee` (was `#edf5dd → #f2f7e8`); parrot glow raised 0.22 → **0.50**
    and enlarged to 900×600px; deep-green glow 0.15 → **0.30**, pushed
    further off-canvas (at -12% / 118%) so the red proof strip stays safe;
    dots raised 8% → **16%**, 1.5px, 20px grid — obvious, not faint.
  - **Problem:** rich mint field `#d5ecb0 → #e2f2c6 → #eef5dd` (was pale
    `#eef5e2 → #f2f6e9`); parrot glow 0.12 → 0.24 (pulled back from 0.28
    after the contrast model flagged the green title word); dots 12%.
  - **How it works:** still clean near-white `#faf9f6` (the rest section
    that makes the vivid ones pop) + soft 6% dots + a **4px parrot top
    border** so its boundary is unmistakable.
  - **Board:** paper with a STRONG green glow band at the top — base now a
    px gradient `#d8eeb4 → #eef5dd` at 220px → paper at 420px, parrot glow
    0.10 → **0.30**; the band fades to paper before the counts header.
  - **Closing CTA:** its own bold light-green field now (`bg-cta-wash`:
    `#cde9a6 → #ddf0bd` + parrot glow 0.30) instead of sharing the soft
    problem wash — the page ends on a vivid note.
  - **Nav:** solid `#eef6df` → vivid `#cfe9a8`.
- **Contrast re-check (WCAG 2.1 AA, node script `/tmp/contrast-vivid2.mjs`
  modelling the real gradients + glows at the real text positions,
  desktop 1440px and mobile 390px): 51 checks, 0 failures, worst case
  4.78:1** — problem title green on the mint wash. Every other text
  colour on every ground is 4.88:1 or better (hero headline green 5.19:1,
  hero proof-strip red 5.19:1, board counts red 5.17:1, CTA muted 4.88:1,
  nav muted 5.38:1). No ground had to be pulled back for readability
  except the problem glow (0.28 → 0.24).
- **Verified:** `npm run build` passes (tsc + vite, 267.43 kB JS);
  forecast tests still **10/10 pass** (`node --test
  src/lib/forecast.test.ts`); served the production build locally,
  screenshotted with Firefox/Playwright at desktop 1440px and mobile
  390px and read both screenshots with my own eyes: the background reads
  CLEARLY vivid at first glance — obviously green, obviously lively, not
  subtle — the hero is still instantly readable, the board stays
  scannable, the slim pill nav is intact on desktop and hidden on mobile,
  no overlap, no broken layout, no horizontal overflow (desktop
  scrollW == clientW == 1440; mobile scrollW == clientW == 390).
  No flaws found — nothing needed fixing. Preview server stopped after
  the check.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/tailored-vibrant-more-7-dec-desktop.png` and `tailored-vibrant-more-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation.

## Still to do (Tue–Thu per the build plan)

- Tue: matcher (distance, urgency, expiry, transport) + purchase
  recommender + Gemini explainer (plain words only) + facility map (Leaflet)
- Wed: accessibility / security / efficiency polish + README + LinkedIn draft
- Thu: deploy check, LinkedIn post, submit on Hack2Skill (attempt 1 of 2)

## Decision needed from Sharjeel

Say "go" and confirm the repo name (`medsupply-intel` or another) — then
the local build becomes the repo + Vercel deploy. No push/deploy has happened.

## Agent crew — REAL LangChain agents (7 Dec evening)

- **Framework: LangChain.js, NOT CrewAI, NOT plain TS modules.** The user
  corrected this twice, absolutely: every agent must be a genuine LangChain
  agent (Gemini chat model + tools bound, run through LangChain's agent
  executor), with the trace coming from the real run's intermediate steps.
  No hand-rolled decide/reason/act logic, no fallback "agent", no
  simulated trace, no invented output. Why LangChain.js over CrewAI:
  this app is React + Vite + TypeScript with no backend; CrewAI is
  Python-first and would need a Python backend server the app does not
  have. LangChain.js fits the existing stack and runs in the browser.
- **Installed (npm, pinned in package.json):** `langchain@1.6.10`,
  `@langchain/core@1.5.2`, `@langchain/google-genai@2.3.8`,
  `@langchain/langgraph@1.7.7` (createAgent is LangGraph under the hood).
  `zod@4.6.7` (transitive, used for tool schemas).
- **Tools (`src/lib/agents/tools.ts`, wrapping pure logic in
  `src/lib/agents/logic.ts`):** `forecast_lookup` (days of cover /
  shortage date / risk / reorder qty / surplus for one facility–drug),
  `surplus_search` (genuinely spare stock per drug), `transfer_planner`
  (ranked transfer options: nearest first, then earliest expiry),
  `order_draft` (quantity, cover days, order-by deadline, maths, supplier
  always null), `escalation_draft` (verifies the case first — only drafts
  when no transfer exists AND an order cannot arrive before the shortage
  date). Every figure comes from `src/lib/forecast.ts` or seed facility
  coordinates; no tool invents a number.
- **Agents (`src/lib/agents/crew.ts`, `createAgent` + Gemini
  `gemini-2.5-flash`, temperature 0):**
  - Intake — parses free text into a structured stock request
    (forecast_lookup + surplus_search); reports UNDERSTOOD and COULD NOT
    PARSE, never guesses a name.
  - Matcher — transfer_planner per critical shortage; reports the ranked
    plan or "no transfer possible".
  - Purchase — order_draft per row needing an order; one short line each.
  - Coordinator — checks each critical row with transfer_planner +
    order_draft; escalation_draft only for the unfixable ones.
  The UI trace is extracted from the run's real message list
  (traceFromMessages: reasoning text → tool calls → tool results →
  final answer). The UI runs agents on demand ("Run the agent crew"
  button; Intake has its own Parse button); API errors are shown
  honestly, never papered over.
- **Gemini key status: MISSING — no key exists in this project.** Checked
  env files and config: no `.env`, no key anywhere. The agents are
  therefore in the honest needs-key state (see below). What is needed:
  **`VITE_GEMINI_API_KEY`** in a local `.env` file (see `.env.example`;
  get a key at https://aistudio.google.com/app/apikey). NEVER hardcode a
  key, never copy one from another project, never commit `.env`. A VITE_
  key ships to the browser — demo-appropriate (same trade-off as
  Khoon-e-Hayat) but restrict it in Google AI Studio. No real agent run
  has been verified end-to-end yet, because there is no key to run one
  with; the first run with a key is still to be verified.
- **Needs-key UI (`src/components/Agents.tsx`, after the live board,
  before the footer):** a banner — "Agents need a Gemini API key to run"
  with the exact env var, the .env instructions, and the AI Studio link
  — plus four cards (job line, tools, "Not run — needs a Gemini API
  key") and a disabled Intake box with the example message pre-filled.
  No agent output is shown anywhere, because none exists. Board rows
  link to the section ("Agent plan ↓"). The Agents section is lazy-loaded
  (React.lazy): LangChain lives in a separate `Agents-*.js` chunk
  (~1.13 MB) while the main chunk stays ~274 kB.
- **Matcher now drives the board:** App.tsx `transferFor` uses
  `rankTransfers` instead of the hardcoded Gojra line. Consequence,
  stated plainly: Gojra–Faisalabad distance is now the computed
  straight-line **≈48 km** from the seed coordinates, not the brief's
  rough "≈35 km" — and the board row now offers **675 units** (what
  Gojra needs) instead of the donor's full 720 spare. The same computed
  distance now appears in the Problem badge, the How-it-works transfer
  visual, and the Expiry-watch line, so one number shows everywhere.
  (The seed.ts comment still quotes the brief's ~35 km; the data itself
  was not touched.)
- **What the tools prove on the demo data (tested):** Gojra paracetamol
  transfers from Faisalabad (675 units, ≈48 km, covered). Samundri ORS
  and Toba amoxicillin have NO transfer option (Faisalabad ORS and
  Lahore amoxicillin hold stock but need it to stay safe — surplus 0),
  so the Coordinator would escalate both: amoxicillin is out now with
  an order arriving 14 Dec, ORS runs out 9 Dec with an order arriving
  11 Dec.
- **Tests: 23 pass, 0 fail** (`node --test src/lib/forecast.test.ts
  src/lib/agents/agents.test.ts`) — forecast 10/10 unchanged + 13 agent
  tests: tool outputs, transfer ranking, purchase maths, escalation
  rule, agent construction (each agent binds exactly its declared
  tools, dummy-key model, no network), needs-key state, trace
  extractor (synthetic messages, as a unit test of the mapper only).
  No test asserts fake agent output.
- **Verified:** `npm run build` passes (tsc + vite; main chunk ~274 kB,
  Agents chunk ~1.13 MB lazy); served the production build locally,
  screenshotted with Firefox/Playwright at desktop 1440px and mobile
  390px and read both with my own eyes: Agents section readable, honest
  needs-key banner and cards, disabled Intake box, board rows show the
  matcher transfer (675 units, ≈48 km) with "Agent plan ↓" links,
  expiry line now ≈48 km, no overlap, no broken layout, no horizontal
  overflow (desktop scrollW == clientW == 1440; mobile 390 == 390).
  One flaw found and fixed during the check: the Expiry-watch,
  Problem, and How-it-works spots still showed the old "≈35 km" while
  the board showed ≈48 km — all now use the computed distance.
  Preview server stopped after the check.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/agents-7-dec-desktop.png` and `agents-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation. A Gemini key is still
  needed before any real agent run can be demonstrated.

## UI modernization — 2020 → late 2026 (Mon 7 Dec ~19:31–19:50 PKT, LOCAL only)

Per Sharjeel's "Mica honestly its ui is looking outdated like 5 to 6 years
back" — and he was right. The flat paper + heavy mono labels + dot-grid
texture + flat 1px-bordered cards + numbered editorial lists was a 2020
look. All six UI skills were read first and applied together (Stageshow,
ui-ux-pro-max, ui-styling, design, design-system,
app_creation_visual_verification). BoardUI was evaluated and NOT installed:
its free components are generic Next.js-first primitives and installing
would have meant writing theme files into the Vite project for marginal
benefit over the already-tailored custom components, with integration risk
before Thursday's deadline. Content, numbers, copy, section order,
forecast engine, tests, seed data, the 4 LangChain agents, the slim 56px
pill side nav, DEMO labelling and footer honesty note are all untouched.

**Dated tells removed, and what replaced them:**
1. **Dot-grid texture — GONE entirely** (the single most dated tell).
   All `bg-dots-*` / `bg-grid-light` classes deleted from `src/index.css`.
2. **Mono overload — mono is now DATA ONLY** (dates, countdowns, batch
   IDs, counts, tool-result payloads, the `VITE_GEMINI_API_KEY` identifier).
   Micro-labels, kickers, captions, section meta, chips and the footer
   submission line are back in the main sans. The page no longer looks
   like a terminal.
3. **Flat bordered-everything → layered modern surfaces** (`src/index.css`):
   new `.surface` (white, 16px radius, layered soft shadow, hairline
   ring), `.surface-hover` (gentle lift on hover), `.btn` / `.btn-primary`
   / `.btn-secondary` (full pill controls, lift + shadow on hover,
   scale .98 on active, disabled state), `.icon-tile` /
   `.icon-tile-solid` (rounded-square tinted icon leads). 1px borders
   remain only where they help separation. `--radius` 0.625rem → 1rem.
4. **Washed gradient bands → confident solid colour blocking:** hero,
   problem, agents and CTA sections now sit on solid fields
   (`--field-hero #c9e39b`, `--field-mint #d8efb8`,
   `--field-agents #dcefb9`, `--field-cta #c9e39b`, exposed as
   `bg-field-*` utilities) with crisp near-white (`#f6f4ee` / `#faf9f6`)
   where calm is needed. The hero glow is kept but softened (parrot 0.28
   / deep 0.16) on the solid field.
5. **Numbered editorial heaviness — reduced:** "01 / 02 / 03" numbering
   is gone from Problem pains (now 3 icon-led cards: TimerOff / PackageX /
   EyeOff) and HowItWorks steps (now 3 icon-led cards: CalendarClock /
   ArrowLeftRight / ClipboardCheck, with formula chips and mini visuals
   in rounded inner cards). Board row numbers are gone (`index` prop
   removed from BoardRow + Hero + LiveBoard). The big confident hero
   headline stays, with tighter tracking (−0.04em) and stronger hierarchy.
6. **Board + components:** status chips are now pills with a leading dot
   (`RISK_STYLE` in `format.ts`); cover bars thicker (h-2); row hover
   `hover:bg-green-deep/[0.03]`; board rows wrapped in one `.surface`
   card; hero panel is a bento `.surface` card with depth and a white
   proof-strip card; expiry + buy-now are `.surface` cards with icon-tile
   headings; Agents section is AI-native — modern agent cards (solid
   green icon tiles, tool chips in sans pills), a timeline trace view
   (vertical rail + dots, kind pills, reasoning sans / tool-result mono),
   clear run-state pills (amber needs-key, green ran, red failed, real
   spinner while running — never a decorative pulse on static text).
7. **Micro-interactions:** smooth hovers and gentle transitions only;
   `prefers-reduced-motion` respected (glow still, hovers lose transforms).
   No entrance animation on every section.

**Contrast re-check (WCAG 2.1 AA, node script
`/tmp/contrast-modern-final.mjs`, 7 Dec 2026):** 29 text pairs checked
across every new surface — ALL PASS 4.5:1. Worst genuine text pair
**4.72:1** (amber-700 on the amber needs-key pill); next worst 4.73:1
(green on the hero field). Two noted non-failures: red #c22a1e on the
hero field is 4.10:1 but NO red text sits on any green field (the proof
strip is a white card — red on white 5.76:1); bright red #ff4438 on white
is 3.42:1 but it is graphics-only (cover-bar fills, chip dots, 10%
tints) — verified by grep, all red text uses red-deep #c22a1e. White
icons on parrot #4a9624 are 3.70:1 (icon threshold 3:1).

**Verification (Mon 7 Dec ~19:50 PKT):**
- `npm run build` passes (tsc + vite; main chunk 276 kB, Agents chunk
  ~1.13 MB lazy)
- **All 23 tests pass, 0 fail** (forecast 10/10 + agent 13/13)
- Served the production build locally, screenshotted with Firefox/
  Playwright (playwright-core + ms-playwright Firefox) at desktop
  1440px and mobile 390px, full page, and read every slice with my own
  eyes: solid vivid hero field with bento board panel, dot grid gone,
  mono only on data, pill buttons and chips throughout, icon-led Problem
  and HowItWorks cards, timeline-ready agent cards with honest needs-key
  banner, no overlap, no broken layout, no horizontal overflow (desktop
  scrollW == clientW == 1440; mobile 390 == 390). Page height 8298px
  desktop / 12952px mobile.
- Flaws found and fixed during the check: (1) Tailwind v4 important
  syntax — `!h-9` prefix overrides in LiveBoard headings would not
  apply in v4 (important moved to a trailing `!`); replaced with plain
  inline Tailwind classes. (2) A step label in HowItWorks was still
  letter-spaced uppercase — changed to sentence case to match the
  no-kicker rule. Both fixed before the final screenshots; build + tests
  re-run after the fixes.
- Honest judgement: at first glance it now reads as a current (late
  2026) product — solid colour blocking, depth, pill controls, icon-led
  cards. Two pre-existing unevennesses remain, unchanged by this pass:
  the Buy-now "Order now" / due-date label wraps to a second line on
  some rows (desktop rows 2 and 5, all rows on mobile) because the item
  text is long; and the Agents section has ~170px of solid field between
  its footnote and the CTA band (section padding + CTA padding) — reads
  as a deliberate colour block, not a bug.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/modern-7-dec-desktop.png` and `modern-7-dec-mobile.png`.
- Still not done: no GitHub push, deploy, or LinkedIn post — those still
  need Sharjeel's go + repo-name confirmation. A Gemini key is still
  needed before any real agent run can be demonstrated.

## Polish pass — motion, lively background, professional landing feel (Tue 8 Dec 2026, ~00:58–01:20 PKT)

Sharjeel approved the modernized UI but said it still felt too static.
This pass adds professional motion and a living background, local prep
only — no push, no deploy, no LinkedIn post, no key / `.env` / agent
code touched. Skills read together: Stageshow, ui-ux-pro-max,
ui-styling, design, design-system, app_creation_visual_verification,
plus the motion house style
(`~/workspace/your_files/motion-graphics-style-make-ai-agents.md` —
deep gradient bg, bold kinetic type, glowing brand mark, cursor guides
the eye, smooth ease-in-out; palette adapts to the product, never
purple). Framer Motion (`motion/react`, already a dependency).

**What changed:**

1. **Shared motion tokens** (`src/components/motion.tsx`, new): one ease
   `[0.65, 0, 0.35, 1]`, one duration family 0.5–0.8s, no bounce, no
   spin, no gimmicks. `Reveal` (scroll fade-up once, 24px, 0.7s),
   `staggerParent` / `staggerChild` (0.08s apart), `heroItem` /
   `heroColumn` / `heroHeadline` / `heroLine` (kinetic mask reveal with
   pb/-mb descender compensation), `CountUp` (animates 0 → the exact
   computed value on view; renders the final value immediately under
   reduced motion).
2. **Hero entrance** (`Hero.tsx`): staggered headline lines rising out
   of the mask, panel rising in, CTAs settling, proof strip settling
   last (0.9s). Entrance delays tightened after the first visual check
   (headline line 1 started at ~0.44s, leaving the hero blank for the
   first half-second; now ~0.17s — grid delay 0, column delay 0.06,
   headline delay 0.02).
3. **Scroll reveals** (`App.tsx` `MotionConfig reducedMotion="user"`
   wrapper; `Reveal` on `SectionHead` in `ui.tsx`, Problem pains,
   HowItWorks steps, LiveBoard counts + board card + expiry/buy-now,
   Agents cards + needs-key banner, footer; `BoardRow` cover bar is now
   a `motion.div`, width 0 → computed pct, 0.9s, delay 0.15). One motion
   moment per section — never everything at once.
4. **Lively background** (`Hero.tsx` + `index.css`): the hero glow is
   now a parallax layer — `useScroll` + `useTransform` 0→110px, guarded
   by `useReducedMotion` — so the background moves slower than the
   content on scroll. Three aurora orbs drift on 28–42s ease-in-out
   loops (a: 520px parrot 0.45, top −12% right 6%; b: 460px deep green
   0.32, bottom −8% left −8%; c: 300px light parrot 0.35, top 52%
   left 62%); `.cta-glow` on the CTA band (parrot 0.30, 30s);
   `.scroll-cue` bob (2.4s). All CSS motion killed in the
   prefers-reduced-motion block.
5. **Premium details:** nav gains a shadow after 8px of scroll; pill
   side-nav rail entrance + icon buttons `whileHover` 1.07 /
   `whileTap` 0.93; buttons lift + arrow nudges on hover; proof strip
   is now a designed element with honest animated counters (3 critical,
   2 near expiry, 8 facilities, 12 medicines — computed, never
   invented). Kept: light base, green family only (deep #276a18 +
   parrot #4a9624), all content / numbers / copy / section order,
   forecast engine, tests, seed data, the 4 real LangChain agents and
   their tools, the slim 56px pill side nav, DEMO labelling, footer
   honesty note. No dot grid, no mono overload, no dark section, no
   loading screen, no custom cursor, no scroll hijacking (Lenis is
   installed but NOT wired in).

**Contrast re-check (positional probe, real geometry from the running
page, script `/tmp/shot/probe.mjs`, 8 Dec 2026):** a naive all-pairs
script first flagged 34 "failures" — mostly phantom pairs (red/amber/
teal text never sits on green fields; already documented in the 7 Dec
audit). The positional probe measures each real text element against
the actual composited background under its centre (hero field +
parrot/deep gradients + aurora orbs with blur falloff). Result after
fixes: **ALL PASS, worst 4.73:1** (green headline line 3 on the hero
field, desktop and mobile alike). Flaw found and fixed: on mobile the
hero is ~1800px tall, so the %-positioned orbs landed on text — orb A
over the green headline line (**3.64:1**) and orb B under the scroll
cue (**3.30:1**). Fixed with a `max-width: 768px` media query that
moves orb A to top −22% / right −20% (off the top-right corner, its
disc only grazes the opaque badge chips) and orb B to bottom −8% /
left 70% (behind the opaque panel and proof strip, clear of the scroll
cue). Re-probed: mobile green line 3.64:1 → 4.73:1, scroll cue
3.30:1 → 5.03:1.

**Verification (Tue 8 Dec ~01:20 PKT):**
- `npm run build` passes (tsc + vite; main chunk 445.96 kB, Agents
  chunk 1,135.55 kB lazy; pre-existing chunk-size warning).
- **All 23 tests pass, 0 fail** — run with the documented runner
  `node --test src/lib/forecast.test.ts src/lib/agents/agents.test.ts`
  (forecast 10/10 + agent 13/13). Note: `npm test` does not exist (no
  test script in package.json) and `npx vitest run` is the WRONG runner
  for these files — they are `node:test` files; vitest 5.1.2 reports
  "No test suite found" on both files and fails 1 agent test
  (needs-key) because vitest loads the placeholder `.env` (see below).
  The documented `node --test` runner is the one that counts.
- Served the production build locally (vite preview,
  http://localhost:4173/), screenshotted with Firefox/Playwright
  (playwright-core + ms-playwright Firefox 159) at desktop 1440px and
  mobile 390px, full page with a scroll-through to fire the reveals,
  and read every slice with my own eyes: confident hero with the bento
  panel and proof strip, vivid field, icon-led cards, full 16-row
  board with filled cover bars, agent cards, CTA band, footer — no
  overlap, no clipped headline descenders, no horizontal overflow
  (desktop scrollW == clientW == 1440; mobile 390 == 390). Page height
  8211px desktop / 12803px mobile.
- Mid-entrance check (450ms after the headline mounts): headline lines
  genuinely mid-flight (translateY 87 / 67 / 158px) — the staggered
  mask reveal runs. Reduced-motion check
  (`reducedMotion: "reduce"` context): 0 stuck elements — every reveal
  and counter lands on its final state, animations off.
- Tooling note: the first probe/screenshot attempts failed because the
  scripts called `chromium.launch({ executablePath: <firefox> })` —
  Firefox ignores Chromium's CDP flags and never connects, so launch
  timed out after 180s. Fixed by using `firefox.launch()` from
  playwright-core. Also, `waitUntil: "networkidle"` times out here
  (Google Fonts hangs); use `domcontentloaded` + `waitForSelector("h1")`.
- Flaws found and fixed: (1) mobile orb contrast failures above
  (3.64:1 / 3.30:1 → all pass). (2) Hero entrance started too late
  (headline blank for ~0.5s) — delays tightened, re-shot, re-verified.
- Pre-existing state worth knowing (NOT caused by this pass): `.env`
  (dated 7 Dec 20:10) holds a non-empty placeholder value that is NOT
  a real key (no `AIza` string anywhere in `dist/`), but
  `hasGeminiKey()` returns true for any non-empty string — so the
  Agents section in these screenshots shows "Run the agent crew" /
  "Not run yet" instead of the needs-key banner from the 7 Dec shots.
  The real key (parallel task) will replace the placeholder; no agent
  run was attempted here. `.gitignore` exists and covers `.env`, but
  the project is still NOT a git repo (`git rev-parse` fails) — the
  push step still needs `git init` + remote
  `Sharjeelsarwar-ai2/medsupply-intel` first.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/polish-8-dec-desktop.png` and `polish-8-dec-mobile.png` (re-shot 20:16 after the delay tightening; the mid-entrance frame is at `/tmp/shot/mid-entrance-desktop.png`, reduced-motion at `/tmp/shot/reduced-motion-desktop.png`).
- Honest judgement: at first glance it now reads as a premium,
  alive, professional landing page — the hero entrance is confident,
  the aurora drift and parallax give the background life without ever
  sitting behind data, and the reveals land one section at a time.
  The aurora is deliberately subtle in a still frame (28–42s drift);
  its life shows in motion, not in a screenshot. Two pre-existing
  unevennesses remain, unchanged by this pass: the Buy-now "Order now"
  / due-date label wraps to a second line on some rows, and the Agents
  section has ~170px of solid field between its footnote and the CTA
  band.
- Still not done: real agent run verification (awaits the real key),
  push, deploy, LinkedIn post — all still to come.


## Real agent run — VERIFIED 8 Dec 2026 (~02:00–02:30 PKT)

Tested in Playwright Firefox against the production build on
http://localhost:4173/ (fresh build from the current .env). The key in
`.env` is the real one Sharjeel sent 7 Dec (starts "AQ.", NOT "AIza" —
the "AIza" check was wrong; the only test is a real API call, and it
passes). `.env` is ignored by `.gitignore` and is NOT committed.

### Environment quirk (sandbox only, not an app bug)
- Direct browser calls to generativelanguage.googleapis.com fail with a
  CORS network error in this sandbox: the egress proxy does TLS
  interception and Playwright's fresh Firefox profile does not trust the
  proxy CA (`SEC_ERROR_UNKNOWN_ISSUER` on a direct probe). Fix for the
  test browser only: launch with the env egress proxy
  (`hatch-egress-proxy:3128`, `bypass: localhost,127.0.0.1`) AND
  `ignoreHTTPSErrors: true`. Shell curl works without it (system CA
  bundle). On Sharjeel's real Chrome / the deployed site, direct calls
  work as before (same as Khoon-e-Hayat).
- Script bug found in the test harness: `page.waitForFunction(fn, opts)`
  treats the 2nd arg as `arg`, not options — the 30s default timeout
  fired instead of 300s. Correct form: `waitForFunction(fn, undefined,
  { timeout, polling })`. Test script: `/tmp/shot/agent-run2.mjs`
  (takes an optional `desktop`/`mobile` arg).

### Bug 1 — model retired (found by the real run, fixed)
- First real run: every agent failed honestly with
  `[GoogleGenerativeAI Error]: Error fetching from .../models/gemini-2.5-flash:generateContent:
  [404] This model models/gemini-2.5-flash is no longer available to new
  users. Please update your code to use models/gemini-3.5-flash-lite...`
  The key itself is VALID (no 401/400 API_KEY_INVALID) — the model name
  was the problem.
- Fix: `GEMINI_MODEL` in `src/lib/agents/gemini.ts` changed
  `gemini-2.5-flash` → `gemini-3.5-flash-lite` (Google's own
  recommendation; same model Khoon-e-Hayat uses). Dummy model in the
  construction test updated to match. Rebuilt + tests re-run (below).

### Bug 2 — agents guessed wrong ids (found by the real run, fixed)
- Second real run: all 4 agents RAN with real traces, but Matcher and
  Purchase reported "not in the demo dataset" for everything. Cause:
  the task prompts gave only human names ("Amoxicillin 250mg at Toba
  Tek Singh DHQ Hospital") and the model invented ids
  ("amoxicillin-250mg", "toba-tek-singh-dhq", "paracetamol-500mg",
  "oral-rehydration-salts", "insulin-soluble", "ciprofloxacin-500mg")
  that match nothing — tools do exact id lookup, so every call returned
  `{"found": false}`. Coordinator happened to guess some right ids and
  was correct; Matcher wrongly said Gojra had no transfer.
- Fix (two layers, no faking):
  1. `src/lib/agents/crew.ts`: `matcherTask`, `purchaseTask`,
     `coordinatorTask` now include the exact `FACILITY_LIST` /
     `MEDICINE_LIST` (id + name), same as `intakeTask` already did.
  2. `src/lib/agents/logic.ts`: new `resolveFacilityId` /
     `resolveMedicineId` — accept an id, a full name, a dose-suffixed
     form ("paracetamol-500mg"), initials ("ors"), or a unique name
     prefix ("toba-tek-singh-dhq" → "toba-dhq"); return the canonical
     seed id or null. Applied at the entry of `forecastLookup`,
     `searchSurplus`, `rankTransfers`, `draftOrder`, `draftEscalation`.
     Numbers still come from the forecast — this only fixes addressing.
  3. Two new tests in `src/lib/agents/agents.test.ts` cover the
     resolvers (incl. the exact guesses the LLM made) and the tools
     accepting guessed ids. Test total is now 25 (was 23).

### Final real run (after both fixes) — all four agents correct
Desktop 1440px and mobile 390px, each run separately with a 75s gap
between them (see rate limit below). No console errors on desktop.
- Intake: RAN. Tool calls `forecast_lookup {gojra-phc, amoxicillin}` →
  `{"found":false}` (correct — Gojra stocks no amoxicillin) and
  `surplus_search {amoxicillin}` → `[]`. Honest UNDERSTOOD /
  COULD NOT PARSE: Gojra PHC, amoxicillin, urgency High, no surplus at
  Faisalabad. Correct.
- Matcher: RAN with exact ids (`toba-dhq/amoxicillin`,
  `samundri-rhc/ors`, `gojra-phc/paracetamol`). Toba amoxicillin: no
  options. Samundri ORS: no options (2.57 days, 540 needed). Gojra
  paracetamol: **675 units at Faisalabad DHQ Hospital, ≈48.4 km,
  batch PCM-2388, expires in 45 days, covered: true** — matches the
  deterministic forecast exactly. Correct.
- Purchase: RAN, all 5 real orders with maths shown, supplier none:
  amoxicillin 462u / 21 days / order-by 2026-11-30; ORS 540u / 18 days /
  2026-12-05; paracetamol 675u / 19 days / 2026-12-06; insulin 100u /
  20 days / 2026-12-08; ciprofloxacin 34u / 21 days / 2026-12-18.
  Correct.
- Coordinator: RAN. Escalated amoxicillin (Toba) and ORS (Samundri) —
  2× `escalated: true` — and did NOT escalate Gojra paracetamol
  (transfer exists). Correct.
- Mobile: all 4 agents RAN; one transient `http-503` from
  generativelanguage.googleapis.com mid-run, retried successfully.
- Free-tier rate limit (real, not a bug): gemini-3.5-flash-lite free
  tier allows 15 requests/minute; running desktop + mobile back to
  back hit `429 ... Quota exceeded ... limit: 15 ... Please retry in
  ~34s` on the earlier mobile run (Intake + Matcher failed then).
  Spacing the runs 75s apart avoids it. Judges/demo runs should not
  hammer "Run the agent crew" repeatedly within a minute.
- No key leakage: `grep -c "AQ."` = 0 in all captured trace files.

### Build / tests (after both fixes)
- `npm run build` passes (pre-existing chunk-size warning only; Agents
  chunk ~1,136 kB lazy).
- `node --test src/lib/forecast.test.ts src/lib/agents/agents.test.ts`:
  **25 tests, 25 pass, 0 fail** (10 forecast + 15 agent, incl. 2 new
  resolver tests).

### Screenshots (real agent output visible)
- `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/agent-run-8-dec-desktop.png` (1440px, full page)
- `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/agent-run-8-dec-mobile.png` (390px, full page)
- Both read and verified: all four agent cards show real traces —
  tool calls, tool results, reasoning, answers. Mobile stacks cleanly,
  no overflow or overlap.

### Push — VERIFIED LANDED 8 Dec 2026 (~02:45 PKT)
- Repo: https://github.com/Sharjeelsarwar-ai2/medsupply-intel (public)
- Snapshot commit on GitHub: `3888656775831aafb63c611e5c9ef43b0e747d2e`
  ("MedSupply Intel: PromptWars x TCU medicine-supply intelligence",
  branch `main`, 42 files).
- Route: plain `git push` FAILED — the sandbox has no GitHub
  credentials (`fatal: could not read Username for
  'https://github.com'`, `gh` not logged in). Pushed instead via the
  GitHub connector snapshot (`github push-files`, MCP `push_files`),
  following `references/snapshot-push.md`. The local git commit
  `126102b` (43 files, incl. hero.png) was NOT pushed by git — its
  content matches the snapshot except hero.png (below).
- First attempt failed on repo initialization ("failed to initialize
  repository: failed to get initial commit ... 409 Git Repository is
  empty") — the provider's init created the "Initial commit"
  `cee442a1` (empty README.md, by Sharjeel, 7 Dec 20:38 UTC) but the
  snapshot write raced it. Re-checked: head was `cee442a1`, the 3
  sampled paths were absent remotely, no divergence — retried, and the
  snapshot landed on top. The empty README.md remains (unselected).
- Verified on GitHub after the push: 2 commits (`38886567` snapshot,
  `cee442a1` initial); STATUS.md, package.json,
  src/lib/agents/gemini.ts (contains `gemini-3.5-flash-lite`), and
  src/lib/agents/crew.ts all present; `.env` confirmed ABSENT
  (get_file_contents → "does not exist").
- hero.png NOT on GitHub: the connector snapshot is UTF-8 text only
  and rejects binary files. `src/assets/hero.png` (13 KB) is also
  unreferenced — nothing in src/ imports it, and the build/preview run
  without it. It IS in the local git commit `126102b`, so a future
  plain-git push from a machine with credentials will add it.
  The `.env` stays local only (still needed for the Vercel deploy).
- Sync record:
  `~/workspace/promptwars-medsupply.muse-github-snapshot-sync.json`
  (commit `38886567…`, 42 paths).
- NOTE — local git history vs GitHub history differ: the local repo's
  root commit is `126102b`; GitHub's history is `cee442a1` (initial)
  + `38886567` (snapshot). A later plain `git push` from this checkout
  will NOT fast-forward; clone fresh from GitHub (or force-push, only
  with Sharjeel's say-so) instead of assuming the local branch is
  ahead.
- Still to do: Vercel deploy (dashboard import; add
  `VITE_GEMINI_API_KEY` as an env var BEFORE the first build),
  LinkedIn post, PromptWars submission (deadline Thu 10 Dec 16:30
  PKT; attempt 2 in reserve).

## Firestore database + live openFDA panel — 8 Dec 2026 (~03:00–04:00 PKT)

Sharjeel's call: "I want real data" — Pakistani if available, else USA
or other. Two things landed in one pass. The agent crew model
(gemini-3.5-flash-lite), the Gemini key, the UI polish, and the forecast
numbers are untouched.

### Part 1 — Firestore (the database)

- **Firebase project: NOT CREATED YET — blocked, needs the browser.**
  As a subagent I cannot drive the Firebase console (no live-browser
  access), and there is no firebase/gcloud CLI or service credential
  in this sandbox. Everything below is built and ready for the
  project; creation itself needs a browser-capable agent (or Sharjeel)
  in the console under sharjeelsarwa12@gmail.com: create a NEW project
  for MedSupply Intel only (never reuse Khoon-e-Hayat), enable
  Firestore (production mode), register a Web app, paste its config
  into the local `.env` as VITE_FIREBASE_* (names are in
  `.env.example`), then run `node scripts/seed-firestore.mjs` once
  and set the rules to `firestore.rules`. Until then the app runs on
  the built-in sample data — the board renders identically.
- **Code (done, tested):** `firebase@13.5.2` installed (client SDK).
  New `src/lib/firebase-config.ts` reads VITE_FIREBASE_* (null when
  unconfigured). New `src/lib/data-source.ts`: one dataset store —
  `getDataset()` / `setDataset()` / `resetDataset()` /
  `datasetSource()` — plus `loadDataset()`, which dynamically imports
  the Firebase SDK (separate lazy chunk, verified in the build: the
  Firestore SDK is NOT in the first-paint main chunk) and loads the
  `facilities` / `medicines` / `stock` collections with an 8s timeout.
  Validation is all-or-nothing: a bad row, a wrong type, or a stock
  row pointing at an unknown facility/medicine rejects the whole load
  and the app falls back to the seed — never a half-valid board.
  `src/lib/forecast.ts` needed no change (it already takes stock
  arrays). `src/lib/agents/logic.ts` and `crew.ts` now read the loaded
  dataset (agent task id-lists are built at run time from the loaded
  data); `facilityName`/`medicineName` in the board components read
  the loaded dataset too. `App.tsx` loads the dataset on mount and
  shows the source in the board header: "Built-in sample rows" now,
  "Stored in Firestore · sample rows" once Firestore loads. The rows
  in Firestore are the SAME seeded sample rows until a facility enters
  real stock, so the DEMO — SAMPLE DATA labelling stays correct.
- **Seed + rules (ready, not yet run):** `scripts/seed-firestore.mjs`
  uploads the exact seed (8 facilities, 12 medicines, 16 stock rows),
  idempotent, with a `--dry-run` mode. It currently exits honestly:
  "Missing Firebase config in .env" (no project yet — expected).
  `firestore.rules` is READ-ONLY from the client (public read, no
  client writes); `firebase.json` points at it. End state after
  seeding MUST be these locked rules — open rules only for the one
  seed run, then immediately back to read-only.
- **Env:** `.env.example` lists the six VITE_FIREBASE_* names (no
  values). The real config goes in the local `.env` (never committed)
  and in the Vercel dashboard BEFORE the first deploy build, alongside
  VITE_GEMINI_API_KEY.

### Part 2 — Live openFDA panel (real data)

- New section `src/components/OpenFdaPanel.tsx` (after Agents, before
  the CTA), fed by `src/lib/openfda.ts`: one fetch per page load
  (cached) of `https://api.fda.gov/drug/shortages.json?search=status:"Current"&limit=100`
  — free, no key. Shows 10 rows: generic name, company, therapeutic
  category, CURRENT pill, update date. Labelled unmistakably:
  "LIVE — REAL DATA" badge + "Source: U.S. Food & Drug Administration,
  via openFDA · Data last updated {date}" + footer "Showing 10 of N
  current U.S. listings · Fetched live from openFDA at page load ·
  openFDA data is not validated for clinical use." The seeded board
  keeps its DEMO — SAMPLE DATA labelling; the two are never confused.
  On fetch failure the panel shows "Live shortages could not be
  loaded" — never fake rows. Honest limit, stated in the panel copy:
  U.S. national listings only — no facility stock, no Pakistan data.
- **Verified live, 8 Dec 2026 (~03:40 PKT):** total current listings
  **1,116** (1,597 across all statuses), `last_updated` **4 Dec 2026**.
  Rows seen in the browser match the API response exactly, in order:
  Etomidate Injection (Mylan Institutional), Sodium Acetate Injection
  (Hospira), Methylprednisolone Acetate Injection (Sagent),
  Furosemide Oral Solution (Hikma). Same rows on desktop and mobile.

### Verification (8 Dec 2026, ~03:40 PKT)
- `npm run build` passes (main 455 kB; Agents 1,136 kB lazy;
  Firebase SDK in its own lazy chunk, fetched only when configured).
- **33 tests, 33 pass, 0 fail** (`node --test` on all four test
  files: forecast 10 + agent 15 + data-source 5 + openFDA 3). The
  data-source tests prove the seed fallback when unconfigured, the
  validation rejections, and that the logic functions read a swapped
  dataset; the openFDA tests use a canned sample response (no network).
- Served the production build locally, screenshotted with
  Firefox/Playwright at desktop 1440px and mobile 390px, read both
  with my own eyes: board numbers unchanged (3 critical, Gojra
  paracetamol 675 units from Faisalabad ≈48 km, "Built-in sample
  rows" in the counts bar), openFDA panel with real rows, no overlap,
  no broken layout, no horizontal overflow (desktop 1440 == 1440;
  mobile 390 == 390), 0 console errors, 0 HTTP ≥ 400 on both.
- Fallback verified by construction: no Firebase config exists in
  this environment, so both screenshots ARE the fallback path — the
  board renders the full 16 rows from the seed. Live-Firestore load
  still awaits the project creation above; re-verify the board against
  live Firestore once seeded.
- No agent re-runs in this pass (Gemini free tier 15 req/min) — the
  Agents section shows "Not run yet", as in the polish screenshots.
- Screenshots: `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/firestore-openfda-8-dec-desktop.png` and `firestore-openfda-8-dec-mobile.png`.
- **Push — VERIFIED LANDED 8 Dec 2026 (~04:00 PKT):** snapshot commit
  `a05d04c74c9c01266cf58a24098e06c2832e7186` on `main`
  ("MedSupply Intel: Firestore database layer + live openFDA
  real-data panel", 51 files), on top of `38886567`. Pre-push sync
  check was clean (all 11 modified paths matched the 38886567 sync
  base, all 9 new paths absent remotely); branch head re-checked
  after the push. Verified on GitHub: all 7 new files present
  (data-source.ts, firebase-config.ts, openfda.ts, OpenFdaPanel.tsx,
  both new test files, firestore.rules, firebase.json,
  scripts/seed-firestore.mjs), remote package.json contains
  `"firebase": "^13.4.0"`, `.env` confirmed ABSENT. `src/assets/hero.png`
  (13 KB, unreferenced binary) again excluded — the snapshot route is
  text-only; it stays local (in local git commit 126102b) for a future
  plain-git push. Sync record updated with the new commit + 51 paths.
- Still to do: Firebase project creation + seed + rules lockdown (see
  above); Vercel deploy (dashboard import; add VITE_GEMINI_API_KEY +
  VITE_FIREBASE_* BEFORE the first build); LinkedIn post; PromptWars
  submission (deadline Thu 10 Dec 16:30 PKT; attempt 2 in reserve).

## Animated intro — rolling pill that splits (Tue 8 Dec 2026, ~04:00–04:30 PKT)

Sharjeel's ask: "add animated intro when the link opens, like a rolling
pill or medsupply logo rolls and then splits in half and app opens."
Local prep only — no push yet at the time of writing this section; the
agent crew, Gemini key, `.env`, forecast numbers, board, openFDA panel
and all copy are untouched.

**What it is:** on first page load a full-screen overlay (light green
field `#dcefb9`, parrot/deep glow blobs, green family only) covers the
app. A two-tone capsule pill — deep green `#276a18` left half, parrot
green `#4a9624` right half, the white lucide Cross straddling the seam —
rolls in from the left, rotating as it travels, settles in the centre
(ground shadow fades in, `MEDSUPPLY INTEL` wordmark fades in below),
then SPLITS: the two halves slide apart left/right and fade, the
overlay fades with them, and the app is revealed underneath. Total
**1,450 ms** — roll 800 ms, settle 200 ms, split 450 ms. The app,
Firestore load and openFDA fetch all run UNDERNEATH the intro (the
overlay is purely visual, mounted first in `App.tsx`, and unmounts
after the split); the intro never delays data or first paint.

**Files:** new `src/lib/intro.ts` (timing constants + `shouldShowIntro()`),
new `src/components/Intro.tsx` (phase machine roll → settle → split →
gone; `data-testid="intro-overlay"`, `data-phase` attribute), new
`src/lib/intro.test.ts` (3 tests). `src/App.tsx`: `<Intro />` added
first inside the root div — the only change to existing code. Uses the
shared motion tokens (`src/components/motion.tsx`): one ease
`[0.65, 0, 0.35, 1]`, 0.5–0.8s, no bounce/spin gimmicks. Scroll is
locked while the intro is up, restored on exit.

**Skip / reduced motion / once-only:** click or tap anywhere skips
instantly; Escape or Enter skips too; a visible "Skip intro" button
(autoFocus) sits bottom-centre. `prefers-reduced-motion` → NO intro at
all, app appears immediately. Plays once per page load only; never
re-triggers on scroll, navigation or re-render; nothing blocks "Run the
agent crew" or any other interaction after it exits (the overlay
unmounts).

**Flaw found by own-eyes verification, fixed in this pass:** v1 started
the pill a full viewport away (`innerWidth/2 + 140`). With the shared
ease-in-out it spent ~60% of the roll off-screen and only rushed in at
the end — the video frames showed an empty green field, then the pill
suddenly centred. The roll did not read. Fixed: the pill's centre now
starts 60px inside the left edge (mostly visible from the first frame)
and rolls to the centre; rotation is whole turns only
(`Math.round(distance / 226)`, 3 turns desktop / 1 turn mobile) so it
always lands upright. Total timing unchanged at 1,450 ms.

**Verification (Tue 8 Dec ~04:30 PKT, Playwright Firefox, production
build on http://localhost:4173/):**
- `npm run build` passes; **36 tests pass, 0 fail** (33 existing + 3 new
  intro tests: timing constants, reduced-motion suppression, skip).
- Click-skip: overlay gone after click, body overflow restored.
  Reduced-motion (`reducedMotion: "reduce"`): no overlay element, hero
  opacity 1, no stuck element. No horizontal overflow on either
  viewport (desktop scrollW == clientW == 1440; mobile 390 == 390),
  hero visible after exit, 0 console errors.
- Frames read with my own eyes, desktop 1440px + mobile 390px:
  mid-roll (desktop: pill diagonal mid-screen, rotating; mobile: pill
  entering from the left edge), mid-split (desktop AND mobile: the two
  halves clearly separated with a gap, each carrying half of the white
  Cross, hero bleeding through the fading overlay), after (hero + board
  clean, no overlay residue). The split is the real mechanism, not a
  fade — the Cross visibly splits in two.
- Honest caveats from the verification: (1) The sandbox video's first
  ~2s is a blank white loading screen — Google Fonts fetches slowly
  through the sandbox egress proxy; on a real connection the fonts
  load fast and the intro starts at once. The intro itself runs its
  full 1,450 ms once mounted. (2) The headless screencast delivers
  frames coarsely, so the 0.45s split falls between video frames on
  desktop — the desktop mid-split frame is a close-up clip of the pill
  region taken phase-driven (see below); the mobile mid-split frame is
  a crop of the video frame (its bottom half was a white recording
  artefact, cropped away). (3) The desktop "roll" stills taken
  phase-driven landed at settle, not mid-roll (the page is busy during
  load, so the phase wait resolves late) — the mid-roll frames come
  from the video instead. (4) The overlay-lifetime number printed by
  the video script (333 ms desktop) is a measurement artefact: the
  waitForSelector resolves late on the busy page, so the clock starts
  after most of the intro has already run. The video frames and the
  phase machine (800 + 200 + 450 ms) are the ground truth: 1,450 ms.
- Screenshots + recording:
  `~/workspace/goals/promptwars-medicine-supply-platform-submission/files/intro-8-dec-desktop-roll.png`,
  `intro-8-dec-desktop-split.png` (pill-region close-up, mid-split),
  `intro-8-dec-desktop-after.png`,
  `intro-8-dec-desktop-reveal.png` (full-screen late-split reveal,
  wordmark ghosting out),
  `intro-8-dec-mobile-roll.png`, `intro-8-dec-mobile-split.png`
  (cropped video frame, halves separated),
  `intro-8-dec-mobile-after.png`, `intro-8-dec-recording.webm`
  (desktop, 6.04s — includes the slow font-load preamble above) and
  `intro-8-dec-recording-mobile.webm` (mobile, 3.84s).
- Still to do: push (below); Vercel deploy; LinkedIn post; PromptWars
  submission (deadline Thu 10 Dec 16:30 PKT; attempt 2 in reserve).
