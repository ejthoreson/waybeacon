# M6 — Nationwide verified resource enrichment & Cloudflare Pages `.org` launch readiness

This is the active working ExecPlan for Milestone 6 of WayBeacon, governed by `PLANS.md` and `plans/MASTER_PLAN.md`.

## Purpose and context

Upgrade WayBeacon's 51 state shards from baseline anchor hubs (255 entries) to the full nationwide set of verified federal and disability-autonomy local facilities (HRSA FQHCs, SAMHSA behavioral health clinics, HUD Continuums of Care, and ACL/ILRU Centers for Independent Living — tens of thousands of real local connections), optimize PWA on-demand state caching and UI search/pagination for large shards, add a safety-scoped `.org` resource-update email link, and prepare a step-by-step Cloudflare Pages `.org` launch guide.

## Progress

- [x] (2026-12-14) Created branch `implementing-m6` and probed all 4 live federal/public open data sources (`data.hrsa.gov` CSV, `findtreatment.gov/locator/exportsAsJson/v2`, HUD ArcGIS CoC `FeatureServer`, `ilru.org/cil-directory/{state}`).
- [x] (2026-12-14) S1: Upgraded all 4 nationwide collectors and `pipeline/build_graph.py`; compiled all 51 nationwide shards live (**30,197 verified connections** and **75,178 3-mile proximity edges**: 17,976 HRSA FQHCs, 12,093 SAMHSA mental health clinics, 381 HUD CoCs, 652 ACL/ILRU CILs, plus curated/state anchors).
- [x] (2026-12-14) S2: Optimized `waybeacon-client` for large shards (on-demand Workbox state caching in `vite.config.ts` — 548.92 KiB initial precache, city/clinic/ZIP search + category filter pills + 24-per-page calm pagination in `ResourceGraphView.tsx`, and `updates@waybeacon.org` footer in `App.tsx` per owner copy preference).
- [x] (2026-12-14) S3: Upgraded `tools/check_urls.py` for concurrent checks, wrote `docs/DEPLOYMENT.md`, updated `docs/DATA-PIPELINE.md`, and verified all repo, Python, URL (23/23 HTTP 200), WCAG/Vitest (9/9), and PWA build checks.

## Surprises & Discoveries

- Observation (2026-12-14, live probe): `https://findtreatment.gov/locator/listing` returns HTML (`text/html`), whereas SAMHSA's live JSON endpoint is `https://findtreatment.gov/locator/exportsAsJson/v2` (`13,534` mental health facilities nationwide, paginated `pageSize=500`, 28 pages).
- Observation (2026-12-14, live probe): HRSA's official bulk CSV streams directly at `https://data.hrsa.gov/DataDownload/DD_Files/Health_Center_Service_Delivery_and_LookAlike_Sites.csv` (HTTP 200 with `Accept: */*`).
- Observation (2026-12-14, live probe): HUD's official ArcGIS FeatureServer (`Continuum_of_Care_Grantee_Areas`) returns all 387 official CoCs with WGS84 centroids (`returnCentroid=true&outSR=4326`), keeping youth/shelter intake records `address_confidential: true`.
- Observation (2026-12-14, live probe): ILRU's live state CIL directory URL is `https://www.ilru.org/cil-directory/{state_lower}` with structured `<li class="rounded-md">` cards containing `<h2>`, address, `tel:` numbers, and website.
- Observation (2026-12-14): Precaching all 51 enriched shards in Workbox `globPatterns` would force every visitor to download ~10+ MB for other states; excluding `data/[A-Z][A-Z].json` from precache while keeping `CacheFirst` runtime caching keeps first-load fast (~350 KB) and caches the user's chosen state offline immediately.

## Decision Log

- 2026-12-14, owner: Requested populating all real nationwide connections (not just ~255 anchor hubs) across all 51 states and adding a `.org` email address (`updates@waybeacon.org`) for resource updates while omitting the phrase "do not include your name or personal situation" (keeping only the broken-link / not-monitored-24/7 emergency notice).
- 2026-12-14, agent (routine and reversible): Strip social-media URLs (`facebook.com`, `instagram.com`, `x.com`, `twitter.com`, `tiktok.com`) during pipeline normalization so external links never route youth to surveillance social platforms.
- 2026-12-14, agent (routine and reversible): Cap KD-Tree proximity edges to the 6 nearest neighbors within 3.0 miles per node and serialize state shards as compact JSON so even California and Texas remain fast to load and parse on low-end mobile devices.

## Outcomes & Retrospective

All M6 deliverables (S1–S3) are complete, verified, accepted by the owner, committed on `implementing-m6`, archived, and merged cleanly into `main` with **30,197 verified nationwide local connections** across all 51 states + DC and a complete Cloudflare Pages `.org` launch guide (`docs/DEPLOYMENT.md`).

Current work mode: closed (M6 accepted, archived, and merged into `main`).

Next action: Owner follows `docs/DEPLOYMENT.md` to push `main` to GitHub and deploy WayBeacon on Cloudflare Pages ($0/month) with a `.org` domain whenever ready.

## Plan of work and concrete steps

1. **S1 — Nationwide federal/public collectors & 51-shard build:**
   - Update `pipeline/collectors/fqhc_hrsa.py` to support both direct live HRSA CSV streaming (`fetch_hrsa_live`) and local `--hrsa-csv`, filtering active US sites and stripping social URLs.
   - Update `pipeline/collectors/samhsa_treatment.py` to paginate `https://findtreatment.gov/locator/exportsAsJson/v2` (`sType=mh`, `pageSize=500`) across the entire US.
   - Update `pipeline/collectors/hud_youth_housing.py` to fetch all 387 official HUD Continuums of Care with WGS84 centroids (`address_confidential: true`).
   - Update `pipeline/collectors/acl_centers_independent_living.py` to parse live `https://www.ilru.org/cil-directory/{state}` cards cleanly and match local ZIP coordinates.
   - Update `pipeline/build_graph.py` to cap per-node proximity edges, deduplicate cleanly, emit compact state shards, and wire all 4 sources under `--live`; run `.venv/bin/python pipeline/build_graph.py --live` locally so all 51 shards contain the full nationwide dataset.
2. **S2 — Large-shard PWA & UI optimization + `.org` update footer:**
   - Update `waybeacon-client/vite.config.ts` (`globIgnores: ['data/[A-Z][A-Z].json']`) so only app chrome + `states_index.json` precache on first load while selected state shards cache on demand via Workbox `CacheFirst`.
   - Enhance `waybeacon-client/src/modules/graph/ResourceGraphView.tsx` with instant search (city, clinic name, or ZIP), category filter pills, dynamic state-shard ZIP coordinate lookup, and calm pagination (24 results at a time + "Show more") so 3,000+ node shards render instantaneously on budget phones.
   - Add a calm, privacy-respecting footer in `waybeacon-client/src/App.tsx` linking `mailto:updates@waybeacon.org` with the owner-approved notice (broken phone/closed clinic updates; not monitored 24/7 for emergencies).
3. **S3 — URL checker upgrade, launch guide & full verification:**
   - Upgrade `tools/check_urls.py` with concurrent HTTP checks for all core/frontend/fixture URLs (plus `--all-shards` for full nationwide link sweeps).
   - Write `docs/DEPLOYMENT.md` covering GitHub setup, Cloudflare `.org` domain + free Email Routing (`updates@waybeacon.org`), Cloudflare Pages \$0/month deploy, and optional nonprofit/social safety guidance.
   - Update `docs/DATA-PIPELINE.md` with verified live endpoints and run every repo, Python, URL, WCAG, and PWA check.

## Validation and acceptance

From repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests
    .venv/bin/ruff format --check tools tests pipeline
    .venv/bin/ruff check tools tests pipeline
    .venv/bin/mypy tools tests pipeline
    .venv/bin/pytest pipeline/tests -v
    python3 tools/check_urls.py
    npm --prefix waybeacon-client run typecheck
    npm --prefix waybeacon-client run lint
    npm --prefix waybeacon-client run test
    npm --prefix waybeacon-client run build

## Idempotence and recovery

All changes stay local on `implementing-m6` until owner review and approval. Nothing is pushed or deployed without explicit owner authorization.

## Artifacts and notes

- Launch guide: `docs/DEPLOYMENT.md`
- Nationwide collectors: `pipeline/collectors/fqhc_hrsa.py`, `pipeline/collectors/samhsa_treatment.py`, `pipeline/collectors/hud_youth_housing.py`, `pipeline/collectors/acl_centers_independent_living.py`
- Compiler: `pipeline/build_graph.py`
- Frontend: `waybeacon-client/vite.config.ts`, `waybeacon-client/src/modules/graph/ResourceGraphView.tsx`, `waybeacon-client/src/App.tsx`

## Interfaces and dependencies

Zero new packages or paid services. Uses existing Python `.venv` (`httpx`, `pydantic`, `scipy`, `beautifulsoup4`) and React/Vite/Workbox toolchain.

## Revision notes

- 2026-12-14: Drafted M6 plan after owner requested full nationwide local connections and safety-scoped `.org` update email.
