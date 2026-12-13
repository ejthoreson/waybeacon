"""Pydantic v2 data contracts for WayBeacon state resource shards and graph exports.

Kept in strict lockstep with waybeacon-client/src/types/graph.ts.
"""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

ResourceCategory = Literal[
    "housing", "medical", "mental_health", "legal_rights", "food"
]
OrganizationType = Literal["federal", "state_agency", "fqhc", "nonprofit"]
RelationshipType = Literal["co_located", "referral_partner", "within_nearby_cluster"]

VALID_US_STATES = frozenset(
    {
        "AL",
        "AK",
        "AZ",
        "AR",
        "CA",
        "CO",
        "CT",
        "DE",
        "DC",
        "FL",
        "GA",
        "HI",
        "ID",
        "IL",
        "IN",
        "IA",
        "KS",
        "KY",
        "LA",
        "ME",
        "MD",
        "MA",
        "MI",
        "MN",
        "MS",
        "MO",
        "MT",
        "NE",
        "NV",
        "NH",
        "NJ",
        "NM",
        "NY",
        "NC",
        "ND",
        "OH",
        "OK",
        "OR",
        "PA",
        "RI",
        "SC",
        "SD",
        "TN",
        "TX",
        "UT",
        "VT",
        "VA",
        "WA",
        "WV",
        "WI",
        "WY",
    }
)

STREET_NUMBER_RE = re.compile(r"\b\d{1,5}\s+[A-Za-z]")


class ResourceNode(BaseModel):
    id: str = Field(..., min_length=3, description="Unique slug: {state}_{source}_{id}")
    name: str = Field(..., min_length=2)
    category: ResourceCategory
    organization_type: OrganizationType
    description_plain: str = Field(..., min_length=10)
    easy_read_bullets: list[str] = Field(default_factory=list)
    address: str = Field(..., min_length=3)
    address_confidential: bool = False
    city: str = Field(..., min_length=2)
    state: str = Field(..., min_length=2, max_length=2)
    zip_code: str = Field(..., min_length=5, max_length=10)
    latitude: float = Field(..., ge=17.0, le=72.0)
    longitude: float = Field(..., ge=-180.0, le=-64.0)
    phone: str = Field(..., min_length=3)
    website: str | None = None
    free_or_low_cost: bool = True
    no_id_required: bool = False
    no_fixed_address_allowed: bool = True
    tags: list[str] = Field(default_factory=list)
    source_name: str = Field(..., min_length=2)
    source_verified_iso: str = Field(..., min_length=10)

    @field_validator("state")
    @classmethod
    def validate_state_code(cls, value: str) -> str:
        upper = value.strip().upper()
        if upper not in VALID_US_STATES:
            raise ValueError(f"Unsupported US state/DC code: {value!r}")
        return upper

    @field_validator("website")
    @classmethod
    def validate_https_website(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip()
        if not cleaned.startswith("https://"):
            raise ValueError(f"Website must use https://, got {cleaned!r}")
        return cleaned

    @model_validator(mode="after")
    def enforce_confidential_address_safety(self) -> ResourceNode:
        if self.address_confidential and STREET_NUMBER_RE.search(self.address):
            raise ValueError(
                f"Confidential shelter {self.id!r} must not publish a street address: {self.address!r}"
            )
        return self


class ResourceEdge(BaseModel):
    source_id: str
    target_id: str
    relationship_type: RelationshipType
    distance_miles: float | None = Field(default=None, ge=0.0)


class StateGraphShard(BaseModel):
    state: str = Field(..., min_length=2, max_length=2)
    last_updated_iso: str
    nodes: list[ResourceNode]
    edges: list[ResourceEdge]

    @field_validator("state")
    @classmethod
    def validate_shard_state(cls, value: str) -> str:
        upper = value.strip().upper()
        if upper not in VALID_US_STATES:
            raise ValueError(f"Unsupported state shard code: {value!r}")
        return upper


class StateIndexEntry(BaseModel):
    code: str
    name: str
    center_lat: float
    center_lng: float
    resource_count: int
    has_shard: bool
    file_bytes: int = 0


class StatesIndex(BaseModel):
    generated_iso: str
    states: list[StateIndexEntry]
