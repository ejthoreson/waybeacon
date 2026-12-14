# M5 — Weekly CI/CD automation, security headers & end-to-end verification

This is the active working ExecPlan for Milestone 5 of WayBeacon, governed by `PLANS.md` and `plans/MASTER_PLAN.md`.

## Purpose and context

Automate WayBeacon's weekly static shard compilation and full repository verification at $0/month via GitHub Actions (zero LLM calls, zero paid infrastructure), harden HTTP security and privacy headers for Cloudflare Pages (`.org` nonprofit static hosting), and run an end-to-end verification pass covering offline PWA precaching, Quick Exit storage wipe, schema integrity, and live external URL reachability.

## Progress

- [x] (2026-12-14) Created feature branch `implementing-m5` and drafted `plans/archive/05-m5-cicd-verification.md`.
- [x] (2026-12-14) S1: Created `.github/workflows/update_data.yml` (read-only `verify` job on PRs/pushes + `weekly-refresh` job Sundays `03:00 UTC` and `workflow_dispatch`; YAML validated).
- [x] (2026-12-14) S2: Added Cloudflare Pages security headers in `waybeacon-client/public/_headers` and enforced mandatory directives in `tools/check_repo.py` + `tests/test_repo.py`.
- [x] (2026-12-14) S3: Ran full CI parity verification — repo hygiene, 10/10 `unittest`, `ruff`/`mypy` (17 files clean), deterministic `build_graph.py` (51 shards, 255 nodes, 496 edges), 4/4 `pytest`, 23/23 live HTTP 200 URLs, frontend `typecheck`/`lint`/8/8 `vitest` (Quick Exit wipe, offline badge, confidential shelter hiding, 1-tap crisis, 0 `axe-core` WCAG violations), and `vite build` (85 Workbox precache entries, 942.17 KiB; `dist/sw.js`, `dist/manifest.webmanifest`, `dist/_headers` emitted).

## Surprises & Discoveries

- Observation (2026-12-14): Vite automatically copies `waybeacon-client/public/_headers` into `waybeacon-client/dist/_headers`, which Cloudflare Pages serves natively with zero runtime compute or plugin dependencies.

## Decision Log

- 2026-12-14, owner: Selected **Cloudflare Pages** (unlimited free bandwidth, nonprofit/public-use allowed on free tier, native `.org` custom domain support, zero forced tracking) over Vercel Hobby tier for M5 security headers and M6 static hosting.
- 2026-12-14, agent (routine and reversible): Split `.github/workflows/update_data.yml` into two least-privilege jobs — `verify` (`contents: read`, runs on PRs and pushes) and `weekly-refresh` (`contents: write`, runs only on weekly `schedule` and manual `workflow_dispatch` on `main`) — so pull requests never hold repository write permissions.

## Outcomes & Retrospective

All M5 deliverables (S1–S3) are complete, verified, accepted by the owner, and committed on branch `implementing-m5`.

Current work mode: closed (M5 accepted & archived).

Next action: Confirm M6 scope (Cloudflare Pages `.org` launch checklist, safe feedback channel, and optional live nationwide facility enrichment).

## Plan of work and concrete steps

1. **S1 — Weekly CI/CD workflow (`.github/workflows/update_data.yml`):**
   - Trigger on `schedule` (`0 3 * * 0`, Sundays 03:00 UTC), `workflow_dispatch` (with opt-in `run_live_collectors` boolean, default `false`), `pull_request`, and `push` to `main`.
   - Run all repo, Python pipeline, URL liveness (`--allow-bot-403`), and frontend/PWA build & WCAG checks.
   - On `schedule` or `workflow_dispatch` on `main`, commit and push changes under `waybeacon-client/public/data/` and `pipeline/exports/` only if validation passes and files actually changed.
2. **S2 — Cloudflare Pages security headers & automated guard:**
   - Create `waybeacon-client/public/_headers` with strict CSP (`default-src 'self'`, `connect-src 'self'`, `font-src 'self'`, `form-action 'none'`, `frame-ancestors 'none'`), `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy` disabling geolocation/camera/mic/ad-topics, and cache rules for `/sw.js` and `/data/*`.
   - Remove `.github/` and `.github/workflows/update_data.yml` from `PLANNED_PATHS` in `tools/check_repo.py`, add automated header checks to `check_privacy_guard`, and add matching unit tests in `tests/test_repo.py`.
3. **S3 — End-to-end verification:**
   - Validate `.github/workflows/update_data.yml` YAML structure locally.
   - Run every check in `docs/QUALITY.md`, verify `waybeacon-client/dist/_headers`, `dist/sw.js`, and `dist/manifest.webmanifest` are emitted cleanly, and confirm Quick Exit + offline/WCAG tests pass.

## Validation and acceptance

From repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests
    .venv/bin/ruff format --check tools tests pipeline
    .venv/bin/ruff check tools tests pipeline
    .venv/bin/mypy tools tests pipeline
    .venv/bin/python pipeline/build_graph.py
    .venv/bin/pytest pipeline/tests -v
    python3 tools/check_urls.py
    npm --prefix waybeacon-client run typecheck
    npm --prefix waybeacon-client run lint
    npm --prefix waybeacon-client run test
    npm --prefix waybeacon-client run build

## Idempotence and recovery

All M5 edits stay local on `implementing-m5` until owner acceptance and commit approval. No push, deploy, or live GitHub Actions trigger occurs without owner action.

## Artifacts and notes

- CI workflow: `.github/workflows/update_data.yml`
- Cloudflare Pages headers: `waybeacon-client/public/_headers`
- Repo checks: `tools/check_repo.py`, `tests/test_repo.py`
- Quality docs: `docs/QUALITY.md`

## Interfaces and dependencies

GitHub Actions `ubuntu-latest` free tier (Python 3.12 + Node 22) and Cloudflare Pages native `_headers` format. Zero new third-party dependencies, zero paid services, zero runtime LLM/AI calls.

## Revision notes

- 2026-12-14: Initial M5 plan drafted after owner selected Cloudflare Pages and authorized M5.
