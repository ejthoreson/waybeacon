# Quality controls

## Required repository checks (run before finishing any change)

Python 3.11 or newer. From the repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests

Whenever external resource links or state shards change (and weekly in CI), also verify every external HTTPS URL responds live:

    python3 tools/check_urls.py

`tools/check_repo.py` verifies:
- `CLAUDE.md` is strictly `@AGENTS.md`.
- Every Markdown file directly in `plans/` (`MASTER_PLAN.md`, the active working plan, and `PLANS_TEMPLATE.md`) has all four living sections (`Progress`, `Surprises & Discoveries`, `Decision Log`, `Outcomes & Retrospective`) and a `Current work mode:` line inside `Outcomes & Retrospective`.
- Every backticked repository path in project Markdown starting with a known repository folder (`docs/`, `plans/`, `tools/`, `tests/`, `assets/`, `waybeacon-client/`, `pipeline/`, `.github/`) exists on disk or appears in the explicit planned-path allowlist in `tools/check_repo.py`.
- No prohibited secret, local scratch, or reference files are tracked/staged in Git (when `.git/` exists).
- **Privacy & safety guard:** If `waybeacon-client/package.json`, `waybeacon-client/index.html`, or `waybeacon-client/public/_headers` exists, rejects prohibited auth, remote-DB, or analytics/tracking dependencies and script tags (`docs/SAFETY-PRIVACY.md`) and enforces mandatory HTTP privacy/security headers (strict CSP, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `X-Content-Type-Options`, `X-Frame-Options`).

Note: Before Git is initialized, `tools/check_repo.py` prints `Git index check skipped`—this is expected.

## Frontend checks (`waybeacon-client/`, active from M1 onward)

Node 22+ and npm 10+. From `waybeacon-client/`:

    npm run typecheck
    npm run lint
    npm run test
    npm run build

Additional verification gates:
- **M1:** Zero TypeScript errors, zero build warnings, unit tests for Haversine math, 3-mile clustering, Quick Exit wipe, and Triage max-3-choice constraints pass.
- **M2:** Workbox service worker precaches app shell, `states_index.json`, and active state shard; verified under simulated browser network disconnect; Lighthouse accessibility score ≥ 98.

## Python pipeline checks (`pipeline/`, active from M4 onward)

Use an isolated virtual environment (never global `pip install`):

    python3 -m venv .venv
    .venv/bin/pip install -r pipeline/requirements.txt -r requirements-dev.txt
    .venv/bin/ruff format --check tools tests pipeline
    .venv/bin/ruff check tools tests pipeline
    .venv/bin/mypy tools tests pipeline
    .venv/bin/pytest pipeline/tests

Data-safety tests in `pipeline/tests` must verify:
- All 51 generated shards parse cleanly against `StateGraphShard`.
- Every node has valid coordinates, a non-empty `description_plain`, a valid category/organization type, and no confidential shelter address leaked into `address`.
- `states_index.json` matches all 51 generated shard files and counts.

## Failure & retry cap

If an automated build, typecheck, or test fails **twice consecutively** during implementation:
1. Halt automated retries immediately.
2. Report a concise 5-line diagnostic block: failing file, exit code, line number, exact error, and suspected cause.
3. Wait for owner direction before cycling further edits.

## Weekly CI/CD automation (active from M5 onward)

`.github/workflows/update_data.yml` runs on pull requests/pushes to `main` (read-only `verify` job) and weekly on Sundays at `03:00 UTC` plus manual `workflow_dispatch` (`weekly-refresh` job): compiles all 51 shards via `pipeline/build_graph.py`, executes `tools/check_repo.py`, `unittest`, `ruff`, `mypy`, `pytest`, `tools/check_urls.py --allow-bot-403`, and `waybeacon-client/` `typecheck`/`lint`/`test`/`build` (confirming `dist/sw.js`, `dist/manifest.webmanifest`, and `dist/_headers`), committing updated shards only when validation passes and data changed. Static HTTP security headers are maintained in `waybeacon-client/public/_headers` for Cloudflare Pages.
