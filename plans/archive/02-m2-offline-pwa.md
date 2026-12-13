# M2: offline PWA (Workbox), self-hosted offline fonts, accessibility audit, and Capacitor readiness

This is a living ExecPlan governed by `PLANS.md`. It serves master-plan milestone M2 (`plans/MASTER_PLAN.md`). Authorized by the owner on 2026-12-13 (`yes 1 and 2`) on branch `implementing-m2` with token-conservative execution (D4).

## Purpose and context

After M2 is complete, `waybeacon-client/` builds a true zero-external-network, offline-first Progressive Web App:
- `vite-plugin-pwa` (Workbox `GenerateSW`) precaches the app shell, self-hosted `Atkinson Hyperlegible` + `Plus Jakarta Sans` font files, WayBeacon icons, `states_index.json`, and state shards (`/data/*.json`) so disconnecting the network keeps triage, local resource clusters, and the Transition Packet fully functional.
- Removing Google Fonts `<link>` tags eliminates all third-party runtime network requests (closing a subtle privacy/IP leak to Google Fonts!).
- `QuickExit` preserves core offline shell precaches while wiping `localStorage`, `sessionStorage`, and user-state caches and calling `window.location.replace("https://weather.gov")`.
- An offline-status indicator lets users know when they are running from local device cache without alarming alerts.
- `capacitor.config.ts` provides a clean native Android/iOS wrapper configuration without altering web code.

## Progress

- [x] (2026-12-13) Owner accepted M1, approved commit, and authorized M2 execution.
- [x] (2026-12-13) S1: Installed `vite-plugin-pwa`, `@fontsource/atkinson-hyperlegible`, `@fontsource/plus-jakarta-sans`, and `axe-core` in `waybeacon-client/`.
- [x] (2026-12-13) S2: Configured Workbox `GenerateSW` (`globPatterns` + `CacheFirst` `/data/*.json` runtime cache + WayBeacon `maskable` manifest), bundled self-hosted `@fontsource` fonts and removed Google Fonts CDN links from `index.html`, added `OfflineBadge.tsx`, and created `waybeacon-client/capacitor.config.ts`.
- [x] (2026-12-13) S3: Added `axe-core` WCAG tests (caught & fixed a real `role="region"`-on-`<header>` ARIA issue in `AccessibilityBar.tsx`), added offline badge test, and upgraded `tools/check_repo.py` + `tests/test_repo.py` to block third-party Google Fonts URLs in `index.html`.
- [x] (2026-12-13) S4: All checks pass (`typecheck`, `lint`, 7/7 Vitest + `axe-core` tests, `vite build` + Workbox 37 precache entries / 536.58 KiB in `dist/sw.js` & `dist/manifest.webmanifest`, `check_repo.py`, 8/8 Python tests). Waiting for owner M2 acceptance and commit approval.

## Surprises & Discoveries

- Observation (2026-12-13): `axe-core` caught a genuine ARIA violation in `AccessibilityBar.tsx` (`role="region"` on `<header>`, which is already a native `banner` landmark). Removed `role="region"` and verified 0 WCAG violations across Warm Daylight and Calm Mode views.
- Observation (2026-12-13): Workbox `GenerateSW` precaches 37 entries totaling 536.58 KiB (all app code, bundled `.woff2` fonts, icons, `states_index.json`, and `OH.json`/`CA.json`/`TX.json`) with `CacheFirst` runtime caching for future `/data/*.json` state shards.

## Decision Log

- 2026-12-13, owner: Accepted M1, approved committing M1 on `implementing-m1`, and authorized M2 execution.
- 2026-12-13, agent (routine and reversible): Self-host fonts via `@fontsource/atkinson-hyperlegible` and `@fontsource/plus-jakarta-sans` instead of Google Fonts CDN, and add `vitest-axe` for automated WCAG accessibility assertions alongside `vite-plugin-pwa`. Rationale: zero third-party network calls at runtime aligns strictly with `docs/SAFETY-PRIVACY.md` and guarantees offline legibility.

## Outcomes & Retrospective

M2 accepted by owner on 2026-12-13 and committed on `implementing-m2`. All automated checks passed (0 `axe-core` WCAG violations, 7/7 Vitest tests, Workbox `dist/sw.js` with 37 precached entries / 536.58 KiB, zero third-party font/script CDN links, `vite preview` verified on `http://localhost:4173/`, `check_repo.py` and 8/8 Python tests passed).

Current work mode: closed

Next action: none; M3 continues in `plans/archive/03-m3-federal-data-audit.md` and `plans/MASTER_PLAN.md`.

## Plan of work and concrete steps

- **S1 — Dependencies:** Install `vite-plugin-pwa`, `@fontsource/atkinson-hyperlegible`, `@fontsource/plus-jakarta-sans`, and dev dependency `axe-core` in `waybeacon-client/`.
- **S2 — Workbox PWA, Offline Fonts & Capacitor:** Configure `VitePWA` in `waybeacon-client/vite.config.ts` (`registerType: 'autoUpdate'`, `globPatterns: ['**/*.{js,css,html,json,png,svg,woff,woff2}']`, runtime caching `CacheFirst` for `/data/*.json`, manifest `name: 'WayBeacon'`, `short_name: 'WayBeacon'`, `background_color: '#15352B'`, `theme_color: '#15352B'`, `maskable` 192/512 icons). Import `@fontsource/atkinson-hyperlegible` and `@fontsource/plus-jakarta-sans` in `src/main.tsx` and strip Google Fonts `<link>` tags from `index.html`. Add `src/components/OfflineBadge.tsx` (uses `navigator.onLine` + `online`/`offline` events) and `waybeacon-client/capacitor.config.ts`.
- **S3 — Accessibility & Offline Verification Tests:** Extend `waybeacon-client/src/test/waybeacon.test.tsx` with `axe-core` WCAG 2.1 AA/AAA checks across all three tabs (`Start Here`, `Local Resources`, `My Transition Packet`) in both Warm Daylight and Calm Mode, plus offline badge rendering. Add a privacy check in `tools/check_repo.py` ensuring `waybeacon-client/index.html` contains zero `fonts.googleapis.com` or external third-party runtime links.
- **S4 — Build & Verification:** Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` (confirming `dist/sw.js`, `dist/workbox-*.js`, `dist/manifest.webmanifest`, and precached `/data/*.json` + `.woff2` entries), plus `python3 tools/check_repo.py` and `python3 -m unittest discover -s tests`. Stop for owner M2 acceptance.

## Validation and acceptance

From `waybeacon-client/`:

    npm run typecheck
    npm run lint
    npm run test
    npm run build

From repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests

Observable acceptance:
- `waybeacon-client/dist/sw.js` and `waybeacon-client/dist/manifest.webmanifest` are generated and precache app chrome, `.woff2` fonts, `states_index.json`, and mock shards (`OH.json`, `CA.json`, `TX.json`).
- Zero third-party font/script URLs remain in `waybeacon-client/index.html`.
- `axe-core` reports **0 accessibility violations** across all views in both Warm Daylight and Calm Mode.

## Idempotence and recovery

All M2 work lives on branch `implementing-m2` cleanly atop the committed M1 snapshot on `implementing-m1`. Deleting `waybeacon-client/dist/` and re-running `npm run build` deterministically regenerates the service worker and manifest.

## Artifacts and notes

- Brand icons: `waybeacon-client/public/icons/icon-192.png`, `icon-512.png`, `favicon.svg`.
- Rules: `docs/SAFETY-PRIVACY.md`, `docs/DESIGN-UX.md`, `docs/QUALITY.md`.

## Interfaces and dependencies

`vite-plugin-pwa` (Workbox), `@fontsource/atkinson-hyperlegible`, `@fontsource/plus-jakarta-sans`, `axe-core`, and Capacitor config (`capacitor.config.ts`). Zero auth, analytics, or external runtime CDN dependencies.

## Revision notes

- 2026-12-13: M2 working plan created upon owner acceptance of M1 and authorization of M2.
- 2026-12-13: Owner accepted M2 and approved commit; plan closed and archived to `plans/archive/02-m2-offline-pwa.md`.
