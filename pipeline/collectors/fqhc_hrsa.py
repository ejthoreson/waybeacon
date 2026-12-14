"""HRSA Section 330 Community Health Center (FQHC) collector & CSV importer."""

from __future__ import annotations

import csv
import io
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx

from pipeline.schemas import ResourceNode

HRSA_CSV_URL = (
    "https://data.hrsa.gov/DataDownload/DD_Files/"
    "Health_Center_Service_Delivery_and_LookAlike_Sites.csv"
)

SOCIAL_HOSTS = (
    "facebook.com",
    "instagram.com",
    "twitter.com",
    "x.com",
    "tiktok.com",
    "linkedin.com",
)

SLUG_RE = re.compile(r"[^a-z0-9]+")


def clean_https_url(raw: str) -> str | None:
    """Return a clean non-social HTTPS URL, or None."""
    val = raw.strip()
    if not val:
        return None
    if val.startswith("http://"):
        val = "https://" + val[len("http://") :]
    elif not val.startswith("https://"):
        if "." in val and " " not in val:
            val = "https://" + val
        else:
            return None
    if " " in val:
        return None
    parsed = urlparse(val)
    host = parsed.netloc.lower()
    if not host or any(host == s or host.endswith(f".{s}") for s in SOCIAL_HOSTS):
        return None
    return val


def normalize_hrsa_row(
    raw: dict[str, Any], verified_iso: str, valid_states: set[str] | None = None
) -> ResourceNode | None:
    """Normalize a HRSA Health Center Service Delivery CSV/Feature row into ResourceNode."""
    status = str(raw.get("Site Status Description") or "Active").strip().lower()
    if status and status != "active":
        return None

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

    if lat == 0.0 and lng == 0.0:
        return None

    name = str(raw.get("Site Name") or raw.get("name") or "").strip()
    street = str(raw.get("Site Address") or raw.get("address") or "").strip()
    city = str(raw.get("Site City") or raw.get("city") or "").strip()
    state = (
        str(raw.get("Site State Abbreviation") or raw.get("state") or "")
        .strip()
        .upper()
    )
    if valid_states is not None and state not in valid_states:
        return None

    zip_code = str(raw.get("Site Postal Code") or raw.get("zip_code") or "").strip()[:5]
    phone = str(raw.get("Site Telephone Number") or raw.get("phone") or "").strip()
    raw_web = str(raw.get("Site Web Address") or raw.get("website") or "").strip()
    website = clean_https_url(raw_web)

    if not (name and street and city and state and len(zip_code) == 5 and phone):
        return None

    raw_id = str(
        raw.get("BPHC Assigned Number")
        or raw.get("Health Center Number")
        or f"{name}_{street}"
    )
    slug = SLUG_RE.sub("_", raw_id.lower()).strip("_")[:40]
    try:
        return ResourceNode(
            id=f"{state.lower()}_hrsa_{slug}",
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


def _parse_hrsa_reader(
    reader: csv.DictReader[str],
    verified_iso: str,
    max_per_state: int | None,
    valid_states: set[str] | None,
) -> list[ResourceNode]:
    per_state_counts: dict[str, int] = {}
    seen_ids: set[str] = set()
    nodes: list[ResourceNode] = []

    for row in reader:
        node = normalize_hrsa_row(row, verified_iso, valid_states=valid_states)
        if node is None:
            continue
        if node.id in seen_ids:
            continue
        count = per_state_counts.get(node.state, 0)
        if max_per_state is not None and count >= max_per_state:
            continue
        seen_ids.add(node.id)
        per_state_counts[node.state] = count + 1
        nodes.append(node)
    return nodes


def load_hrsa_csv(
    csv_path: Path,
    max_per_state: int | None = None,
    valid_states: set[str] | None = None,
) -> list[ResourceNode]:
    """Import validated FQHC records from a downloaded HRSA Data Warehouse CSV."""
    if not csv_path.is_file():
        return []
    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        return _parse_hrsa_reader(
            csv.DictReader(handle), verified_iso, max_per_state, valid_states
        )


async def fetch_hrsa_live(
    valid_states: set[str],
    max_per_state: int | None = None,
) -> list[ResourceNode]:
    """Stream the official HRSA FQHC bulk CSV directly from data.hrsa.gov."""
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; WayBeaconDataPipeline/1.0)",
        "Accept": "*/*",
    }
    try:
        async with httpx.AsyncClient(
            headers=headers, timeout=60.0, follow_redirects=True
        ) as client:
            resp = await client.get(HRSA_CSV_URL)
            if resp.status_code != 200:
                return []
            text = resp.content.decode("utf-8-sig", errors="replace")
    except httpx.HTTPError:
        return []

    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    return _parse_hrsa_reader(
        csv.DictReader(io.StringIO(text)),
        verified_iso,
        max_per_state,
        valid_states,
    )
