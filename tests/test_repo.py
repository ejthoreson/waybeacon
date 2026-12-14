"""Unit tests for tools/check_repo.py using isolated synthetic repositories."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from tools.check_repo import check, forbidden_path


def _make_valid_repo(root: Path) -> None:
    (root / "AGENTS.md").write_text("# Agent instructions\n", encoding="utf-8")
    (root / "CLAUDE.md").write_text("@AGENTS.md\n", encoding="utf-8")
    (root / "PLANS.md").write_text("# Execution plans\n", encoding="utf-8")
    (root / "docs").mkdir(parents=True, exist_ok=True)
    (root / "docs" / "LOG.md").write_text("# Log\n", encoding="utf-8")
    (root / "plans").mkdir(parents=True, exist_ok=True)
    valid_plan = (
        "# Sample plan\n\n"
        "## Progress\n- [ ] item\n\n"
        "## Surprises & Discoveries\n- none\n\n"
        "## Decision Log\n- none\n\n"
        "## Outcomes & Retrospective\n"
        "Current work mode: documentation edit only\n"
        "Next action: review\n"
    )
    (root / "plans" / "MASTER_PLAN.md").write_text(valid_plan, encoding="utf-8")
    (root / "plans" / "01-m1.md").write_text(valid_plan, encoding="utf-8")


class CheckRepoTests(unittest.TestCase):
    def test_valid_synthetic_repo_passes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            self.assertEqual(check(root), [])

    def test_claude_md_must_be_exact_import(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            (root / "CLAUDE.md").write_text("extra instructions\n", encoding="utf-8")
            errors = check(root)
            self.assertTrue(any("CLAUDE.md" in e for e in errors))

    def test_plan_missing_living_section_and_work_mode_fails(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            (root / "plans" / "01-m1.md").write_text(
                "# Broken plan\n\n## Progress\n- [ ] x\n\n## Outcomes & Retrospective\nNo mode.\n",
                encoding="utf-8",
            )
            errors = check(root)
            self.assertTrue(any("Surprises & Discoveries" in e for e in errors))
            self.assertTrue(any("Decision Log" in e for e in errors))
            self.assertTrue(any("Current work mode:" in e for e in errors))

    def test_multiple_active_working_plans_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            text = (root / "plans" / "01-m1.md").read_text(encoding="utf-8")
            (root / "plans" / "02-m2.md").write_text(text, encoding="utf-8")
            errors = check(root)
            self.assertTrue(any("at most one active working plan" in e for e in errors))

    def test_broken_backtick_path_fails(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            (root / "docs" / "LOG.md").write_text(
                "See `docs/DOES-NOT-EXIST.md` for details.\n", encoding="utf-8"
            )
            errors = check(root)
            self.assertTrue(any("docs/DOES-NOT-EXIST.md" in e for e in errors))

    def test_privacy_guard_rejects_auth_db_and_analytics_packages(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            client = root / "waybeacon-client"
            client.mkdir()
            (client / "package.json").write_text(
                json.dumps(
                    {
                        "name": "waybeacon-client",
                        "dependencies": {
                            "react": "^18.3.1",
                            "@supabase/supabase-js": "^2.0.0",
                            "posthog-js": "^1.0.0",
                        },
                    }
                ),
                encoding="utf-8",
            )
            errors = check(root)
            self.assertTrue(any("@supabase/supabase-js" in e for e in errors))
            self.assertTrue(any("posthog-js" in e for e in errors))

    def test_privacy_guard_rejects_tracking_html_scripts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            client = root / "waybeacon-client"
            client.mkdir()
            (client / "index.html").write_text(
                '<script src="https://www.googletagmanager.com/gtag/js"></script>\n'
                '<link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet" />\n',
                encoding="utf-8",
            )
            errors = check(root)
            self.assertTrue(any("googletagmanager.com" in e for e in errors))
            self.assertTrue(any("fonts.googleapis.com" in e for e in errors))

    def test_privacy_guard_checks_security_headers(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _make_valid_repo(root)
            pub = root / "waybeacon-client" / "public"
            pub.mkdir(parents=True)
            (pub / "_headers").write_text(
                "/*\n  X-Frame-Options: DENY\n", encoding="utf-8"
            )
            errors = check(root)
            self.assertTrue(any("content-security-policy:" in e for e in errors))
            self.assertTrue(any("referrer-policy: no-referrer" in e for e in errors))
            self.assertTrue(any("permissions-policy:" in e for e in errors))

            (pub / "_headers").write_text(
                "/*\n"
                "  Content-Security-Policy: default-src 'self'; font-src 'self'; connect-src 'self'\n"
                "  Referrer-Policy: no-referrer\n"
                "  X-Content-Type-Options: nosniff\n"
                "  X-Frame-Options: DENY\n"
                "  Permissions-Policy: geolocation=()\n",
                encoding="utf-8",
            )
            self.assertEqual(check(root), [])

    def test_forbidden_paths_caught(self) -> None:
        self.assertTrue(forbidden_path(".env"))
        self.assertTrue(forbidden_path(".env.local"))
        self.assertTrue(forbidden_path(".claude/settings.local.json"))
        self.assertTrue(forbidden_path("OpenLantern Prompt.docx"))
        self.assertTrue(forbidden_path("Agentic-guidance-kotor-modding/AGENTS.md"))
        self.assertTrue(forbidden_path("local/raw.json"))
        self.assertFalse(forbidden_path("docs/SAFETY-PRIVACY.md"))
        self.assertFalse(forbidden_path("assets/brand/waybeacon-logo.svg"))


if __name__ == "__main__":
    unittest.main()
