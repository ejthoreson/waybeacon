# M3: read-only investigation of live federal data sources

This is a living ExecPlan governed by `PLANS.md`. It serves master-plan milestone M3 (`plans/MASTER_PLAN.md`). Authorized by the owner on 2026-12-13 in *investigation only* mode on branch `investigating-m3`. No scraping scripts or code changes belong in M3.

## Purpose and context

Verify real-world access patterns, schemas, rate limits, auth requirements, and address-privacy constraints for WayBeacon's four federal sources (HRSA FQHCs, SAMHSA Treatment Locator, HUD CoC/YHDP Youth Housing, and ACL Centers for Independent Living) **before** writing `pipeline/` collectors in M4. This prevents building brittle scrapers against non-existent CSV links or fabricating confidential shelter street addresses.

## Progress

- [x] (2026-12-13) Audited HRSA Data Warehouse (`data.hrsa.gov`) bulk downloads, API, and Esri/ArcGIS mapping services.
- [x] (2026-12-13) Audited SAMHSA `findtreatment.gov/locator/listing` public OpenAPI parameters (`sType`, `stateCode`, `limitType`) and JSON facility fields.
- [x] (2026-12-13) Audited HUD Exchange CoC / YHDP contact directories and HUD eGIS Open Data (`hudgis-hud.opendata.arcgis.com`) plus shelter address-confidentiality rules.
- [x] (2026-12-13) Audited ACL (`acl.gov` / `agid.acl.gov`) and ILRU (`ilru.org`) Centers for Independent Living directory formats.
- [x] (2026-12-13) Updated `docs/DATA-PIPELINE.md` with verified M4 source contracts and fallback seed strategy; stopped for owner M3 sign-off and M4 go-ahead.

## Surprises & Discoveries

- Observation (HRSA FQHCs): `data.hrsa.gov/data/download` generates dynamic ZIP packages rather than permanent static CSV URLs; programmatic access uses either the free token-registered Web Services API (`data.hrsa.gov/tools/web-services`) or HRSA's public Esri/ArcGIS REST feature layers backing `data.hrsa.gov/data/mapping`. Evidence: M3 web audit of HRSA Data Warehouse docs (2026-12-13).
- Observation (SAMHSA): `https://findtreatment.gov/locator/listing` is a public OpenAPI endpoint requiring **no API key**, supporting `stateCode` (2-letter state), `sType` (`mh`, `sa`, `both`, `otp`), and `limitType=2` (state boundary constraint) with structured JSON facility objects. Evidence: M3 audit of `findtreatment.gov` docs (2026-12-13).
- Observation (HUD CoC / YHDP): HUD Exchange provides no flat public CSV of walk-in youth shelter beds; CoC boundaries live on `hudgis-hud.opendata.arcgis.com` and YHDP awards/contacts live on `hudexchange.info/programs/yhdp/`. Youth and DV shelters routinely withhold street addresses for resident safety. Evidence: M3 audit of HUD Exchange & eGIS docs (2026-12-13).
- Observation (ACL CILs): Neither `acl.gov` nor `ilru.org` provides a direct national CSV/JSON download of CIL locations. `ilru.org` publishes structured state-by-state HTML directory pages with address, phone, and website; `agid.acl.gov` holds aggregate PPR metrics. Evidence: M3 audit of ACL & ILRU docs (2026-12-13).

## Decision Log

- 2026-12-13, agent (proposal for M4, awaiting owner approval): Use a **hybrid deterministic pipeline** in M4 so `python3 pipeline/build_graph.py` always succeeds cleanly offline or in weekly CI at $0/month:
  1. **Offline-first deterministic compilation:** `pipeline/fixtures/base_programs.json` + `pipeline/fixtures/state_coordinates.json` guarantee all 51 shards (50 states + DC) have verified state Chafee/ETV, Medicaid-to-26, HUD CoC Coordinated Entry (`address_confidential: true`), and ACL CIL baseline records even if an upstream government portal changes URLs or blocks CI IPs.
  2. **Pluggable live collectors (`--live` flag, opt-in):** Polite async `httpx` harvesters (≥ 2s delay, `WayBeaconBot/1.0` User-Agent, respecting HTTP 429/403 without circumvention) for SAMHSA (`findtreatment.gov/locator/listing`), HRSA (ArcGIS Feature Service / local downloaded HRSA CSV import), HUD eGIS/CoC metadata, and ILRU state CIL pages—strictly validating every record through Pydantic before merging into the 51 state shards.
  Rationale: Prevents broken builds when federal sites change HTML or rate-limit GitHub Actions runners while keeping real-world live ingestion cleanly modular.

## Outcomes & Retrospective

M3 accepted by owner on 2026-12-13 and committed on `investigating-m3` alongside the sleek UI redesign, scope cleanup, immediate crisis panel, and live URL checker (`19/19 OK`).

Current work mode: closed

Next action: none; M4 continues in `plans/archive/04-m4-data-pipeline.md` and `plans/MASTER_PLAN.md`.

## Plan of work and concrete steps

- S1: Audit HRSA, SAMHSA, HUD CoC/YHDP, and ACL/ILRU access mechanisms (completed 2026-12-13 via read-only public documentation inspection).
- S2: Record exact verified endpoints, auth constraints, confidential-address handling, and hybrid offline+live architecture in `docs/DATA-PIPELINE.md` (completed 2026-12-13).
- S3: Run `python3 tools/check_repo.py` and `python3 -m unittest discover -s tests`, and stop for owner M3 sign-off.

## Validation and acceptance

M3 is complete when all four federal sources have verified access paths (zero guessed static CSV links), confidential shelter handling is explicit, `docs/DATA-PIPELINE.md` reflects the findings, and from repository root:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests

pass.

## Idempotence and recovery

Investigation-only documentation edits on `investigating-m3`; zero code or external state mutated.

## Artifacts and notes

- Updated source strategy: `docs/DATA-PIPELINE.md`.
- Safety & address redaction rules: `docs/SAFETY-PRIVACY.md`.
- Master plan: `plans/MASTER_PLAN.md`.

## Interfaces and dependencies

Read-only public documentation lookup only; no external files downloaded, no API tokens registered, no packages installed.

## Revision notes

- 2026-12-13: M3 investigation plan created and completed on `investigating-m3`; findings recorded in `docs/DATA-PIPELINE.md`, awaiting owner M3 acceptance and M4 go-ahead.
