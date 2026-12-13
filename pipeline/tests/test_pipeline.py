"""Pytest validation suite for WayBeacon schemas, collectors, and 51 compiled shards."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from pipeline.build_graph import compute_proximity_edges, haversine_miles
from pipeline.collectors.acl_centers_independent_living import parse_ilru_directory_html
from pipeline.collectors.fqhc_hrsa import normalize_hrsa_row
from pipeline.collectors.hud_youth_housing import normalize_hud_coc_record
from pipeline.collectors.samhsa_treatment import normalize_samhsa_record
from pipeline.schemas import ResourceNode, StateGraphShard, StatesIndex

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT / "waybeacon-client" / "public" / "data"
EXPORTS_DIR = ROOT / "pipeline" / "exports"


def test_confidential_shelter_rejects_leaked_street_number() -> None:
    with pytest.raises(ValidationError):
        ResourceNode(
            id="oh_hud_bad_01",
            name="Confidential Safe House",
            category="housing",
            organization_type="federal",
            description_plain="Emergency youth shelter with confidential location.",
            address="123 Main St",
            address_confidential=True,
            city="Columbus",
            state="OH",
            zip_code="43215",
            latitude=39.9612,
            longitude=-82.9988,
            phone="211",
            source_name="Test",
            source_verified_iso="2026-12-13T00:00:00Z",
        )


def test_kdtree_builds_3_mile_clusters_and_skips_far_nodes() -> None:
    nodes = [
        ResourceNode(
            id="oh_test_1",
            name="Clinic One",
            category="medical",
            organization_type="fqhc",
            description_plain="Free community health clinic.",
            address="100 Broad St",
            city="Columbus",
            state="OH",
            zip_code="43215",
            latitude=39.9612,
            longitude=-82.9988,
            phone="614-555-0101",
            source_name="Test",
            source_verified_iso="2026-12-13T00:00:00Z",
        ),
        ResourceNode(
            id="oh_test_2",
            name="Youth Hub Two",
            category="housing",
            organization_type="nonprofit",
            description_plain="Safe youth resource hub.",
            address="200 High St",
            city="Columbus",
            state="OH",
            zip_code="43215",
            latitude=39.9700,
            longitude=-82.9950,
            phone="614-555-0102",
            source_name="Test",
            source_verified_iso="2026-12-13T00:00:00Z",
        ),
        ResourceNode(
            id="oh_test_3",
            name="Distant Center",
            category="legal_rights",
            organization_type="nonprofit",
            description_plain="Regional independent living office.",
            address="500 Lake Ave",
            city="Cleveland",
            state="OH",
            zip_code="44114",
            latitude=41.4993,
            longitude=-81.6944,
            phone="216-555-0103",
            source_name="Test",
            source_verified_iso="2026-12-13T00:00:00Z",
        ),
    ]
    edges = compute_proximity_edges(nodes, radius_miles=3.0)
    assert len(edges) == 1
    assert {edges[0].source_id, edges[0].target_id} == {"oh_test_1", "oh_test_2"}
    assert edges[0].distance_miles is not None
    assert edges[0].distance_miles == haversine_miles(
        39.9612, -82.9988, 39.9700, -82.9950
    )


def test_collector_normalizers_on_synthetic_payloads() -> None:
    iso = "2026-12-13T00:00:00Z"

    samhsa = normalize_samhsa_record(
        {
            "frtid": "9001",
            "name1": "Youth Behavioral Clinic",
            "street1": "400 Oak St",
            "city": "Columbus",
            "state": "OH",
            "zip": "43215",
            "latitude": 39.96,
            "longitude": -82.99,
            "phone": "614-555-0190",
            "website": "https://findtreatment.gov",
        },
        iso,
    )
    assert samhsa is not None and samhsa.category == "mental_health"

    hrsa = normalize_hrsa_row(
        {
            "Health Center Number": "H80CS001",
            "Site Name": "Valley Community Health",
            "Site Address": "220 Pine St",
            "Site City": "Austin",
            "Site State Abbreviation": "TX",
            "Site Postal Code": "78702",
            "Site Telephone Number": "512-555-0111",
            "Geocoding Artifact Address Primary Y Coordinate": "30.262",
            "Geocoding Artifact Address Primary X Coordinate": "-97.721",
        },
        iso,
    )
    assert hrsa is not None and hrsa.organization_type == "fqhc"

    hud = normalize_hud_coc_record(
        {
            "coc_code": "OH-503",
            "name": "Central Ohio Youth Coordinated Entry",
            "city": "Columbus",
            "state": "OH",
            "zip_code": "43215",
            "latitude": 39.9612,
            "longitude": -82.9988,
            "phone": "211",
            "address": "999 Secret St",  # must be stripped because confidential=True
            "address_confidential": True,
        },
        iso,
    )
    assert hud is not None and hud.address_confidential is True
    assert "999" not in hud.address

    html = """
    <div class="cil-entry">
      <h3>Midwest Independent Living</h3>
      <p>Call (614) 555-0188 | ZIP 43215</p>
      <a href="https://acl.gov">Website</a>
    </div>
    """
    cils = parse_ilru_directory_html(html, "OH", "Columbus", 39.9612, -82.9988, iso)
    assert len(cils) == 1 and cils[0].category == "legal_rights"


def test_all_51_compiled_shards_and_exports_are_valid() -> None:
    index_path = DATA_DIR / "states_index.json"
    assert index_path.is_file(), (
        "states_index.json missing; run pipeline/build_graph.py"
    )

    index = StatesIndex.model_validate_json(index_path.read_text(encoding="utf-8"))
    assert len(index.states) == 51

    total_nodes = 0
    for entry in index.states:
        assert entry.has_shard is True
        shard_path = DATA_DIR / f"{entry.code}.json"
        assert shard_path.is_file(), f"Missing shard: {entry.code}.json"
        shard = StateGraphShard.model_validate_json(
            shard_path.read_text(encoding="utf-8")
        )
        assert shard.state == entry.code
        assert len(shard.nodes) == entry.resource_count
        assert len(shard.nodes) >= 5
        assert len(shard.edges) >= 1
        for node in shard.nodes:
            assert "lgbt" not in " ".join(node.tags).lower()
        total_nodes += len(shard.nodes)

    arango_nodes = (
        (EXPORTS_DIR / "arango_nodes.jsonl").read_text(encoding="utf-8").splitlines()
    )
    arango_edges = (
        (EXPORTS_DIR / "arango_edges.jsonl").read_text(encoding="utf-8").splitlines()
    )
    assert len(arango_nodes) == total_nodes
    assert len(arango_edges) >= 51
    sample_node = json.loads(arango_nodes[0])
    sample_edge = json.loads(arango_edges[0])
    assert "_key" in sample_node
    assert "_from" in sample_edge and "_to" in sample_edge
