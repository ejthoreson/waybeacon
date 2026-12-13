"""Unit tests for tools/check_urls.py (offline, synthetic fixtures only)."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from tools.check_urls import collect_urls


class CheckUrlsTests(unittest.TestCase):
    def test_collect_urls_extracts_shard_and_template_urls(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            data_dir = root / "waybeacon-client" / "public" / "data"
            src_dir = root / "waybeacon-client" / "src"
            data_dir.mkdir(parents=True)
            src_dir.mkdir(parents=True)

            (data_dir / "OH.json").write_text(
                json.dumps(
                    {
                        "state": "OH",
                        "nodes": [
                            {"id": "oh_1", "website": "https://example.org/clinic"},
                            {"id": "oh_2", "website": None},
                        ],
                    }
                ),
                encoding="utf-8",
            )
            (src_dir / "links.ts").write_text(
                "export const A = `https://www.findhelp.org/search_results/${safeZip}`;\n"
                "export const B = 'https://weather.gov';\n",
                encoding="utf-8",
            )

            urls = collect_urls(root)
            self.assertIn("https://example.org/clinic", urls)
            self.assertIn("https://www.findhelp.org/search_results/43215", urls)
            self.assertIn("https://weather.gov", urls)


if __name__ == "__main__":
    unittest.main()
