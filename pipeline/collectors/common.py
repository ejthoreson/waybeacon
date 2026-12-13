"""Shared polite HTTP utilities for WayBeacon federal open-data collectors."""

from __future__ import annotations

import asyncio
import time
from typing import Any, Self

import httpx

USER_AGENT = "WayBeaconBot/1.0 (+https://waybeacon.org)"
MIN_REQUEST_GAP_SECONDS = 2.0


class PoliteHttpClient:
    """Rate-limited async HTTP client that respects >= 2s spacing and stops on 403/429."""

    def __init__(
        self, min_gap_seconds: float = MIN_REQUEST_GAP_SECONDS, timeout: float = 15.0
    ):
        self.min_gap_seconds = min_gap_seconds
        self.timeout = timeout
        self._last_request_monotonic = 0.0
        self._client = httpx.AsyncClient(
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json,text/html;q=0.9",
            },
            timeout=timeout,
            follow_redirects=True,
        )

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(self, *args: object) -> None:
        await self._client.aclose()

    async def get(
        self, url: str, params: dict[str, Any] | None = None
    ) -> httpx.Response | None:
        now = time.monotonic()
        elapsed = now - self._last_request_monotonic
        if elapsed < self.min_gap_seconds:
            await asyncio.sleep(self.min_gap_seconds - elapsed)
        self._last_request_monotonic = time.monotonic()

        try:
            resp = await self._client.get(url, params=params)
        except httpx.HTTPError:
            return None

        if resp.status_code in (403, 429):
            # Never bypass rate limits or bot walls.
            return None
        if resp.status_code >= 400:
            return None
        return resp
