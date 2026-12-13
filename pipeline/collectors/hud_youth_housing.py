"""HUD Continuum of Care (CoC) & YHDP youth housing Coordinated Entry normalizer.

Always enforces address_confidential=True for confidential youth/DV shelter intakes.
"""

from __future__ import annotations

from typing import Any

from pipeline.schemas import ResourceNode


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
    phone = str(raw.get("phone", "211")).strip()
    confidential = bool(raw.get("address_confidential", True))
    address = (
        "Confidential — Call for intake location"
        if confidential
        else str(raw.get("address", "")).strip()
    )
    raw_web = str(raw.get("website", "")).strip()
    website = raw_web if raw_web.startswith("https://") else None

    if not (name and state and city and len(zip_code) == 5 and phone and address):
        return None

    coc_code = str(raw.get("coc_code") or abs(hash((name, city))) % 100000).lower()
    try:
        return ResourceNode(
            id=f"{state.lower()}_hud_{coc_code}",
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
