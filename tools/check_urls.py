"""Verify external HTTPS URLs in WayBeacon frontend, curated fixtures, and shards.

Run from the repository root:
    python3 tools/check_urls.py              # fast concurrent check of all core/curated/frontend URLs
    python3 tools/check_urls.py --all-shards # also check every third-party clinic URL across all 51 shards

Exits 0 if every checked URL responds with HTTP 2xx/3xx (or 403 bot-wall noted cleanly when
--allow-bot-403 is passed); exits 1 on DNS failures, TLS errors, timeouts, 404s, or 5xx.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from pathlib import Path

URL_RE = re.compile(r"https://[^\s\"'`<>)]+")
TEMPLATE_MARKERS = ("${", "{", "}")
USER_AGENT = "Mozilla/5.0 (compatible; WayBeaconLinkCheck/1.0)"


@dataclass
class UrlResult:
    url: str
    sources: list[str]
    status: int | None
    final_url: str | None
    error: str | None

    @property
    def ok(self) -> bool:
        return (
            self.error is None and self.status is not None and 200 <= self.status < 400
        )


def collect_urls(root: Path, include_all_shards: bool = False) -> dict[str, list[str]]:
    """Collect unique external HTTPS URLs from frontend source, fixtures, and (optionally) all shards."""
    found: dict[str, list[str]] = {}

    def record(url: str, source: str) -> None:
        clean = url.rstrip(".,;:")
        if any(m in clean for m in TEMPLATE_MARKERS):
            # Replace template tail with a real sample ZIP (43215) to test the real route.
            clean = re.sub(r"\$\{[^}]+\}", "43215", clean)
            clean = re.sub(r"\{[^}]+\}", "43215", clean)
        found.setdefault(clean, [])
        if source not in found[clean]:
            found[clean].append(source)

    base_fixtures = root / "pipeline" / "fixtures" / "base_programs.json"
    if base_fixtures.is_file():
        payload = json.loads(base_fixtures.read_text(encoding="utf-8"))
        for node in payload.get("curated_nodes", []):
            website = node.get("website")
            if isinstance(website, str) and website.startswith("https://"):
                record(
                    website,
                    f"pipeline/fixtures/base_programs.json ({node.get('id', 'unknown')})",
                )

    data_dir = root / "waybeacon-client" / "public" / "data"
    if data_dir.is_dir():
        for shard_file in sorted(data_dir.glob("*.json")):
            if shard_file.name == "states_index.json":
                continue
            rel = shard_file.relative_to(root).as_posix()
            payload = json.loads(shard_file.read_text(encoding="utf-8"))
            for node in payload.get("nodes", []):
                website = node.get("website")
                if not (isinstance(website, str) and website.startswith("https://")):
                    continue
                node_id = str(node.get("id", "unknown"))
                # When not sweeping all ~30k nationwide clinic websites, always verify
                # core state/federal anchor hubs and synthetic/curated shard entries.
                is_live_bulk = any(
                    tag in node_id for tag in ("_hrsa_", "_samhsa_", "_cil_", "_hud_")
                ) and not node_id.endswith(("_hub", "_intake", "_etv"))
                if include_all_shards or not is_live_bulk:
                    record(website, f"{rel} ({node_id})")

    src_dir = root / "waybeacon-client" / "src"
    if src_dir.is_dir():
        for ts_file in sorted(src_dir.rglob("*.ts*")):
            if "test" in ts_file.parts:
                continue
            rel = ts_file.relative_to(root).as_posix()
            for match in URL_RE.finditer(ts_file.read_text(encoding="utf-8")):
                record(match.group(0), rel)

    return found


def check_url(url: str, sources: list[str], timeout: float = 10.0) -> UrlResult:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
    }
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return UrlResult(
                    url=url,
                    sources=sources,
                    status=resp.status,
                    final_url=resp.geturl(),
                    error=None,
                )
        except urllib.error.HTTPError as exc:
            # Some sites reject HEAD with 403/405/501; fall through to GET once.
            if method == "HEAD" and exc.code in (400, 403, 405, 406, 501):
                continue
            return UrlResult(
                url=url,
                sources=sources,
                status=exc.code,
                final_url=exc.geturl(),
                error=f"HTTP {exc.code} {exc.reason}",
            )
        except Exception as exc:  # noqa: BLE001
            if method == "HEAD":
                continue
            return UrlResult(
                url=url,
                sources=sources,
                status=None,
                final_url=None,
                error=str(exc),
            )
    return UrlResult(
        url=url, sources=sources, status=None, final_url=None, error="Unknown failure"
    )


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Verify external HTTPS URLs in WayBeacon."
    )
    parser.add_argument(
        "--allow-bot-403",
        action="store_true",
        help="Treat HTTP 403 responses (e.g. Cloudflare bot protection) as warnings rather than failures.",
    )
    parser.add_argument(
        "--all-shards",
        action="store_true",
        help="Also verify every third-party local clinic website across all 51 shards.",
    )
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    urls = collect_urls(root, include_all_shards=args.all_shards)
    print(f"Checking {len(urls)} unique external URLs...")

    results: list[UrlResult] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        future_map = {
            pool.submit(check_url, url, sources): url for url, sources in urls.items()
        }
        for fut in as_completed(future_map):
            results.append(fut.result())

    results.sort(key=lambda r: r.url)
    failures: list[UrlResult] = []
    warnings: list[UrlResult] = []
    for res in results:
        tag = "OK"
        if not res.ok:
            if args.allow_bot_403 and res.status == 403:
                tag = "WARN-403"
                warnings.append(res)
            else:
                tag = "FAIL"
                failures.append(res)
        detail = f"HTTP {res.status}" if res.status else (res.error or "ERROR")
        if res.final_url and res.final_url != url_base(res.url):
            detail += f" -> {res.final_url}"
        sample_sources = ", ".join(res.sources[:3])
        if len(res.sources) > 3:
            sample_sources += f", +{len(res.sources) - 3} more"
        print(f"  [{tag:8}] {res.url} ({detail})  [{sample_sources}]")

    print(
        f"\nSummary: {len(urls) - len(failures) - len(warnings)} OK, "
        f"{len(warnings)} warnings, {len(failures)} failed."
    )
    return 1 if failures else 0


def url_base(url: str) -> str:
    return url


if __name__ == "__main__":
    sys.exit(main())
