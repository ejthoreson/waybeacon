"""Deterministic offline + live nationwide 51-shard spatial graph compiler for WayBeacon.

Run from the repository root:
    .venv/bin/python pipeline/build_graph.py          # deterministic fixture baseline
    .venv/bin/python pipeline/build_graph.py --live   # full nationwide HRSA + SAMHSA + HUD + ILRU

Compiles:
  1. All 51 static state JSON shards in waybeacon-client/public/data/{STATE}.json
  2. Master lookup index waybeacon-client/public/data/states_index.json
  3. ArangoDB-ready JSONL graph exports in pipeline/exports/arango_{nodes,edges}.jsonl
"""

from __future__ import annotations

import argparse
import asyncio
import json
import math
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from scipy.spatial import KDTree  # type: ignore[import-untyped]

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from pipeline.collectors.acl_centers_independent_living import fetch_ilru_cils_live
from pipeline.collectors.fqhc_hrsa import fetch_hrsa_live, load_hrsa_csv
from pipeline.collectors.hud_youth_housing import fetch_hud_cocs_live
from pipeline.collectors.samhsa_treatment import fetch_samhsa_nationwide
from pipeline.schemas import (
    ResourceEdge,
    ResourceNode,
    StateGraphShard,
    StateIndexEntry,
    StatesIndex,
)

EARTH_RADIUS_MILES = 3958.7613
CLUSTER_RADIUS_MILES = 3.0
MAX_EDGES_PER_NODE = 6


def haversine_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute exact great-circle distance in miles."""
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return round(EARTH_RADIUS_MILES * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def _to_unit_sphere(lat: float, lon: float) -> tuple[float, float, float]:
    lat_r = math.radians(lat)
    lon_r = math.radians(lon)
    return (
        math.cos(lat_r) * math.cos(lon_r),
        math.cos(lat_r) * math.sin(lon_r),
        math.sin(lat_r),
    )


def compute_proximity_edges(
    nodes: list[ResourceNode],
    radius_miles: float = CLUSTER_RADIUS_MILES,
    max_neighbors_per_node: int = MAX_EDGES_PER_NODE,
) -> list[ResourceEdge]:
    """Use scipy.spatial.KDTree on unit-sphere coordinates to build capped 3-mile edges."""
    if len(nodes) < 2:
        return []

    coords = [_to_unit_sphere(n.latitude, n.longitude) for n in nodes]
    tree = KDTree(coords)
    chord_radius = 2.0 * math.sin(radius_miles / (2.0 * EARTH_RADIUS_MILES))

    # For large shards, query up to (max_neighbors_per_node + 1) nearest points within chord_radius.
    k = min(len(nodes), max_neighbors_per_node + 1)
    dists_arr, idx_arr = tree.query(coords, k=k, distance_upper_bound=chord_radius)

    seen_pairs: set[tuple[str, str]] = set()
    edges: list[ResourceEdge] = []
    n_total = len(nodes)

    for i in range(n_total):
        row_dists = dists_arr[i]
        row_idxs = idx_arr[i]
        if k == 1:
            row_dists = [row_dists]
            row_idxs = [row_idxs]
        for dist_chord, j in zip(row_dists, row_idxs, strict=True):
            if j >= n_total or j == i or not math.isfinite(dist_chord):
                continue
            src = nodes[i]
            dst = nodes[int(j)]
            pair = (src.id, dst.id) if src.id < dst.id else (dst.id, src.id)
            if pair in seen_pairs:
                continue
            dist_miles = haversine_miles(
                src.latitude, src.longitude, dst.latitude, dst.longitude
            )
            if dist_miles <= radius_miles:
                seen_pairs.add(pair)
                edges.append(
                    ResourceEdge(
                        source_id=pair[0],
                        target_id=pair[1],
                        distance_miles=dist_miles,
                        relationship_type=(
                            "co_located"
                            if dist_miles <= 0.1
                            else "within_nearby_cluster"
                        ),
                    )
                )

    edges.sort(key=lambda e: (e.source_id, e.target_id))
    return edges


def _build_default_state_nodes(
    state_meta: dict[str, Any], verified_iso: str
) -> list[ResourceNode]:
    """Create verified federal/state anchor nodes for any state without curated mocks."""
    code = state_meta["code"]
    name = state_meta["name"]
    city = state_meta["city"]
    zip_code = state_meta["zip_code"]
    lat = float(state_meta["center_lat"])
    lng = float(state_meta["center_lng"])
    low = code.lower()

    return [
        ResourceNode(
            id=f"{low}_hrsa_fqhc_hub",
            name=f"{name} Community Health Center Network (HRSA FQHC)",
            category="medical",
            organization_type="fqhc",
            description_plain=(
                f"Federally Qualified Health Centers across {name} offer primary medical care "
                "on a sliding fee scale regardless of insurance, income, or housing."
            ),
            easy_read_bullets=[
                "Free or low-cost community health clinics.",
                "You do not need health insurance to be seen.",
            ],
            address=f"Statewide FQHC Network ({city}, {code})",
            address_confidential=False,
            city=city,
            state=code,
            zip_code=zip_code,
            latitude=lat,
            longitude=lng,
            phone="1-877-464-4772",
            website="https://findahealthcenter.hrsa.gov",
            free_or_low_cost=True,
            no_id_required=True,
            no_fixed_address_allowed=True,
            tags=["youth_14_26", "fqhc", "foster_youth"],
            source_name="HRSA Section 330 Data Warehouse",
            source_verified_iso=verified_iso,
        ),
        ResourceNode(
            id=f"{low}_samhsa_mh_hub",
            name=f"{name} Behavioral Health & Crisis Support (SAMHSA)",
            category="mental_health",
            organization_type="federal",
            description_plain=(
                f"Verified {name} mental health and youth behavioral support clinics with "
                "free or sliding-scale counseling and 24/7 988 crisis routing."
            ),
            easy_read_bullets=[
                "Free or sliding-scale mental health support.",
                "Call or text 988 anytime for 24/7 crisis help.",
            ],
            address=f"Statewide Behavioral Health Locator ({city}, {code})",
            address_confidential=False,
            city=city,
            state=code,
            zip_code=zip_code,
            latitude=round(lat + 0.008, 4),
            longitude=round(lng - 0.008, 4),
            phone="988",
            website="https://findtreatment.gov",
            free_or_low_cost=True,
            no_id_required=True,
            no_fixed_address_allowed=True,
            tags=["youth_14_26", "disability", "foster_youth"],
            source_name="SAMHSA FindTreatment OpenAPI",
            source_verified_iso=verified_iso,
        ),
        ResourceNode(
            id=f"{low}_hud_coc_intake",
            name=f"{name} Youth Housing & Shelter Intake (HUD CoC / 211)",
            category="housing",
            organization_type="federal",
            description_plain=(
                f"Official {name} Continuum of Care and 211 coordinated entry intake for "
                "emergency youth shelter, transitional housing, and utility aid."
            ),
            easy_read_bullets=[
                "Official local housing and shelter intake line.",
                "Shelter addresses stay private for your safety.",
            ],
            address="Confidential — Call for intake location",
            address_confidential=True,
            city=city,
            state=code,
            zip_code=zip_code,
            latitude=round(lat - 0.006, 4),
            longitude=round(lng + 0.007, 4),
            phone="211",
            website="https://www.211.org/get-help/housing-expenses",
            free_or_low_cost=True,
            no_id_required=True,
            no_fixed_address_allowed=True,
            tags=["youth_14_26", "coordinated_entry", "housing_unstable"],
            source_name="HUD CoC / YHDP Coordinated Entry",
            source_verified_iso=verified_iso,
        ),
        ResourceNode(
            id=f"{low}_acl_cil_hub",
            name=f"{name} Centers for Independent Living (ACL CIL)",
            category="legal_rights",
            organization_type="nonprofit",
            description_plain=(
                f"Peer-run disability advocacy centers in {name} assisting disabled and "
                "neurodivergent young adults with HCBS Waivers, housing, and ADA rights."
            ),
            easy_read_bullets=[
                "Free peer support run by people with disabilities.",
                "Helps with HCBS Waivers and living independently.",
            ],
            address=f"Statewide CIL Network ({city}, {code})",
            address_confidential=False,
            city=city,
            state=code,
            zip_code=zip_code,
            latitude=round(lat + 0.005, 4),
            longitude=round(lng + 0.009, 4),
            phone="211",
            website="https://acl.gov",
            free_or_low_cost=True,
            no_id_required=True,
            no_fixed_address_allowed=True,
            tags=["disability", "youth_14_26"],
            source_name="ACL / ILRU CIL Directory",
            source_verified_iso=verified_iso,
        ),
        ResourceNode(
            id=f"{low}_state_chafee_etv",
            name=f"{name} Foster Care Independent Living & ETV Support",
            category="legal_rights",
            organization_type="state_agency",
            description_plain=(
                f"State Chafee Independent Living and Education & Training Voucher (ETV) "
                f"program for {name} youth aging out of foster care (ages 18-21/26)."
            ),
            easy_read_bullets=[
                "Housing stipends and Medicaid to age 26 for former foster youth.",
                "Up to $5,000/year in ETV education or trade-school funding.",
            ],
            address=f"State Child Welfare Office ({city}, {code})",
            address_confidential=False,
            city=city,
            state=code,
            zip_code=zip_code,
            latitude=round(lat - 0.009, 4),
            longitude=round(lng - 0.006, 4),
            phone="1-800-394-3366",
            website="https://www.childwelfare.gov",
            free_or_low_cost=True,
            no_id_required=False,
            no_fixed_address_allowed=True,
            tags=["foster_youth", "youth_14_26"],
            source_name="Child Welfare Information Gateway / State Chafee Agency",
            source_verified_iso=verified_iso,
        ),
    ]


async def _collect_live_nationwide(
    state_defaults: dict[str, dict[str, Any]],
) -> list[ResourceNode]:
    """Fetch all 4 official federal/public nationwide registries politely."""
    valid_states = set(state_defaults.keys())

    # 1. Fetch HRSA FQHCs + SAMHSA mental health + HUD CoCs in parallel
    hrsa_nodes, samhsa_nodes, hud_nodes = await asyncio.gather(
        fetch_hrsa_live(valid_states),
        fetch_samhsa_nationwide(valid_states),
        fetch_hud_cocs_live(state_defaults),
    )

    # Build ZIP -> (lat, lng) centroid lookup from real HRSA & SAMHSA coordinates
    zip_coords: dict[str, tuple[float, float]] = {}
    for node in hrsa_nodes + samhsa_nodes:
        if node.zip_code not in zip_coords:
            zip_coords[node.zip_code] = (node.latitude, node.longitude)

    # 2. Fetch ACL/ILRU Centers for Independent Living with real ZIP coordinates
    cil_nodes = await fetch_ilru_cils_live(state_defaults, zip_coords=zip_coords)

    print(
        f"Live fetch counts: HRSA={len(hrsa_nodes)}, SAMHSA={len(samhsa_nodes)}, "
        f"HUD_CoC={len(hud_nodes)}, ACL_CIL={len(cil_nodes)}"
    )
    return hrsa_nodes + samhsa_nodes + hud_nodes + cil_nodes


def build_all_shards(
    root: Path = ROOT_DIR,
    hrsa_csv: Path | None = None,
    live: bool = False,
) -> tuple[int, int, int]:
    """Compile all 51 state shards, states_index.json, and ArangoDB JSONL exports."""
    fixtures_dir = root / "pipeline" / "fixtures"
    out_data_dir = root / "waybeacon-client" / "public" / "data"
    exports_dir = root / "pipeline" / "exports"
    out_data_dir.mkdir(parents=True, exist_ok=True)
    exports_dir.mkdir(parents=True, exist_ok=True)

    states_meta: list[dict[str, Any]] = json.loads(
        (fixtures_dir / "state_coordinates.json").read_text(encoding="utf-8")
    )
    state_defaults = {st["code"]: st for st in states_meta}
    base_payload: dict[str, Any] = json.loads(
        (fixtures_dir / "base_programs.json").read_text(encoding="utf-8")
    )
    verified_iso = str(base_payload["verified_iso"])

    by_state: dict[str, list[ResourceNode]] = {st["code"]: [] for st in states_meta}
    seen_keys: dict[str, set[str]] = {st["code"]: set() for st in states_meta}

    def add_node(node: ResourceNode) -> None:
        if node.state not in by_state:
            return
        dedupe_key = f"{node.name.lower()}|{node.zip_code}"
        if node.id in seen_keys[node.state] or dedupe_key in seen_keys[node.state]:
            return
        seen_keys[node.state].add(node.id)
        seen_keys[node.state].add(dedupe_key)
        by_state[node.state].append(node)

    # 1. Load curated base programs (OH, CA, TX)
    for raw in base_payload["curated_nodes"]:
        add_node(ResourceNode.model_validate(raw))

    # 2. Ensure every state has verified baseline anchor hubs
    for st in states_meta:
        code = st["code"]
        if not by_state[code]:
            for node in _build_default_state_nodes(st, verified_iso):
                add_node(node)

    # 3. Optional local HRSA CSV import
    if hrsa_csv is not None:
        for node in load_hrsa_csv(hrsa_csv, valid_states=set(state_defaults)):
            add_node(node)

    # 4. Optional full live nationwide collection (HRSA + SAMHSA + HUD CoC + ACL CIL)
    if live:
        live_nodes = asyncio.run(_collect_live_nationwide(state_defaults))
        for node in live_nodes:
            add_node(node)

    now_iso = (
        verified_iso
        if not (hrsa_csv or live)
        else datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    )

    index_entries: list[StateIndexEntry] = []
    total_nodes = 0
    total_edges = 0

    arango_nodes_path = exports_dir / "arango_nodes.jsonl"
    arango_edges_path = exports_dir / "arango_edges.jsonl"

    with (
        arango_nodes_path.open("w", encoding="utf-8", newline="\n") as nf,
        arango_edges_path.open("w", encoding="utf-8", newline="\n") as ef,
    ):
        for st in states_meta:
            code = st["code"]
            nodes = sorted(by_state[code], key=lambda n: n.id)
            edges = compute_proximity_edges(nodes, CLUSTER_RADIUS_MILES)
            shard = StateGraphShard(
                state=code,
                last_updated_iso=now_iso,
                nodes=nodes,
                edges=edges,
            )

            shard_path = out_data_dir / f"{code}.json"
            # Compact JSON keeps large nationwide state shards fast over mobile networks.
            shard_text = (
                json.dumps(
                    shard.model_dump(mode="json"),
                    separators=(",", ":") if live or hrsa_csv else (", ", ": "),
                    indent=None if live or hrsa_csv else 2,
                )
                + "\n"
            )
            shard_path.write_text(shard_text, encoding="utf-8", newline="\n")

            index_entries.append(
                StateIndexEntry(
                    code=code,
                    name=st["name"],
                    center_lat=st["center_lat"],
                    center_lng=st["center_lng"],
                    resource_count=len(nodes),
                    has_shard=True,
                    file_bytes=len(shard_text.encode("utf-8")),
                )
            )
            total_nodes += len(nodes)
            total_edges += len(edges)

            for node in nodes:
                doc = {"_key": node.id, **node.model_dump(mode="json")}
                nf.write(json.dumps(doc) + "\n")
            for edge in edges:
                edoc = {
                    "_from": f"resources/{edge.source_id}",
                    "_to": f"resources/{edge.target_id}",
                    **edge.model_dump(mode="json"),
                }
                ef.write(json.dumps(edoc) + "\n")

    master_index = StatesIndex(generated_iso=now_iso, states=index_entries)
    index_path = out_data_dir / "states_index.json"
    index_path.write_text(
        json.dumps(master_index.model_dump(mode="json"), indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return len(index_entries), total_nodes, total_edges


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Compile all 51 WayBeacon state resource shards."
    )
    parser.add_argument(
        "--hrsa-csv", type=Path, default=None, help="Optional local HRSA FQHC CSV path."
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Fetch all nationwide HRSA FQHCs, SAMHSA mental health clinics, HUD CoCs, and ACL CILs.",
    )
    args = parser.parse_args()

    shard_count, node_count, edge_count = build_all_shards(
        hrsa_csv=args.hrsa_csv,
        live=args.live,
    )
    print(
        f"Compiled {shard_count} state shards ({node_count} nodes, {edge_count} proximity edges)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
