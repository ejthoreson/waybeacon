# Build WayBeacon: offline-first zero-knowledge survival navigation PWA

This is a living ExecPlan governed by `PLANS.md`. It is the single source of truth for WayBeacon's milestones (M1–M6) and overall project state. No deployment, commit, or live external scraping is authorized without explicit owner approval.

## Purpose and context

WayBeacon is a trauma-informed, zero-knowledge progressive web application (PWA) and pre-compiled static local resource graph for youth aging out of foster care, disabled/neurodivergent young adults seeking autonomy, and housing-unstable teens. It operates with zero accounts, zero tracking, full offline functionality via Workbox service-worker caching, and $0/month static hosting.

Core terms:
- *State shard*: a pre-compiled static JSON file (`waybeacon-client/public/data/{STATE}.json`) containing validated `ResourceNode` entries and 3-mile proximity `ResourceEdge` links for one US state or DC.
- *Community Anchor Cluster*: a group of verified local services within ~3.0 miles (Haversine straight-line distance, labeled honestly as same-area proximity rather than guaranteed pedestrian walkability).
- *Transition Packet*: a local-only interactive checklist (`localStorage`) covering vital documents, healthcare autonomy, and education/cash stipends, with chrome-free Print/PDF export.
- *Quick Exit / Clear My Info*: a 1-click button that clears `localStorage`, `sessionStorage`, and user-state cache, then redirects via `window.location.replace("https://weather.gov")` (honestly scoped per `docs/SAFETY-PRIVACY.md`).

Domain rules live in single-source docs: `docs/SAFETY-PRIVACY.md`, `docs/DESIGN-UX.md`, `docs/DATA-PIPELINE.md`, `docs/QUALITY.md`, `docs/REFERENCES.md`.

## Progress

- [x] (2026-12-13) Concept validation, competitive/data research, brand selection (`WayBeacon` + 7×7 Soft logo in `assets/brand/`), agentic guidance bootstrap (`AGENTS.md`, `CLAUDE.md`, `PLANS.md`, `docs/*`, `tools/check_repo.py`, `tests/test_repo.py`), and M1 working plan drafted (`plans/archive/01-m1-frontend-core.md`).
- [x] (2026-12-13) M1: Frontend core scaffolded and verified in `waybeacon-client/` (Warm Daylight + Calm Mode, AccessibilityBar, QuickExit, CrisisBanner, 3-step TriageWizard, ResourceGraphView + 3 mock shards, TransitionPacket + PrintView; 5/5 Vitest tests, 0 warnings); owner-accepted and committed on `implementing-m1` (`plans/archive/01-m1-frontend-core.md`).
- [x] (2026-12-13) M2: Offline PWA configured (`vite-plugin-pwa` Workbox `GenerateSW`, 37 precached entries / 536.58 KiB, self-hosted `@fontsource` fonts with zero external CDN requests, `OfflineBadge`, `capacitor.config.ts`, 0 `axe-core` WCAG violations, `vite preview` verified); owner-accepted and committed on `implementing-m2` (`plans/archive/02-m2-offline-pwa.md`).
- [x] (2026-12-13) M3: Read-only audit of HRSA, SAMHSA, HUD CoC/YHDP, and ACL/ILRU access contracts completed and documented in `docs/DATA-PIPELINE.md`; UI sleek calm-tech redesign, scope cleanup, immediate 1-tap crisis panel, and `tools/check_urls.py` (19/19 HTTP 200) completed and committed on `investigating-m3` (`plans/archive/03-m3-federal-data-audit.md`).
- [x] (2026-12-13) M4: Python data pipeline (`pipeline/` in `.venv`) implemented with Pydantic v2 schemas (confidential-address guard), polite federal collectors, KD-Tree/Haversine 3-mile `build_graph.py` compiling all 51 state shards (255 nodes, 496 edges) + `states_index.json` + ArangoDB JSONL exports; 23/23 live URLs HTTP 200, Workbox 85 precache entries (942.17 KiB), `pytest`/`ruff`/`mypy`/frontend/WCAG all green; owner-accepted and committed on `implementing-m4` (`plans/archive/04-m4-data-pipeline.md`).
- [x] (2026-12-14) M5: Weekly CI/CD automation (`.github/workflows/update_data.yml`), Cloudflare Pages HTTP security/privacy headers (`waybeacon-client/public/_headers` enforced by `tools/check_repo.py`), and full CI/offline/Quick Exit/URL verification completed; owner-accepted and committed on `implementing-m5` (`plans/archive/05-m5-cicd-verification.md`).
- [x] (2026-12-14) M6: Nationwide enrichment across all 51 states (**30,197 verified local connections**, **75,178 proximity edges** from live HRSA/SAMHSA/HUD CoC/ACL ILRU), large-shard PWA & UI search/pagination optimization, `updates@waybeacon.org` footer, and `docs/DEPLOYMENT.md` Cloudflare Pages `.org` launch guide; owner-accepted, committed on `implementing-m6`, and merged into `main` (`plans/archive/06-m6-nationwide-data-and-launch.md`).

## Surprises & Discoveries

- Observation (2026-12-13, web research): `OpenLantern` collides with an existing GitHub offline mutual-aid hub (`nfurfaro/open-lantern`), and `Lantern` collides with the VPN `getlantern/lantern`. Resolved by renaming to conflict-free `WayBeacon`.
- Observation (2026-12-13, web research): Competitive review across FosterClub, Think of Us, iFoster, findhelp.org, 211, Shelter App, One Degree, WIN App, myPlan, and Bright Sky confirmed no mainstream app combines DV-grade zero-knowledge Quick Exit, true offline state-sharded static navigation, neurodivergent Calm/Easy-Read UX, and foster/disability transition checklists.
- Observation (2026-12-13, web research): Federal open-data quality varies sharply—HRSA (FQHCs) and SAMHSA (`findtreatment.gov/locator/listing`) provide structured facility endpoints/datasets, whereas HUD CoC/PIT and ACL CIL datasets on Data.gov are largely grant/aggregate reports and youth/DV shelters intentionally withhold street addresses. Folded into `docs/SAFETY-PRIVACY.md` (`address_confidential`) and `docs/DATA-PIPELINE.md` (explicit M3 live-source investigation before M4 scrapers).
- Observation (2026-12-13, local environment check): Workspace has Python 3.14.4, Node v22.23.3, npm 10.9.9, and Pillow (`PIL`). Git is not yet initialized in `/home/erik/OpenLatern`.

## Decision Log

- 2026-12-13, owner: Clarified strict audience scope—WayBeacon is focused on disabled/neurodivergent young adults, youth aging out of foster care, and housing-unstable teens; removed all LGBTQ+ / sexual-orientation filters, tags, and entries from the app, mock shards, and docs. Also requested upgrading the M1/M2 UI from clunky stacked boxes to a sleek, modern calm-tech aesthetic matching the deep-pine & terracotta WayBeacon 7×7 logo while keeping the 1-click flow and neurodivergent Calm Mode.
- 2026-12-13, owner: Selected unique project name **WayBeacon** (dropping hidden/disguised naming in favor of a clear, calm, psychology-aligned name) and finalized the **7×7 Soft Warm Terracotta** logo (`assets/brand/waybeacon-logo.svg`, `assets/brand/waybeacon-logo.png`: 7×7-pointed terracotta stars + terracotta outer arcs on matte Deep Heritage Pine `#15352B`, low-glare and neurodivergent-friendly). Alternatives rejected: `OpenLantern` (naming conflict), disguised nature/candle names, bright alabaster icon background (too glaring).
- 2026-12-13, owner: Requested adapting the KOTOR modding agentic guidance structure (`AGENTS.md`, `PLANS.md`, single-source `docs/`, `tools/check_repo.py` + `tests/`) for WayBeacon, incorporating real-world safety and federal data findings.
- 2026-12-13, agent (routine and reversible; owner may overrule): Kept original reference files (`OpenLantern Prompt.docx`, `Agentic-guidance-kotor-modding/`, `Agentic-guidance-kotor-modding.zip`) untouched and excluded via `.gitignore`; placed WayBeacon guidance at workspace root so Claude Code and other agents discover `AGENTS.md` automatically.
- 2026-12-13, agent (proposal, awaiting owner confirmation in M1): Split the original 2-milestone spec into 6 gated milestones (M1–M6) so M3 explicitly verifies real federal API/directory schemas before M4 writes live scrapers, and M2 isolates Workbox offline + Lighthouse ≥ 98 verification cleanly.

## Outcomes & Retrospective

All milestones M1–M6 are complete, verified, accepted, archived (`plans/archive/01-m1-frontend-core.md` through `plans/archive/06-m6-nationwide-data-and-launch.md`), and merged onto `main`. WayBeacon ships with 30,197 verified nationwide local connections across all 51 state shards, full offline PWA support, weekly $0/month GitHub Actions automation, Cloudflare Pages security headers, and `docs/DEPLOYMENT.md`.

Current work mode: documentation edit only (M1–M6 complete on `main`; ready for owner-directed GitHub push and Cloudflare Pages `.org` deployment).

Next action: Owner follows `docs/DEPLOYMENT.md` to push `main` to GitHub, connect Cloudflare Pages ($0/month), register a `.org` domain, and enable free `updates@waybeacon.org` email forwarding whenever ready.

## Plan of work and concrete steps

- **M1 — Frontend core & mock shards (`plans/archive/01-m1-frontend-core.md`):** Scaffold React 18 + Vite + TypeScript + Tailwind in `waybeacon-client/`. Build Warm Daylight & Calm Mode themes, persistent `AccessibilityBar` (Calm Mode, Text Stepper, Easy-Read, `speechSynthesis` Read Aloud, Quick Exit/Clear My Info), dockable crisis banner with `tel:` links, 3-step `TriageWizard` (max 3 choices/screen + plain-English definitions), `ResourceGraphView` (Haversine distance, 3-mile same-area clusters, rural fallback links), `TransitionPacket` (`localStorage` + print CSS), and mock shards `OH.json`, `CA.json`, `TX.json` + `states_index.json`. Acceptance: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, and `python3 tools/check_repo.py` all pass with zero warnings.
- **M2 — Offline PWA & mobile readiness:** Generate `icon-192.png`, `icon-512.png`, and `favicon.svg` from `assets/brand/waybeacon-logo.svg`. Configure `vite-plugin-pwa` (Workbox `GenerateSW`) to precache UI chrome, `states_index.json`, and loaded state shards; add `manifest.json` and Capacitor-ready config. Acceptance: simulated network disconnect in DevTools keeps triage, selected state graph, and Transition Packet fully operable; Lighthouse accessibility score ≥ 98.
- **M3 — Real-world federal data investigation (read-only):** With owner approval per external host, inspect live endpoints/bulk files for HRSA FQHCs, SAMHSA `findtreatment.gov`, HUD CoC/YHDP Coordinated Entry, and ACL CIL directories. Record exact schemas, rate limits, license/ToS terms, token needs, and shelter address-redaction handling in `docs/DATA-PIPELINE.md`. Acceptance: verified source plan with zero guessed URLs or fabricated street addresses.
- **M4 — Python data pipeline & 51-shard compiler:** Scaffold `pipeline/` inside `.venv` with `requirements.txt`, `schemas.py` (Pydantic v2), polite rate-limited collectors (`collectors/`), `fixtures/base_programs.json` + `state_coordinates.json`, and `build_graph.py` generating all 51 state shards in `waybeacon-client/public/data/`, `states_index.json`, and ArangoDB JSONL exports. Acceptance: `python3 pipeline/build_graph.py` completes cleanly, `pytest` validates all 51 shards and address-redaction rules, `ruff` + `mypy` pass.
- **M5 — Weekly CI/CD & end-to-end verification:** Add `.github/workflows/update_data.yml` (weekly Sunday `03:00 UTC`), verify full repo/frontend/pipeline checks, and run an end-to-end offline + Quick Exit wipe test checklist. Acceptance: CI workflow validated, all automated checks pass, Quick Exit clears storage and replaces history cleanly.
- **M6 — Deployment readiness & launch (owner-authorized):** Configure $0/month static deployment (Cloudflare Pages or Vercel), verify security headers (CSP, no-referrer, permissions-policy), and obtain explicit owner approval before any push or live publish.

## Validation and acceptance

At every stopping point from repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests

Plus the frontend (`waybeacon-client/`) and pipeline (`pipeline/`) checks in `docs/QUALITY.md` once those directories exist.

## Idempotence and recovery

All work stays local until the owner approves initializing Git, committing, or deploying. Original reference files are untouched and ignored via `.gitignore`. Any failed milestone can be reverted cleanly once Git is initialized without affecting brand assets or planning history.

## Artifacts and notes

- Brand assets: `assets/brand/waybeacon-logo.svg`, `assets/brand/waybeacon-logo.png`.
- Domain docs: `docs/SAFETY-PRIVACY.md`, `docs/DESIGN-UX.md`, `docs/DATA-PIPELINE.md`, `docs/QUALITY.md`, `docs/REFERENCES.md`, `docs/LOG.md`.
- Active working plan: none (M1–M6 all archived in `plans/archive/`).
- Launch guide: `docs/DEPLOYMENT.md`.
- Repo checks: `tools/check_repo.py`, `tests/test_repo.py`.

## Interfaces and dependencies

Linux workspace with Python 3.14.4 (`.venv` for pipeline/dev tools), Node v22.23.3, npm 10.9.9, and Git (to be initialized with owner approval). Zero runtime cloud services or paid APIs; $0.00/month recurring operational cost cap.

## Revision notes

- 2026-12-13: M4 accepted and committed on `implementing-m4` (`plans/archive/04-m4-data-pipeline.md`); awaiting owner go-ahead for M5.
- 2026-12-14: M5 accepted and committed on `implementing-m5` (`plans/archive/05-m5-cicd-verification.md`, Cloudflare Pages selected by owner); awaiting M6 scope confirmation.
- 2026-12-14: M6 accepted, archived (`plans/archive/06-m6-nationwide-data-and-launch.md`), committed on `implementing-m6`, and merged into `main` (30,197 verified nationwide connections + `docs/DEPLOYMENT.md`).
