"""HUD Continuum of Care (CoC) & YHDP youth housing Coordinated Entry collector.

Always enforces address_confidential=True for confidential youth/DV shelter intakes.
"""

from __future__ import annotations

import re
from datetime import UTC, datetime
from typing import Any

import httpx

from pipeline.collectors.fqhc_hrsa import clean_https_url
from pipeline.schemas import ResourceNode

HUD_COC_ARCGIS_URL = (
    "https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/"
    "Continuum_of_Care_Grantee_Areas/FeatureServer/0/query"
)

SLUG_RE = re.compile(r"[^a-z0-9]+")


def normalize_hud_coc_record(
    raw: dict[str, Any], verified_iso: str
) -> ResourceNode | None:
    """Convert a CoC / YHDP intake record into a privacy-safe ResourceNode."""
    try:
        lat = float(raw["latitude"])
        lng = float(raw["longitude"])
    except (KeyError, TypeError, ValueError):
        return None

    name = str(raw.get("name", "")).strip()
    state = str(raw.get("state", "")).strip().upper()
    city = str(raw.get("city", "")).strip()
    zip_code = str(raw.get("zip_code", "")).strip()[:5]
    phone = str(raw.get("phone") or "211").strip()
    confidential = bool(raw.get("address_confidential", True))
    address = (
        "Confidential — Call for intake location"
        if confidential
        else str(raw.get("address", "")).strip()
    )
    website = clean_https_url(str(raw.get("website") or ""))

    if not (name and state and city and len(zip_code) == 5 and phone and address):
        return None

    raw_code = str(raw.get("coc_code") or f"{name}_{city}")
    coc_slug = SLUG_RE.sub("_", raw_code.lower()).strip("_")[:32]
    try:
        return ResourceNode(
            id=f"{state.lower()}_hud_{coc_slug}",
            name=name,
            category="housing",
            organization_type="federal",
            description_plain=(
                "Official HUD Continuum of Care / YHDP youth housing intake contact. "
                "Call for safe shelter placement and confidential housing referrals."
            ),
            easy_read_bullets=[
                "Official local youth shelter intake line.",
                "Shelter addresses stay private for your safety.",
            ],
            address=address,
            address_confidential=confidential,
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
            tags=["youth_14_26", "coordinated_entry", "housing_unstable"],
            source_name="HUD CoC / YHDP Coordinated Entry",
            source_verified_iso=verified_iso,
        )
    except ValueError:
        return None


async def fetch_hud_cocs_live(
    state_defaults: dict[str, dict[str, Any]],
) -> list[ResourceNode]:
    """Fetch all official HUD Continuums of Care nationwide with WGS84 centroids."""
    headers = {"User-Agent": "Mozilla/5.0 (compatible; WayBeaconDataPipeline/1.0)"}
    params = {
        "where": "1=1",
        "outFields": "COCNUM,COCNAME,STATE_NAME,PRIMARY_PHONE",
        "returnGeometry": "false",
        "returnCentroid": "true",
        "outSR": "4326",
        "resultRecordCount": "500",
        "f": "json",
    }
    try:
        async with httpx.AsyncClient(
            headers=headers, timeout=45.0, follow_redirects=True
        ) as client:
            resp = await client.get(HUD_COC_ARCGIS_URL, params=params)
            if resp.status_code != 200:
                return []
            payload = resp.json()
    except (httpx.HTTPError, ValueError):
        return []

    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    seen_ids: set[str] = set()
    nodes: list[ResourceNode] = []

    for feature in payload.get("features", []):
        attrs = feature.get("attributes") or {}
        centroid = feature.get("centroid") or {}
        coc_num = str(attrs.get("COCNUM") or "").strip().upper()
        coc_name = str(attrs.get("COCNAME") or "").strip()
        if not (coc_num and coc_name and "-" in coc_num):
            continue
        state = coc_num.split("-", 1)[0]
        if state not in state_defaults:
            continue

        default_meta = state_defaults[state]
        lat = centroid.get("y") or default_meta["center_lat"]
        lng = centroid.get("x") or default_meta["center_lng"]
        phone = str(attrs.get("PRIMARY_PHONE") or "211").strip() or "211"
        city = coc_name.replace(" CoC", "").replace(" Continuum of Care", "").strip()
        if len(city) > 48:
            city = str(default_meta["city"])

        node = normalize_hud_coc_record(
            {
                "coc_code": coc_num,
                "name": f"{coc_name} — Housing & Youth Intake ({coc_num})",
                "state": state,
                "city": city,
                "zip_code": str(default_meta["zip_code"]),
                "latitude": lat,
                "longitude": lng,
                "phone": phone,
                "address_confidential": True,
                "website": "https://www.211.org/get-help/housing-expenses",
            },
            verified_iso,
        )
        if node is not None and node.id not in seen_ids:
            seen_ids.add(node.id)
            nodes.append(node)

    return nodes
