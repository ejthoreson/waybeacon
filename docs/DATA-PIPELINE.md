# Data pipeline, schemas and real-world source strategy

Read this before modifying mock shards, Pydantic schemas, federal harvesters, or the spatial graph compiler (`pipeline/`).

## Shard & token-economy rules

- Never generate all 51 regional JSON shards (50 states + DC) inside an LLM response.
- Hand-authored / LLM-generated data files are strictly limited to:
  1. `waybeacon-client/public/data/states_index.json` (compact lookup of states, centroids, counts, and shard sizes).
  2. Three realistic mock shards—`OH.json`, `CA.json`, `TX.json`—to prove schema compliance and frontend interoperability in M1–M2.
  3. The deterministic local compiler `pipeline/build_graph.py`.
- All 51 production shards are generated locally on disk by running `python3 pipeline/build_graph.py` from verified raw/seed datasets or approved API collectors.

## Graph data contract (`pipeline/schemas.py` & `waybeacon-client/src/types/graph.ts`)

Both Python (Pydantic v2) and TypeScript must stay in lockstep on these models:

- **`ResourceNode`:**
  - `id`: unique slug (`{state}_{source}_{id}`)
  - `name`: string
  - `category`: `"housing" | "medical" | "mental_health" | "legal_rights" | "food"`
  - `organization_type`: `"federal" | "state_agency" | "fqhc" | "nonprofit"`
  - `description_plain`: 5th-grade reading level plain-English summary
  - `easy_read_bullets`: optional list of 2–4 short plain-English bullets for Easy-Read Mode
  - `address`: street address or `"Confidential — Call for intake location"` when `address_confidential` is true
  - `address_confidential`: bool (default `false`; protects youth/DV shelters whose street addresses are withheld)
  - `city`, `state` (2-letter uppercase), `zip_code`
  - `latitude`, `longitude`: validated WGS84 floats (for confidential locations, use ZIP/city centroid)
  - `phone`: dialable phone string for `tel:` links
  - `website`: optional HTTPS URL
  - `free_or_low_cost`: bool (default `true`)
  - `no_id_required`: bool (default `false`)
  - `no_fixed_address_allowed`: bool (default `true`)
  - `tags`: list of strings (e.g., `"foster_youth"`, `"disability"`, `"housing_unstable"`, `"youth_14_26"`, `"coordinated_entry"`)
  - `source_name`, `source_verified_iso`: provenance metadata for weekly auditability
- **`ResourceEdge`:**
  - `source_id`, `target_id`
  - `relationship_type`: `"co_located" | "referral_partner" | "within_nearby_cluster"` (straight-line proximity; never promise verified pedestrian walkability)
  - `distance_miles`: optional float
- **`StateGraphShard`:**
  - `state` (2-letter code), `last_updated_iso`, `nodes: ResourceNode[]`, `edges: ResourceEdge[]`

## Real-world federal source strategy (verified in M3, 2026-12-13)

Every collector uses polite scraping/API habits (`httpx` async, ≥ 2-second rate-limiting delay, custom `User-Agent: WayBeaconBot/1.0`, stopping cleanly on HTTP 403/429 without circumvention). Because federal portals vary in bulk-download stability, `pipeline/build_graph.py` runs deterministically from verified `pipeline/fixtures/base_programs.json` + `pipeline/fixtures/state_coordinates.json` by default, and merges live collector outputs when invoked with `--live` (or from local official CSV exports):

| Source | Collector | Verified M3 Access Reality | M4 Pipeline Strategy |
| :--- | :--- | :--- | :--- |
| **SAMHSA Treatment** | `pipeline/collectors/samhsa_treatment.py` | **Public OpenAPI, no API key required:** `GET https://findtreatment.gov/locator/listing` with `stateCode={STATE}`, `sType=mh\|both`, and `limitType=2` returns structured JSON facilities. | Direct polite `httpx` JSON fetch per state; filter for free/sliding-scale youth & behavioral health clinics. |
| **HRSA FQHCs** | `pipeline/collectors/fqhc_hrsa.py` | `data.hrsa.gov/data/download` uses dynamic ZIP downloads (no static CSV URL); programmatic options are HRSA's public Esri/ArcGIS REST feature services (`data.hrsa.gov/data/mapping`) or token-registered Web Services (`data.hrsa.gov/tools/web-services`). | Support polite Esri/ArcGIS Feature Service queries plus local HRSA CSV import (`--hrsa-csv`), falling back to verified baseline fixtures if offline. |
| **HUD CoC / Youth Housing** | `pipeline/collectors/hud_youth_housing.py` | No flat public CSV of walk-in youth shelter beds; CoC GIS boundaries live on `hudgis-hud.opendata.arcgis.com` and YHDP awards/contacts on `hudexchange.info/programs/yhdp/`. Youth/DV shelters withhold street addresses for safety. | Emit verified CoC / YHDP **Coordinated Entry** intake contacts from `base_programs.json` + eGIS centroids; always mark confidential shelters `address_confidential: true` (never fabricate street addresses). |
| **ACL Centers for Independent Living (CIL)** | `pipeline/collectors/acl_centers_independent_living.py` | No static CSV/JSON download on `acl.gov` or `ilru.org` (`agid.acl.gov` holds aggregate PPR reports); `ilru.org` publishes consistent state-by-state HTML CIL directories. | Polite HTML parser for ILRU state pages (≥ 2s delay, respecting `robots.txt`) merged with verified baseline CIL & state Chafee/ETV/HCBS entries in `pipeline/fixtures/base_programs.json`. |

## Spatial clustering & honest distance framing

- `pipeline/build_graph.py` validates every record through Pydantic, drops records with invalid/missing coordinates, groups by 2-letter state code, and builds a spatial KD-Tree (`scipy.spatial.KDTree` / Haversine) linking nodes within **3.0 miles** (`within_nearby_cluster`).
- Because straight-line Haversine distance cannot account for highways, rivers, or sidewalks, the UI labels bundled groups honestly as **"Community Anchor Cluster — Within ~3 miles (same area)"**, never promising guaranteed walkability.
- Dual output:
  1. Static shards: `waybeacon-client/public/data/{STATE}.json` (51 files) + `states_index.json`.
  2. Research graph exports: `pipeline/exports/arango_nodes.jsonl` and `pipeline/exports/arango_edges.jsonl`.
