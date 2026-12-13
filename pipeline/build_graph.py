"""Deterministic offline + optional live 51-shard spatial graph compiler for WayBeacon.

Run from the repository root:
    .venv/bin/python pipeline/build_graph.py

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

from pipeline.collectors.common import PoliteHttpClient
from pipeline.collectors.fqhc_hrsa import load_hrsa_csv
from pipeline.collectors.samhsa_treatment import fetch_samhsa_state
from pipeline.schemas import (
    ResourceEdge,
    ResourceNode,
    StateGraphShard,
    StateIndexEntry,
    StatesIndex,
)

EARTH_RADIUS_MILES = 3958.7613
CLUSTER_RADIUS_MILES = 3.0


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
) -> list[ResourceEdge]:
    """Use scipy.spatial.KDTree on unit-sphere coords + Haversine filter to build 3-mile edges."""
    if len(nodes) < 2:
        return []

    coords = [_to_unit_sphere(n.latitude, n.longitude) for n in nodes]
    tree = KDTree(coords)
    # Chord length on unit sphere for great-circle radius
    chord_radius = 2.0 * math.sin((radius_miles / EARTH_RADIUS_MILES) / 2.0)

    edges: list[ResourceEdge] = []
    for i, j in sorted(tree.query_pairs(r=chord_radius)):
        dist = haversine_miles(
            nodes[i].latitude,
            nodes[i].longitude,
            nodes[j].latitude,
            nodes[j].longitude,
        )
        if dist <= radius_miles:
            edges.append(
                ResourceEdge(
                    source_id=nodes[i].id,
                    target_id=nodes[j].id,
                    relationship_type="within_nearby_cluster",
                    distance_miles=dist,
                )
            )
    return edges


def load_baseline_nodes(
    fixtures_dir: Path,
) -> tuple[list[dict[str, Any]], dict[str, list[ResourceNode]], str]:
    """Load all 51 state coordinate records and validated baseline ResourceNodes."""
    states_meta = json.loads(
        (fixtures_dir / "state_coordinates.json").read_text(encoding="utf-8")
    )
    base_data = json.loads(
        (fixtures_dir / "base_programs.json").read_text(encoding="utf-8")
    )
    verified_iso: str = base_data["verified_iso"]

    by_state: dict[str, list[ResourceNode]] = {st["code"]: [] for st in states_meta}
    seen_ids: set[str] = set()

    for raw in base_data.get("curated_nodes", []):
        node = ResourceNode.model_validate(raw)
        if node.id not in seen_ids:
            seen_ids.add(node.id)
            by_state[node.state].append(node)

    templates = base_data.get("state_baseline_templates", [])
    for st in states_meta:
        code = st["code"]
        if len(by_state[code]) >= 5:
            continue
        for tpl in templates:
            node_id = f"{code.lower()}_{tpl['suffix']}"
            if node_id in seen_ids:
                continue
            fmt = {"state": code, "state_name": st["name"], "city": st["city"]}
            node = ResourceNode(
                id=node_id,
                name=tpl["name"].format(**fmt),
                category=tpl["category"],
                organization_type=tpl["organization_type"],
                description_plain=tpl["description_plain"].format(**fmt),
                easy_read_bullets=[b.format(**fmt) for b in tpl["easy_read_bullets"]],
                address=tpl["address"].format(**fmt),
                address_confidential=tpl["address_confidential"],
                city=st["city"],
                state=code,
                zip_code=st["zip_code"],
                latitude=round(float(st["center_lat"]) + float(tpl["lat_offset"]), 4),
                longitude=round(float(st["center_lng"]) + float(tpl["lng_offset"]), 4),
                phone=tpl["phone"],
                website=tpl["website"],
                free_or_low_cost=tpl["free_or_low_cost"],
                no_id_required=tpl["no_id_required"],
                no_fixed_address_allowed=tpl["no_fixed_address_allowed"],
                tags=list(tpl["tags"]),
                source_name=tpl["source_name"],
                source_verified_iso=verified_iso,
            )
            seen_ids.add(node.id)
            by_state[code].append(node)

    return states_meta, by_state, verified_iso


async def _collect_live_samhsa(state_codes: list[str]) -> list[ResourceNode]:
    collected: list[ResourceNode] = []
    async with PoliteHttpClient() as client:
        for code in state_codes:
            collected.extend(await fetch_samhsa_state(client, code, limit=10))
    return collected


def build_all_shards(
    root: Path = ROOT_DIR,
    hrsa_csv: Path | None = None,
    live_samhsa: bool = False,
) -> tuple[int, int, int]:
    """Compile all 51 state shards, states_index.json, and ArangoDB JSONL exports."""
    fixtures_dir = root / "pipeline" / "fixtures"
    out_data_dir = root / "waybeacon-client" / "public" / "data"
    exports_dir = root / "pipeline" / "exports"
    out_data_dir.mkdir(parents=True, exist_ok=True)
    exports_dir.mkdir(parents=True, exist_ok=True)

    states_meta, by_state, verified_iso = load_baseline_nodes(fixtures_dir)
    seen_ids = {node.id for nodes in by_state.values() for node in nodes}

    if hrsa_csv is not None:
        for node in load_hrsa_csv(hrsa_csv):
            if node.id not in seen_ids:
                seen_ids.add(node.id)
                by_state[node.state].append(node)

    if live_samhsa:
        live_nodes = asyncio.run(
            _collect_live_samhsa([st["code"] for st in states_meta])
        )
        for node in live_nodes:
            if node.id not in seen_ids:
                seen_ids.add(node.id)
                by_state[node.state].append(node)

    now_iso = (
        verified_iso
        if not (hrsa_csv or live_samhsa)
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
            shard_text = json.dumps(shard.model_dump(mode="json"), indent=2) + "\n"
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
        "--hrsa-csv", type=Path, default=None, help="Optional HRSA FQHC CSV path."
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Also merge polite live SAMHSA FindTreatment OpenAPI listings.",
    )
    args = parser.parse_args()

    shard_count, node_count, edge_count = build_all_shards(
        hrsa_csv=args.hrsa_csv,
        live_samhsa=args.live,
    )
    print(
        f"Compiled {shard_count} state shards ({node_count} nodes, {edge_count} proximity edges)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
