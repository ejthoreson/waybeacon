"""SAMHSA FindTreatment.gov public JSON API collector (no API key required)."""

from __future__ import annotations

import asyncio
import hashlib
from datetime import UTC, datetime
from typing import Any

import httpx

from pipeline.collectors.common import PoliteHttpClient
from pipeline.collectors.fqhc_hrsa import clean_https_url
from pipeline.schemas import ResourceNode

SAMHSA_ENDPOINT = "https://findtreatment.gov/locator/exportsAsJson/v2"


def normalize_samhsa_record(
    raw: dict[str, Any], verified_iso: str, valid_states: set[str] | None = None
) -> ResourceNode | None:
    """Convert one SAMHSA exportsAsJson/v2 JSON row into a validated ResourceNode."""
    try:
        lat = float(raw["latitude"])
        lng = float(raw["longitude"])
    except (KeyError, TypeError, ValueError):
        return None

    if lat == 0.0 and lng == 0.0:
        return None

    name = str(raw.get("name1", "")).strip()
    state = str(raw.get("state", "")).strip().upper()
    if valid_states is not None and state not in valid_states:
        return None

    city = str(raw.get("city", "")).strip()
    street = str(raw.get("street1", "")).strip()
    zip_code = str(raw.get("zip", "")).strip()[:5]
    phone = str(raw.get("phone") or raw.get("intake1") or "").strip()
    website = clean_https_url(str(raw.get("website") or ""))

    if not (name and state and city and street and len(zip_code) == 5 and phone):
        return None

    raw_key = str(raw.get("frtid") or raw.get("id") or "")
    if not raw_key:
        digest = hashlib.sha1(
            f"{name}|{street}|{city}|{state}|{zip_code}".encode()
        ).hexdigest()[:10]
        raw_key = digest

    try:
        return ResourceNode(
            id=f"{state.lower()}_samhsa_{raw_key}",
            name=name,
            category="mental_health",
            organization_type="federal",
            description_plain=(
                "SAMHSA-listed behavioral health clinic offering counseling and youth support "
                "with sliding-scale or public-insurance options."
            ),
            easy_read_bullets=[
                "Mental health counseling and behavioral support.",
                "Ask about free, Medicaid, or sliding-scale fees when calling.",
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
    """Politely fetch mental health clinics near a state (legacy single-state helper)."""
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


async def fetch_samhsa_nationwide(
    valid_states: set[str],
    page_size: int = 500,
    delay_seconds: float = 0.25,
) -> list[ResourceNode]:
    """Politely paginate all US mental health clinics from SAMHSA exportsAsJson/v2."""
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; WayBeaconDataPipeline/1.0)",
        "Accept": "application/json",
    }
    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    seen_ids: set[str] = set()
    nodes: list[ResourceNode] = []

    base_params: dict[str, Any] = {
        "sType": "mh",
        "sAddr": "39.8283,-98.5795",
        "limitType": 2,
        "limitValue": "8000000",
        "pageSize": page_size,
    }

    async with httpx.AsyncClient(
        headers=headers, timeout=30.0, follow_redirects=True
    ) as client:
        try:
            first = await client.get(SAMHSA_ENDPOINT, params={**base_params, "page": 1})
            if first.status_code != 200:
                return []
            first_json = first.json()
        except (httpx.HTTPError, ValueError):
            return []

        total_pages = int(first_json.get("totalPages", 1) or 1)
        pages_payloads: list[dict[str, Any]] = [first_json]

        for page in range(2, total_pages + 1):
            await asyncio.sleep(delay_seconds)
            try:
                resp = await client.get(
                    SAMHSA_ENDPOINT, params={**base_params, "page": page}
                )
                if resp.status_code == 200:
                    pages_payloads.append(resp.json())
            except (httpx.HTTPError, ValueError):
                continue

    for payload in pages_payloads:
        rows = payload.get("rows", []) if isinstance(payload, dict) else []
        for row in rows:
            if not isinstance(row, dict):
                continue
            node = normalize_samhsa_record(row, verified_iso, valid_states=valid_states)
            if node is not None and node.id not in seen_ids:
                seen_ids.add(node.id)
                nodes.append(node)

    return nodes
