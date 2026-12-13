# M1: scaffold WayBeacon frontend core, accessibility UX, triage, graph view, and packet

This is a living ExecPlan governed by `PLANS.md`. It serves master-plan milestone M1 (`plans/MASTER_PLAN.md`). Implementation is **not yet authorized**; this plan is ready for owner review and go-ahead.

## Purpose and context

After M1 is complete, running `npm run dev` or `npm run build` in `waybeacon-client/` produces a fast, accessible, zero-tracking React 18 + Vite + TypeScript + Tailwind web app branded **WayBeacon** (with the 7×7 Soft logo). A user can immediately:
- Toggle **Calm Mode** (muted sage palette + zero animations), step text size (`A-` / `100%` / `A+`), toggle **Easy-Read Mode**, listen via browser-native **Read Aloud**, or trigger 1-click **Quick Exit / Clear My Info** (`localStorage`/`sessionStorage`/cache wipe + `window.location.replace("https://weather.gov")`).
- Access always-visible crisis/trafficking hotlines with 1-tap `tel:` links.
- Walk through the 3-step **"Start Here" Guided Triage** (at most 3 tappable decision cards per screen, with plain-English definitions for HCBS Waiver, Chafee/ETV, and FQHC).
- Browse verified local services for **OH**, **CA**, and **TX** from three realistic mock JSON shards (`OH.json`, `CA.json`, `TX.json`) + `states_index.json`, with client-side Haversine distance, 3-mile **"Community Anchor Cluster — Within ~3 miles (same area)"** grouping, confidential-address handling, and rural fallback deep links (`211.org`, `findhelp.org`, `feedingamerica.org`).
- Manage their local-only **"My Transition Packet"** checklist (vital documents, healthcare autonomy, education/cash stipends) persisted in `localStorage`, with a chrome-free **Print / Save as PDF** layout.

Before starting M1 implementation, read `docs/SAFETY-PRIVACY.md`, `docs/DESIGN-UX.md`, `docs/DATA-PIPELINE.md`, and `docs/QUALITY.md`.

## Progress

- [x] (2026-12-13) M1 working plan drafted and aligned with WayBeacon branding, safety honesty rules, and real-world data schema.
- [x] (2026-12-13) D1–D4: Owner confirmed Git init (`main` / `implementing-m1`), PWA short name `WayBeacon`, M1 implementation go-ahead, and token-conservative batched execution.
- [x] (2026-12-13) S1: Scaffolded `waybeacon-client/` (Vite 6, React 18, TypeScript 5.7, Tailwind 3.4, Lucide, Vitest), configured Warm Daylight & Calm Mode tokens, and generated `favicon.svg`, `icon-192.png`, and `icon-512.png` from `assets/brand/waybeacon-logo.svg`.
- [x] (2026-12-13) S2: Built `AccessibilityBar`, `QuickExit` (`Clear My Info`), `CrisisBanner` (`tel:` links), `Navigation`, and `useUserStore` (`localStorage`-only).
- [x] (2026-12-13) S3: Built `TriageWizard` (3 steps, max 3 choices/screen, passive crisis/coercion routing, plain-English HCBS/Chafee/FQHC definitions).
- [x] (2026-12-13) S4: Created `states_index.json` and 3 mock shards (`OH.json`, `CA.json`, `TX.json`, each including a confidential-address shelter intake node); built `Haversine.ts`, `ProximityBundler.ts`, `ResourceCard.tsx`, and `ResourceGraphView.tsx` with rural fallback links.
- [x] (2026-12-13) S5: Built `TransitionPacket.tsx` + `PrintView.tsx` (`@media print` chrome-free checklist + offline document locker tips).
- [x] (2026-12-13) S6: `npm run typecheck`, `npm run lint`, `npm run test` (5/5 passed), `npm run build` (61.01 kB gzipped JS, 0 warnings), `python3 tools/check_repo.py`, and `python3 -m unittest discover -s tests` (8/8 passed) all passed. Waiting for owner M1 acceptance and commit approval.

## Surprises & Discoveries

- Observation (2026-12-13): Node v22.23.3 and npm 10.9.9 are available in the workspace, so Vite + React 18 + TypeScript scaffolding requires no runtime upgrades. Evidence: `node --version`, `npm --version`.
- Observation (2026-12-13): Original spec named `openlantern-client/`; adapted here to `waybeacon-client/` to match the finalized conflict-free `WayBeacon` brand.

## Decision Log

- 2026-12-13, owner (settled D1–D4):
  - **D1:** Approved `git init` (default branch `main`), working on branch `implementing-m1`, committing only after owner M1 sign-off.
  - **D2:** Confirmed PWA home-screen short name `WayBeacon` with the 7×7 Soft logo (`assets/brand/waybeacon-logo.svg`).
  - **D3:** Authorized entering *implementation* mode for `plans/archive/01-m1-frontend-core.md`.
  - **D4:** Keep execution token-conservative (single-threaded, batched writes, concise terminal output, no unnecessary subagents) to preserve the owner's 5-hour chat quota.

## Outcomes & Retrospective

M1 accepted by owner on 2026-12-13 and committed on `implementing-m1`. All acceptance criteria passed with zero errors or warnings (`typecheck`, `lint`, 5/5 Vitest tests, 61.01 kB gzipped production build, `check_repo.py` privacy/Git checks, 8/8 Python tests).

Current work mode: closed

Next action: none; M2 continues from `plans/archive/02-m2-offline-pwa.md` and `plans/MASTER_PLAN.md`.

## Plan of work and concrete steps

All frontend commands run from `waybeacon-client/` unless noted; repository checks run from the repository root. Process one primary module at a time and validate syntax/types before moving to the next. Cap automated fix retries at 2 attempts per failure (`docs/QUALITY.md`).

- **S1 — Frontend scaffold & design tokens:** Initialize `waybeacon-client/` with Vite + React 18 + TypeScript + Tailwind CSS + `lucide-react` + `vitest` + `@testing-library/react`. Export `favicon.svg`, `icon-192.png`, and `icon-512.png` from `assets/brand/waybeacon-logo.svg` into `waybeacon-client/public/icons/`. Configure Warm Daylight (`#FAF8F5`, `#FFFFFF`, `#1C2522`, `#1B4D3E`, `#C86D51`, `#E5E0D8`) and Calm Mode (`#EEF2EF`, `#F7F9F7`, `#3A5A50`, `#6C857B` + animation kill-switch) CSS variables and Tailwind theme. Confirm `Plus Jakarta Sans` and `Atkinson Hyperlegible` load cleanly. Verify `npm run typecheck` and `npm run build` exit 0.
- **S2 — Privacy state, AccessibilityBar, QuickExit & CrisisBanner:** Implement `src/state/useUserStore.ts` (`localStorage` only, zero network calls), `src/components/QuickExit.tsx` (`localStorage.clear()`, `sessionStorage.clear()`, cache purge, `window.location.replace("https://weather.gov")`, plus plain-language disclosure of browser-history limits), `src/components/AccessibilityBar.tsx` (z-index 100: Calm Mode toggle, A-/100%/A+ text stepper up to 130%, Easy-Read toggle, `window.speechSynthesis` Read Aloud with stop/fallback, Quick Exit), and dockable `src/components/CrisisBanner.tsx` (Trafficking 1-888-373-7888 / text 233733, 988, Runaway Safeline 1-800-786-2929, all with `tel:` URIs). Add Vitest tests verifying storage wipe and redirect call.
- **S3 — Guided TriageWizard:** Implement `src/modules/triage/TriageSteps.ts` and `TriageWizard.tsx`:
  - Step 1: Immediate physical danger check (Yes → instant crisis routing / No → proceed) + state selector (50 states + DC, noting mock coverage for OH/CA/TX in M1).
  - Step 2: Core need prioritization (select up to 2 of 3 cards: Safe Shelter & Housing, Free Medical & Mental Health Care, Aging Out / Legal Rights / Documents).
  - Step 3: Identity & life-stage filter (3 cards: Former Foster Youth 14–26, Youth with Disabilities / Neurodivergent, LGBTQ+ Youth Needing Safe Navigation).
  - Enforce ≤ 3 decision cards per screen, ≥ 44px touch targets, and inline plain-English definitions for HCBS Waiver, Chafee/ETV, and FQHC. Add unit test enforcing max 3 choices per step.
- **S4 — Mock shards & ResourceGraphView:** Author `waybeacon-client/public/data/states_index.json` and 3 realistic schema-compliant mock shards (`OH.json`, `CA.json`, `TX.json`, including at least one `address_confidential: true` shelter intake record and 3-mile cluster pairs—never generate 51 shards in LLM text). Implement `src/types/graph.ts`, `src/modules/graph/Haversine.ts`, `src/modules/graph/ProximityBundler.ts` (3.0-mile threshold, labeled *"Within ~3 miles (same area)"*), `src/components/ResourceCard.tsx` (Easy-Read bullets toggle, `tel:` links, verification/confirm-hours note), and `src/modules/graph/ResourceGraphView.tsx` (manual ZIP entry or opt-in local browser geolocation, never uploaded; pre-filtered fallback links to `211.org`, `findhelp.org`, `feedingamerica.org`). Add unit tests for Haversine accuracy and 3-mile clustering.
- **S5 — TransitionPacket & PrintView:** Implement `src/modules/packet/TransitionPacket.tsx` (Vital Documents, Health Care Autonomy, Education & Cash Stipends checkboxes in `localStorage`, plus offline-safe Document Locker tips) and `src/modules/packet/PrintView.tsx` (`@media print` rules stripping toolbar/navigation chrome into a clean black-and-white checklist).
- **S6 — Verification & handoff:** Run all checks below, visually verify desktop/mobile layouts and print preview, update `docs/LOG.md` and this plan's living sections, and stop for owner M1 acceptance before touching M2.

## Validation and acceptance

M1 is complete when all of these pass with zero errors and are recorded:

From `waybeacon-client/`:

    npm run typecheck
    npm run lint
    npm run test
    npm run build

From repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests

Observable acceptance behaviors:
- `npm run build` exits 0 with zero TypeScript or bundler warnings.
- Toggling Calm Mode switches to `#EEF2EF` / `#3A5A50` and disables transitions/animations.
- Triage screens never show more than 3 decision cards and render plain-English definitions inline.
- Selecting OH, CA, or TX loads the matching shard, computes proximity clusters labeled *"Within ~3 miles (same area)"*, hides confidential shelter street addresses, and renders `tel:` links + rural fallback URLs.
- Clicking **Clear My Info / Quick Exit** clears `localStorage` and `sessionStorage` and calls `window.location.replace("https://weather.gov")`.
- `tools/check_repo.py` confirms zero prohibited auth/analytics/remote-DB packages in `waybeacon-client/package.json` or `index.html`.

## Idempotence and recovery

`waybeacon-client/` is self-contained and can be rebuilt cleanly by deleting `waybeacon-client/dist/` or reinstalling packages via `npm ci`. No user data or external state is mutated.

## Artifacts and notes

- Brand source assets: `assets/brand/waybeacon-logo.svg`, `assets/brand/waybeacon-logo.png`.
- Rules referenced: `docs/SAFETY-PRIVACY.md`, `docs/DESIGN-UX.md`, `docs/DATA-PIPELINE.md`, `docs/QUALITY.md`.
- Master plan: `plans/MASTER_PLAN.md`.

## Interfaces and dependencies

Node v22.23.3, npm 10.9.9, React 18, Vite, TypeScript, Tailwind CSS, `lucide-react`, Vitest, and Testing Library. Zero authentication, database, or analytics SDKs.

## Revision notes

- 2026-12-13: M1 working plan drafted from `plans/PLANS_TEMPLATE.md` and `plans/MASTER_PLAN.md`.
- 2026-12-13: Owner accepted M1 and approved commit; plan closed and archived to `plans/archive/01-m1-frontend-core.md`.
