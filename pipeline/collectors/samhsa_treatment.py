"""SAMHSA FindTreatment.gov public OpenAPI collector (no API key required)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from pipeline.collectors.common import PoliteHttpClient
from pipeline.schemas import ResourceNode

SAMHSA_ENDPOINT = "https://findtreatment.gov/locator/listing"


def normalize_samhsa_record(
    raw: dict[str, Any], verified_iso: str
) -> ResourceNode | None:
    """Convert one SAMHSA /locator/listing JSON row into a validated ResourceNode."""
    try:
        lat = float(raw["latitude"])
        lng = float(raw["longitude"])
    except (KeyError, TypeError, ValueError):
        return None

    name = str(raw.get("name1", "")).strip()
    state = str(raw.get("state", "")).strip().upper()
    city = str(raw.get("city", "")).strip()
    street = str(raw.get("street1", "")).strip()
    zip_code = str(raw.get("zip", "")).strip()[:5]
    phone = str(raw.get("phone", "")).strip()
    raw_website = str(raw.get("website", "")).strip()
    website = raw_website if raw_website.startswith("https://") else None

    if not (name and state and city and street and len(zip_code) == 5 and phone):
        return None

    slug_tail = str(
        raw.get("frtid") or raw.get("id") or abs(hash((name, street))) % 100000
    )
    try:
        return ResourceNode(
            id=f"{state.lower()}_samhsa_{slug_tail}",
            name=name,
            category="mental_health",
            organization_type="federal",
            description_plain=(
                "SAMHSA-listed behavioral health clinic offering counseling and youth support "
                "with sliding-scale or free options."
            ),
            easy_read_bullets=[
                "Mental health counseling and behavioral support.",
                "Ask about free or sliding-scale fees when calling.",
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
            no_id_required=False,
            no_fixed_address_allowed=True,
            tags=["youth_14_26", "disability"],
            source_name="SAMHSA FindTreatment OpenAPI",
            source_verified_iso=verified_iso,
        )
    except ValueError:
        return None


async def fetch_samhsa_state(
    client: PoliteHttpClient,
    state_code: str,
    limit: int = 25,
) -> list[ResourceNode]:
    """Politely fetch sliding-scale mental health clinics for one state."""
    resp = await client.get(
        SAMHSA_ENDPOINT,
        params={
            "sType": "mh",
            "stateCode": state_code.upper(),
            "limitType": 2,
            "pageSize": limit,
        },
    )
    if resp is None:
        return []

    try:
        payload = resp.json()
    except ValueError:
        return []

    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    rows = payload.get("rows", []) if isinstance(payload, dict) else []
    nodes: list[ResourceNode] = []
    for row in rows:
        if isinstance(row, dict):
            node = normalize_samhsa_record(row, verified_iso)
            if node is not None:
                nodes.append(node)
    return nodes
