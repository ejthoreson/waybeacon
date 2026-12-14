"""Deterministic repository hygiene and WayBeacon privacy/safety checks.

Run from the repository root:
    python3 tools/check_repo.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

REQUIRED_PLAN_HEADINGS = (
    "## Progress",
    "## Surprises & Discoveries",
    "## Decision Log",
    "## Outcomes & Retrospective",
)

REPO_FOLDERS = (
    "docs/",
    "plans/",
    "tools/",
    "tests/",
    "assets/",
    "waybeacon-client/",
    "pipeline/",
    ".github/",
)

# Paths intentionally referenced in plans/docs before later milestones create them.
# Remove entries as each milestone creates them.
PLANNED_PATHS = {
    "waybeacon-client/dist/",
    "waybeacon-client/dist/sw.js",
    "waybeacon-client/dist/manifest.webmanifest",
    "waybeacon-client/dist/_headers",
}

FORBIDDEN_PACKAGE_PREFIXES = (
    "@supabase/",
    "supabase",
    "firebase",
    "@firebase/",
    "@auth0/",
    "auth0",
    "aws-amplify",
    "@aws-amplify/",
    "posthog",
    "mixpanel",
    "@sentry/",
    "react-ga",
    "amplitude",
    "@amplitude/",
    "hotjar",
    "@segment/",
    "mongoose",
    "mongodb",
    "pg",
    "@aws-sdk/client-dynamodb",
)

FORBIDDEN_HTML_MARKERS = (
    "googletagmanager.com",
    "google-analytics.com",
    "gtag(",
    "static.hotjar.com",
    "cdn.mxpnl.com",
    "us.i.posthog.com",
    "browser.sentry-cdn.com",
    "cdn.segment.com",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
)

REQUIRED_SECURITY_HEADERS = (
    "content-security-policy:",
    "default-src 'self'",
    "connect-src 'self'",
    "font-src 'self'",
    "referrer-policy: no-referrer",
    "x-content-type-options: nosniff",
    "x-frame-options: deny",
    "permissions-policy:",
)

WORKING_PLAN_RE = re.compile(r"^\d{2}-.+\.md$")
BACKTICK_RE = re.compile(r"`([^`\n]+)`")


def forbidden_path(name: str) -> bool:
    """Return True if a repository-relative path must never be tracked or staged."""
    norm = name.replace("\\", "/")
    while norm.startswith("./"):
        norm = norm[2:]
    norm = norm.lstrip("/")
    parts = norm.split("/")
    base = parts[-1] if parts else norm

    if base == ".env" or base.startswith(".env."):
        return True
    if base.endswith((".pem", ".key")):
        return True
    if norm == ".claude/settings.local.json":
        return True
    if norm in {
        "OpenLantern Prompt.docx",
        "Agentic-guidance-kotor-modding.zip",
        "waybeacon_b2_7x7_soft.png",
    }:
        return True
    if parts and parts[0] in {
        "local",
        "node_modules",
        ".venv",
        "Agentic-guidance-kotor-modding",
    }:
        return True
    if "node_modules" in parts or "__pycache__" in parts:
        return True
    return bool(norm.startswith(("pipeline/.cache/", "pipeline/raw/")))


def check_claude_md(root: Path) -> list[str]:
    claude_path = root / "CLAUDE.md"
    if not claude_path.is_file():
        return ["CLAUDE.md is missing (must contain only '@AGENTS.md')."]
    content = claude_path.read_text(encoding="utf-8").strip()
    if content != "@AGENTS.md":
        return [f"CLAUDE.md must contain only '@AGENTS.md', found: {content!r}"]
    return []


def check_plans(root: Path) -> list[str]:
    errors: list[str] = []
    plans_dir = root / "plans"
    if not plans_dir.is_dir():
        return ["plans/ directory is missing."]

    working_plans: list[str] = []
    for md_file in sorted(plans_dir.glob("*.md")):
        if WORKING_PLAN_RE.match(md_file.name):
            working_plans.append(md_file.name)

        text = md_file.read_text(encoding="utf-8")
        for heading in REQUIRED_PLAN_HEADINGS:
            if not re.search(rf"^{re.escape(heading)}\s*$", text, re.MULTILINE):
                errors.append(
                    f"plans/{md_file.name}: missing required heading '{heading}'."
                )

        outcomes_match = re.search(
            r"^## Outcomes & Retrospective\s*$(.*?)(?=^## |\Z)",
            text,
            re.MULTILINE | re.DOTALL,
        )
        if outcomes_match:
            outcomes_body = outcomes_match.group(1)
            if not re.search(r"^Current work mode:\s*\S+", outcomes_body, re.MULTILINE):
                errors.append(
                    f"plans/{md_file.name}: missing 'Current work mode:' line in Outcomes & Retrospective."
                )

    if len(working_plans) > 1:
        errors.append(
            f"plans/ may hold at most one active working plan (NN-*.md); found: {', '.join(working_plans)}"
        )

    return errors


def _iter_project_markdown(root: Path) -> list[Path]:
    files: list[Path] = []
    for top in ("AGENTS.md", "CLAUDE.md", "PLANS.md", "README.md"):
        p = root / top
        if p.is_file():
            files.append(p)
    for folder in ("docs", "plans"):
        d = root / folder
        if d.is_dir():
            files.extend(sorted(d.rglob("*.md")))
    return files


def check_markdown_paths(root: Path) -> list[str]:
    errors: list[str] = []
    for md_file in _iter_project_markdown(root):
        rel_md = md_file.relative_to(root).as_posix()
        in_fence = False
        for lineno, line in enumerate(
            md_file.read_text(encoding="utf-8").splitlines(), start=1
        ):
            stripped = line.lstrip()
            if stripped.startswith("```"):
                in_fence = not in_fence
                continue
            if in_fence:
                continue
            for match in BACKTICK_RE.finditer(line):
                token = match.group(1).strip()
                if not any(token.startswith(prefix) for prefix in REPO_FOLDERS):
                    continue
                if any(ch in token for ch in (" ", "<", ">", "{", "}", "*", "|")):
                    continue
                if "NN-" in token:
                    continue
                if token in PLANNED_PATHS:
                    continue
                target = root / token
                if not target.exists():
                    errors.append(f"{rel_md}:{lineno}: path does not exist: {token}")
    return errors


def check_privacy_guard(root: Path) -> list[str]:
    errors: list[str] = []
    pkg_json = root / "waybeacon-client" / "package.json"
    if pkg_json.is_file():
        try:
            data = json.loads(pkg_json.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"waybeacon-client/package.json: invalid JSON: {exc}")
        else:
            for section in ("dependencies", "devDependencies", "optionalDependencies"):
                deps = data.get(section, {})
                if not isinstance(deps, dict):
                    continue
                for pkg_name in deps:
                    lower = pkg_name.lower()
                    if any(
                        lower == prefix or lower.startswith(prefix)
                        for prefix in FORBIDDEN_PACKAGE_PREFIXES
                    ):
                        errors.append(
                            f"waybeacon-client/package.json ({section}): prohibited privacy/auth/DB dependency '{pkg_name}'."
                        )

    index_html = root / "waybeacon-client" / "index.html"
    if index_html.is_file():
        html = index_html.read_text(encoding="utf-8").lower()
        for marker in FORBIDDEN_HTML_MARKERS:
            if marker in html:
                errors.append(
                    f"waybeacon-client/index.html: prohibited tracking/analytics marker '{marker}'."
                )

    headers_file = root / "waybeacon-client" / "public" / "_headers"
    if headers_file.is_file():
        headers_text = headers_file.read_text(encoding="utf-8").lower()
        for required in REQUIRED_SECURITY_HEADERS:
            if required not in headers_text:
                errors.append(
                    f"waybeacon-client/public/_headers: missing required privacy/security directive '{required}'."
                )

    return errors


def check_git_index(root: Path) -> list[str]:
    if not (root / ".git").exists():
        print("Git index check skipped: initialize Git first.")
        return []

    errors: list[str] = []
    for cmd in (
        ["git", "-C", str(root), "ls-files"],
        ["git", "-C", str(root), "diff", "--cached", "--name-only"],
    ):
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode != 0:
            errors.append(f"Git check failed ({' '.join(cmd)}): {proc.stderr.strip()}")
            continue
        for line in proc.stdout.splitlines():
            path = line.strip()
            if path and forbidden_path(path):
                errors.append(f"Prohibited tracked or staged path: {path}")
    return errors


def check(root: Path) -> list[str]:
    errors: list[str] = []
    errors.extend(check_claude_md(root))
    errors.extend(check_plans(root))
    errors.extend(check_markdown_paths(root))
    errors.extend(check_privacy_guard(root))
    errors.extend(check_git_index(root))
    return errors


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    errors = check(root)
    if errors:
        print("Repository hygiene checks FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1
    print("Repository hygiene checks passed (not runtime or data validation).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
