"""ACL / ILRU Centers for Independent Living (CIL) polite directory parser."""

from __future__ import annotations

import asyncio
import re
from datetime import UTC, datetime
from typing import Any

import httpx
from bs4 import BeautifulSoup

from pipeline.collectors.fqhc_hrsa import clean_https_url
from pipeline.schemas import ResourceNode

ILRU_STATE_URL = "https://www.ilru.org/cil-directory/{state}"
PHONE_RE = re.compile(r"\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}")
ZIP_RE = re.compile(r"\b(\d{5})\b")
CITY_STATE_ZIP_RE = re.compile(r"([A-Za-z .'-]+),\s*([A-Z]{2})\s+(\d{5})")


def parse_ilru_directory_html(
    html: str,
    state_code: str,
    default_city: str,
    default_lat: float,
    default_lng: float,
    verified_iso: str,
    zip_coords: dict[str, tuple[float, float]] | None = None,
) -> list[ResourceNode]:
    """Extract validated CIL entries from an ILRU state directory HTML page."""
    soup = BeautifulSoup(html, "html.parser")
    nodes: list[ResourceNode] = []
    state = state_code.upper()

    # Support both live ILRU `<li class="rounded-md">` cards (containing main h2)
    # and synthetic `.views-row` / `.cil-entry` fixtures in unit tests.
    cards = [
        h2.parent.parent
        for h2 in soup.select("main h2")
        if h2.parent is not None and h2.parent.parent is not None
    ]
    if not cards:
        cards = list(soup.select(".views-row, .cil-entry"))

    for idx, block in enumerate(cards, start=1):
        title_el = block.select_one("h2, h3, .cil-name, strong")
        if title_el is None:
            continue
        name = title_el.get_text(" ", strip=True)
        text = block.get_text(" | ", strip=True)

        # Prefer first tel: link (Local phone before Fax)
        tel_el = block.select_one("a[href^='tel:']")
        phone = ""
        if tel_el is not None:
            phone = tel_el.get_text(" ", strip=True) or str(tel_el["href"]).replace(
                "tel:", ""
            )
        if not phone:
            phone_match = PHONE_RE.search(text)
            if phone_match:
                phone = phone_match.group(0)

        zip_match = ZIP_RE.search(text)
        if not (name and phone and zip_match):
            continue
        zip_code = zip_match.group(1)

        city = default_city
        street = f"Local CIL Office ({default_city}, {state})"
        csz = CITY_STATE_ZIP_RE.search(text)
        if csz:
            city = csz.group(1).strip()
        # Extract street between "Address: |" and city line if present
        addr_match = re.search(r"Address:\s*\|\s*([^|]+)", text)
        if addr_match:
            candidate_street = addr_match.group(1).strip()
            if candidate_street and "Website:" not in candidate_street:
                street = candidate_street

        website: str | None = None
        for anchor in block.select("a[href]"):
            href = str(anchor.get("href") or "").strip()
            if href.startswith(("mailto:", "tel:", "#")):
                continue
            cleaned = clean_https_url(href)
            if cleaned is not None:
                website = cleaned
                break

        lat, lng = default_lat, default_lng
        if zip_coords and zip_code in zip_coords:
            lat, lng = zip_coords[zip_code]

        try:
            nodes.append(
                ResourceNode(
                    id=f"{state.lower()}_cil_{idx:03d}",
                    name=f"{name} (ACL CIL)",
                    category="legal_rights",
                    organization_type="nonprofit",
                    description_plain=(
                        "Peer-run Center for Independent Living helping disabled and "
                        "neurodivergent young adults with HCBS Waivers, housing, and ADA rights."
                    ),
                    easy_read_bullets=[
                        "Free peer support run by people with disabilities.",
                        "Helps with HCBS Waiver home support and living on your own.",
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
                    tags=["disability", "youth_14_26"],
                    source_name="ACL / ILRU CIL Directory",
                    source_verified_iso=verified_iso,
                )
            )
        except ValueError:
            continue

    return nodes


async def fetch_ilru_cils_live(
    state_defaults: dict[str, dict[str, Any]],
    zip_coords: dict[str, tuple[float, float]] | None = None,
    concurrency: int = 6,
) -> list[ResourceNode]:
    """Politely fetch real local Centers for Independent Living for all 51 jurisdictions."""
    headers = {"User-Agent": "Mozilla/5.0 (compatible; WayBeaconDataPipeline/1.0)"}
    verified_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    sem = asyncio.Semaphore(concurrency)
    all_nodes: list[ResourceNode] = []

    async with httpx.AsyncClient(
        headers=headers, timeout=25.0, follow_redirects=True
    ) as client:

        async def fetch_one(code: str, meta: dict[str, Any]) -> list[ResourceNode]:
            async with sem:
                try:
                    resp = await client.get(ILRU_STATE_URL.format(state=code.lower()))
                    if resp.status_code != 200:
                        return []
                    return parse_ilru_directory_html(
                        resp.text,
                        state_code=code,
                        default_city=str(meta["city"]),
                        default_lat=float(meta["center_lat"]),
                        default_lng=float(meta["center_lng"]),
                        verified_iso=verified_iso,
                        zip_coords=zip_coords,
                    )
                except httpx.HTTPError:
                    return []

        results = await asyncio.gather(
            *(fetch_one(code, meta) for code, meta in state_defaults.items())
        )
        for batch in results:
            all_nodes.extend(batch)

    return all_nodes
