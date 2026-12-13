"""ACL / ILRU Centers for Independent Living (CIL) polite directory parser."""

from __future__ import annotations

import re

from bs4 import BeautifulSoup

from pipeline.schemas import ResourceNode

PHONE_RE = re.compile(r"\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}")
ZIP_RE = re.compile(r"\b\d{5}\b")


def parse_ilru_directory_html(
    html: str,
    state_code: str,
    default_city: str,
    default_lat: float,
    default_lng: float,
    verified_iso: str,
) -> list[ResourceNode]:
    """Extract validated CIL entries from an ILRU state directory HTML fragment."""
    soup = BeautifulSoup(html, "html.parser")
    nodes: list[ResourceNode] = []
    state = state_code.upper()

    for idx, block in enumerate(soup.select(".views-row, .cil-entry"), start=1):
        title_el = block.select_one("h2, h3, .cil-name, strong")
        if title_el is None:
            continue
        name = title_el.get_text(" ", strip=True)
        text = block.get_text(" ", strip=True)
        phone_match = PHONE_RE.search(text)
        zip_match = ZIP_RE.search(text)
        if not (name and phone_match and zip_match):
            continue

        link_el = block.select_one("a[href^='https://']")
        website = (
            str(link_el["href"]).strip()
            if link_el and link_el.has_attr("href")
            else None
        )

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
                    address=f"Local CIL Office ({default_city}, {state})",
                    address_confidential=False,
                    city=default_city,
                    state=state,
                    zip_code=zip_match.group(0),
                    latitude=default_lat,
                    longitude=default_lng,
                    phone=phone_match.group(0),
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
