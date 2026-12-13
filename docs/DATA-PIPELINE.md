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
  - `tags`: list of strings (e.g., `"foster_youth"`, `"disability"`, `"lgbtq_affirming"`, `"youth_14_26"`, `"coordinated_entry"`)
  - `source_name`, `source_verified_iso`: provenance metadata for weekly auditability
- **`ResourceEdge`:**
  - `source_id`, `target_id`
  - `relationship_type`: `"co_located" | "referral_partner" | "within_nearby_cluster"` (straight-line proximity; never promise verified pedestrian walkability)
  - `distance_miles`: optional float
- **`StateGraphShard`:**
  - `state` (2-letter code), `last_updated_iso`, `nodes: ResourceNode[]`, `edges: ResourceEdge[]`

## Real-world federal source strategy (findings from 2026-12-13 research)

Every collector uses polite scraping/API habits (`httpx` async, ≥ 2-second rate-limiting delay, custom `User-Agent: WayBeaconBot/1.0`, zero circumvention of auth/bot walls). Live endpoints and access terms are verified in **M3** before building automated collectors in **M4**:

| Source | Collector | Real-World Access Reality | Pipeline Strategy |
| :--- | :--- | :--- | :--- |
| **HRSA FQHCs** | `pipeline/collectors/fqhc_hrsa.py` | Structured service-delivery site data exists via HRSA Data Warehouse bulk downloads (CSV/GeoJSON) and API (`GetHealthCentersByArea`, requires free token). | Prefer HRSA's public bulk open-data download (no secret token required in public CI) or token-gated API if approved in M3. |
| **SAMHSA Treatment** | `pipeline/collectors/samhsa_treatment.py` | Public OpenAPI contract at `https://findtreatment.gov/locator/listing` returning structured JSON facility listings with sliding-fee flags. | Query politely by state/region in M4; filter for free/sliding-scale youth/behavioral clinics. |
| **HUD CoC / Youth Housing** | `pipeline/collectors/hud_youth_housing.py` | HUD PIT / CoC open datasets on HUD Exchange and Data.gov are largely **grant/aggregate reports**, not street-level walk-in bed directories, and youth/DV shelters often withhold addresses. | Extract verified CoC / YHDP **Coordinated Entry** intake contacts and verified youth housing grantees; mark confidential shelters `address_confidential: true` rather than fabricating street addresses. |
| **ACL Centers for Independent Living (CIL)** | `pipeline/collectors/acl_centers_independent_living.py` | Data.gov PPR files are aggregate performance reports; consumer-facing CIL rosters live in ACL/ILRU public directories. | Verify the cleanest public authoritative CIL directory feed in M3 before writing the parser in M4; combine with curated `pipeline/fixtures/base_programs.json` (state Chafee/ETV, Medicaid-to-26, and HCBS waiver portals). |

## Spatial clustering & honest distance framing

- `pipeline/build_graph.py` validates every record through Pydantic, drops records with invalid/missing coordinates, groups by 2-letter state code, and builds a spatial KD-Tree (`scipy.spatial.KDTree` / Haversine) linking nodes within **3.0 miles** (`within_nearby_cluster`).
- Because straight-line Haversine distance cannot account for highways, rivers, or sidewalks, the UI labels bundled groups honestly as **"Community Anchor Cluster — Within ~3 miles (same area)"**, never promising guaranteed walkability.
- Dual output:
  1. Static shards: `waybeacon-client/public/data/{STATE}.json` (51 files) + `states_index.json`.
  2. Research graph exports: `pipeline/exports/arango_nodes.jsonl` and `pipeline/exports/arango_edges.jsonl`.
