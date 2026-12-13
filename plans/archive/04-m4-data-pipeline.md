# M4: Python data pipeline, Pydantic schemas, polite collectors, and 51-shard spatial graph compiler

This is a living ExecPlan governed by `PLANS.md`. It serves master-plan milestone M4 (`plans/MASTER_PLAN.md`). Authorized by the owner on 2026-12-13 on branch `implementing-m4` (token-conservative batched execution per D4).

## Purpose and context

After M4 is complete, running `.venv/bin/python pipeline/build_graph.py` locally compiles all **51 static state JSON shards** (50 US states + DC) into `waybeacon-client/public/data/{STATE}.json`, rebuilds `waybeacon-client/public/data/states_index.json` with accurate counts and byte sizes, and outputs ArangoDB-ready JSONL graph files (`pipeline/exports/arango_nodes.jsonl`, `pipeline/exports/arango_edges.jsonl`). All 51 shards are generated locally on disk—never dumped into LLM output.

## Progress

- [x] (2026-12-13) Owner accepted M3 + UI/crisis/URL fixes and authorized M4 implementation.
- [x] (2026-12-13) S1: Created `.venv` and installed `pipeline/requirements.txt` (`pydantic`, `httpx`, `scipy`, `beautifulsoup4`) and `requirements-dev.txt` (`pytest`, `ruff`, `mypy`).
- [x] (2026-12-13) S2: Built `pipeline/schemas.py` (with confidential shelter street-number guard), `pipeline/fixtures/state_coordinates.json` (51 jurisdictions), `pipeline/fixtures/base_programs.json`, polite `pipeline/collectors/`, and `pipeline/build_graph.py` (`scipy.spatial.KDTree` + Haversine 3.0-mile edges + dual shard/ArangoDB JSONL outputs).
- [x] (2026-12-13) S3: Ran `.venv/bin/python pipeline/build_graph.py` locally: compiled all 51 shards (255 nodes, 496 edges), rebuilt `states_index.json`, exported `arango_nodes.jsonl`/`arango_edges.jsonl`, and updated `TriageSteps.ts` + `TriageWizard.tsx` to reflect full 51-jurisdiction coverage.
- [x] (2026-12-13) S4: All checks pass (`pytest` 4/4, `ruff` 17 files clean, `mypy` 17 files clean, `tools/check_urls.py` 23/23 HTTP 200 across all 51 shards, `tools/check_repo.py`, 9/9 Python tests, frontend `typecheck`/`lint`/8/8 `vitest` + `axe-core`/Workbox 85 precached entries 942.17 KiB). Waiting for owner M4 acceptance and commit approval.

## Surprises & Discoveries

- Observation (2026-12-13): M3 confirmed SAMHSA's `findtreatment.gov/locator/listing` needs no API key, while HRSA bulk ZIPs, HUD CoC/YHDP, and ILRU CIL directories vary in structure. Default offline deterministic build + opt-in `--live` collectors ensures 100% reliable local and CI builds.

## Decision Log

- 2026-12-13, owner: Approved committing M3 + UI/crisis/URL updates and authorized moving forward into M4.
- 2026-12-13, agent (routine and reversible): Enforce confidential shelter address safety directly inside Pydantic `ResourceNode` validation (rejecting street numbers when `address_confidential=True`) so neither fixtures nor live collectors can ever leak a shelter street address.

## Outcomes & Retrospective

M4 accepted by owner on 2026-12-13 and committed on `implementing-m4`. All 51 state shards (255 nodes, 496 edges), `states_index.json`, and ArangoDB JSONL exports passed `pytest` (4/4), `ruff`/`mypy` (17 files clean), live URL check (`23/23` HTTP 200), frontend/WCAG/Workbox build (85 entries, 942.17 KiB), `check_repo.py`, and 9/9 Python tests.

Current work mode: closed

Next action: none; M5 continues from `plans/MASTER_PLAN.md` once authorized by the owner.

## Plan of work and concrete steps

- **S1 — Python `.venv`:** Create `.venv` and install `pipeline/requirements.txt` (`pydantic`, `httpx`, `scipy`, `beautifulsoup4`) and `requirements-dev.txt` (`pytest`, `ruff`, `mypy`).
- **S2 — Pipeline & collectors:** Author `pipeline/schemas.py`, `pipeline/fixtures/state_coordinates.json`, `pipeline/fixtures/base_programs.json`, `pipeline/collectors/{common,samhsa_treatment,fqhc_hrsa,hud_youth_housing,acl_centers_independent_living}.py`, and `pipeline/build_graph.py`.
- **S3 — Compile 51 shards locally:** Run `.venv/bin/python pipeline/build_graph.py` to generate all 51 state shards in `waybeacon-client/public/data/`, `states_index.json`, and `pipeline/exports/arango_{nodes,edges}.jsonl`. Update `TriageSteps.ts` labels.
- **S4 — Verification:** Run `.venv/bin/pytest pipeline/tests`, `.venv/bin/ruff format --check tools tests pipeline`, `.venv/bin/ruff check tools tests pipeline`, `.venv/bin/mypy tools tests pipeline`, `python3 tools/check_urls.py`, `python3 tools/check_repo.py`, `python3 -m unittest discover -s tests`, and frontend `typecheck`/`lint`/`test`/`build`.

## Validation and acceptance

All 51 state shards exist in `waybeacon-client/public/data/`, pass Pydantic validation via `pytest`, pass live URL verification (`tools/check_urls.py`), pass `ruff`/`mypy`/`check_repo.py`, and `waybeacon-client/` builds cleanly with Workbox PWA precaching.

## Idempotence and recovery

Running `.venv/bin/python pipeline/build_graph.py` is fully deterministic and idempotent; deleting generated JSON shards and re-running restores identical outputs.

## Artifacts and notes

- Pipeline spec: `docs/DATA-PIPELINE.md`.
- Safety rules: `docs/SAFETY-PRIVACY.md`.
- Quality commands: `docs/QUALITY.md`.

## Interfaces and dependencies

Python 3.14 in `.venv` (`pydantic`, `httpx`, `scipy`, `beautifulsoup4`, `pytest`, `ruff`, `mypy`).

## Revision notes

- 2026-12-13: M4 working plan created upon owner go-ahead.
