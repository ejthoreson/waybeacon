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

## Real-world federal source strategy (live-verified in M6, 2026-12-14)

Every collector uses polite scraping/API habits (`httpx` async, respectful pacing, custom `User-Agent`, stopping cleanly on HTTP errors without circumvention, and stripping social-media domains). `pipeline/build_graph.py` runs deterministically from verified `pipeline/fixtures/base_programs.json` + `pipeline/fixtures/state_coordinates.json` by default, and fetches all four nationwide live registries when invoked with `--live`:

| Source | Collector | Live-Verified M6 Endpoint | Nationwide Pipeline Strategy |
| :--- | :--- | :--- | :--- |
| **HRSA FQHCs** | `pipeline/collectors/fqhc_hrsa.py` | Direct official CSV stream: `https://data.hrsa.gov/DataDownload/DD_Files/Health_Center_Service_Delivery_and_LookAlike_Sites.csv` (HTTP 200 with `Accept: */*`). | Streams all active US Section 330 community health centers (~17,900+ clinics) in one request (also supports local `--hrsa-csv`). |
| **SAMHSA Treatment** | `pipeline/collectors/samhsa_treatment.py` | Public JSON API (no API key): `https://findtreatment.gov/locator/exportsAsJson/v2` (`sType=mh`, `limitType=2`, `pageSize=500`). | Politely paginates all US behavioral health clinics (~12,000+ facilities) with validated WGS84 coordinates. |
| **HUD CoC / Youth Housing** | `pipeline/collectors/hud_youth_housing.py` | Official HUD ArcGIS FeatureServer (`Continuum_of_Care_Grantee_Areas`, `returnCentroid=true&outSR=4326`, `resultRecordCount=500`). | Fetches all ~387 regional CoCs nationwide with WGS84 centroids; always enforces `address_confidential: true` (never exposes shelter street addresses). |
| **ACL Centers for Independent Living (CIL)** | `pipeline/collectors/acl_centers_independent_living.py` | Live ILRU state directory pages: `https://www.ilru.org/cil-directory/{state}` (`<li class="rounded-md">` cards). | Politely parses all ~650+ real local CIL offices across all 51 jurisdictions, geocoding via local ZIP centroids and excluding social links. |

## Spatial clustering & honest distance framing

- `pipeline/build_graph.py` validates every record through Pydantic, drops records with invalid/missing coordinates, groups by 2-letter state code, and builds a spatial KD-Tree (`scipy.spatial.KDTree` / Haversine) linking nodes within **3.0 miles** (`within_nearby_cluster`).
- Because straight-line Haversine distance cannot account for highways, rivers, or sidewalks, the UI labels bundled groups honestly as **"Community Anchor Cluster — Within ~3 miles (same area)"**, never promising guaranteed walkability.
- Dual output:
  1. Static shards: `waybeacon-client/public/data/{STATE}.json` (51 files) + `states_index.json`.
  2. Research graph exports: `pipeline/exports/arango_nodes.jsonl` and `pipeline/exports/arango_edges.jsonl`.
