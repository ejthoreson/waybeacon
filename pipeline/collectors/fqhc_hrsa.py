"""HRSA Section 330 Community Health Center (FQHC) collector & CSV importer."""

from __future__ import annotations

import csv
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from pipeline.schemas import ResourceNode


def normalize_hrsa_row(raw: dict[str, Any], verified_iso: str) -> ResourceNode | None:
    """Normalize a HRSA Health Center Service Delivery CSV/Feature row into ResourceNode."""
    try:
        lat = float(
            raw.get("Geocoding Artifact Address Primary Y Coordinate")
            or raw["latitude"]
        )
        lng = float(
            raw.get("Geocoding Artifact Address Primary X Coordinate")
            or raw["longitude"]
        )
    except (KeyError, TypeError, ValueError):
        return None

    name = str(raw.get("Site Name") or raw.get("name") or "").strip()
    street = str(raw.get("Site Address") or raw.get("address") or "").strip()
    city = str(raw.get("Site City") or raw.get("city") or "").strip()
    state = (
        str(raw.get("Site State Abbreviation") or raw.get("state") or "")
        .strip()
        .upper()
    )
    zip_code = str(raw.get("Site Postal Code") or raw.get("zip_code") or "").strip()[:5]
    phone = str(raw.get("Site Telephone Number") or raw.get("phone") or "").strip()
    raw_web = str(raw.get("Site Web Address") or raw.get("website") or "").strip()
    website = raw_web if raw_web.startswith("https://") else None

    if not (name and street and city and state and len(zip_code) == 5 and phone):
        return None

    site_id = str(raw.get("Health Center Number") or abs(hash((name, street))) % 100000)
    try:
        return ResourceNode(
            id=f"{state.lower()}_hrsa_{site_id}",
            name=f"{name} (FQHC)",
            category="medical",
            organization_type="fqhc",
            description_plain=(
                "Federally Qualified Health Center (FQHC) providing primary care on a sliding "
                "fee scale regardless of ability to pay, insurance status, or housing."
            ),
            easy_read_bullets=[
                "Free or low-cost community health clinic.",
                "Treats you even without health insurance.",
            ],
            address=street,
            address_confidential=False,
            city=city,
            state=state,
            zip_code=zip_code,
            latitude=lat,
            longitude=lng,
            phone=phone,
            website=website,
            free_or_low_cost=True,
            no_id_required=True,
            no_fixed_address_allowed=True,
            tags=["youth_14_26", "fqhc", "foster_youth"],
            source_name="HRSA Section 330 Data Warehouse",
            source_verified_iso=verified_iso,
        )
    except ValueError:
        return None


def load_hrsa_csv(csv_path: Path, max_per_state: int = 30) -> list[ResourceNode]:
    """Import validated FQHC records from a downloaded HRSA Data Warehouse CSV."""
    if not csv_path.is_file():
        return []
    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    per_state_counts: dict[str, int] = {}
    nodes: list[ResourceNode] = []

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            node = normalize_hrsa_row(row, verified_iso)
            if node is None:
                continue
            count = per_state_counts.get(node.state, 0)
            if count >= max_per_state:
                continue
            per_state_counts[node.state] = count + 1
            nodes.append(node)
    return nodes
