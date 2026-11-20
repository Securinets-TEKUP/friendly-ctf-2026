#!/usr/bin/env python3
"""Validate local rCTF challenge conventions before a manual kona sync."""

from __future__ import annotations

import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {
    "challenges",
    "node_modules",
    ".git",
    ".venv",
    "solution",
    "scripts",
    "templates",
}
FLAG_RE = re.compile(r"^Securinets\{[^{}\s]+\}$")
errors: list[str] = []
seen: dict[str, dict[str, Path]] = {
    "name": {},
    "integration": {},
    "image": {},
}


def report(path: Path, message: str) -> None:
    errors.append(f"{path.relative_to(ROOT)}: {message}")


def unique(kind: str, value: str, path: Path) -> None:
    previous = seen[kind].get(value)
    if previous:
        report(
            path,
            f"duplicate {kind} {value!r}; already used by {previous.relative_to(ROOT)}",
        )
    else:
        seen[kind][value] = path


def flag_entries(raw: object) -> list[object]:
    if isinstance(raw, list):
        return raw
    return [raw] if raw else []


def check_flag(path: Path, challenge: Path, entry: object) -> None:
    if isinstance(entry, str):
        value = entry
    elif isinstance(entry, dict) and entry.get("provider") == "flags/dynamic":
        value = (entry.get("config") or {}).get("base", "")
    elif isinstance(entry, dict) and "file" in entry:
        flag_path = challenge / entry["file"]
        if not flag_path.is_file():
            report(path, f"flag file not found: {entry['file']}")
            return
        value = flag_path.read_text(encoding="utf-8").strip()
    else:
        return

    if "REPLACE_ME" in value or "__" in value:
        report(path, "flag still contains a placeholder")
    elif not FLAG_RE.match(value):
        report(path, f"flag does not match Securinets{{content}} format: {value!r}")


def check_admin_bot(path: Path, challenge: Path, admin_bot: dict) -> None:
    """Validates the admin-bot.ts file for common pitfalls."""
    bot_file = admin_bot.get("file")
    if not bot_file:
        report(path, "adminBot is defined but missing 'file'")
        return

    bot_path = challenge / bot_file
    if not bot_path.is_file():
        report(path, f"adminBot file not found: {bot_file}")
        return

    content = bot_path.read_text(encoding="utf-8")

    # 1. Catch forbidden Node.js imports which crash the rCTF sandbox
    if re.search(r"from\s+['\"]node:", content) or re.search(
        r"require\(['\"]node:", content
    ):
        report(bot_path, "forbidden 'node:*' import found. Use Web Crypto API instead.")

    # 2. Catch missing httpOnly: false (required for XSS cookie theft)
    if (
        "setCookie" in content
        and "httpOnly: false" not in content
        and "httpOnly:False" not in content
    ):
        report(
            bot_path,
            "setCookie is used but 'httpOnly: false' is missing. Players won't be able to steal the cookie.",
        )

    # 3. Ensure Web Crypto is used if sha256 is present
    if "sha256" in content.lower() and "crypto.subtle" not in content:
        report(
            bot_path,
            "sha256 mentioned but 'crypto.subtle' not found. Did you use a forbidden library?",
        )


def check_challenge(path: Path, challenge: Path, category: Path, config: dict) -> None:
    required = ("category", "name", "author", "description", "flags")
    for key in required:
        if not config.get(key):
            report(path, f"missing {key!r}")

    if config.get("category") != category.name:
        report(path, f"category must be {category.name!r}")
    if config.get("name"):
        unique("name", config["name"], path)

    entries = flag_entries((config.get("flags") or {}).get("rctf"))
    for entry in entries:
        check_flag(path, challenge, entry)

    # --- NEW: Admin Bot Validation ---
    admin_bot = config.get("adminBot")
    if admin_bot:
        check_admin_bot(path, challenge, admin_bot)

    attachments = config.get("attachments") or {}
    files = (
        attachments if isinstance(attachments, list) else attachments.get("files", [])
    )
    for item in files:
        attachment = challenge / item
        if not attachment.exists():
            report(path, f"attachment not found: {item}")
        if "solution" in Path(item).parts:
            report(path, f"solution must not be an attachment: {item}")

    if (challenge / "handout" / "PUT_FILES_HERE.txt").exists():
        report(path, "remove handout/PUT_FILES_HERE.txt before release")

    instancer = config.get("instancerConfig") or {}
    dynamic = any(
        isinstance(entry, dict) and entry.get("provider") == "flags/dynamic"
        for entry in entries
    )
    if dynamic and not instancer:
        report(path, "dynamic flags require instancerConfig")

    integration = instancer.get("challengeIntegrationId")
    if integration:
        unique("integration", integration, path)

    services = (instancer.get("config") or {}).get("services") or {}
    if dynamic:
        for service_name, service in services.items():
            environment = service.get("environment") or {}
            if environment.get("RCTF_FLAG") != "$RCTF_FLAG":
                report(path, f"service {service_name!r} must map RCTF_FLAG")
            if environment.get("RCTF_FLAGS") != "$RCTF_FLAGS":
                report(path, f"service {service_name!r} must map RCTF_FLAGS")


def check_deployment(path: Path, challenge: Path, deployment: dict) -> None:
    for image in deployment.get("images", []):
        name = image.get("name")
        if name:
            unique("image", name, path)
        context = challenge / image.get("path", ".")
        dockerfile = (
            challenge / image["dockerfile"]
            if image.get("dockerfile")
            else context / "Dockerfile"
        )
        if not dockerfile.is_file():
            report(path, f"Dockerfile not found: {dockerfile.relative_to(ROOT)}")


def main() -> int:
    for category in sorted(ROOT.iterdir()):
        if (
            not category.is_dir()
            or category.name in EXCLUDED
            or category.name.startswith(".")
        ):
            continue
        for challenge in sorted(category.iterdir()):
            if not challenge.is_dir():
                continue
            config_path = next(
                (
                    challenge / name
                    for name in ("kona.yaml", "kona.yml")
                    if (challenge / name).is_file()
                ),
                None,
            )
            if config_path is None:
                report(challenge, "missing kona.yaml")
                continue
            try:
                document = yaml.safe_load(config_path.read_text(encoding="utf-8")) or {}
            except yaml.YAMLError as exc:
                report(config_path, f"invalid YAML: {exc}")
                continue
            for config in document.get("challenges") or []:
                check_challenge(config_path, challenge, category, config)
            check_deployment(config_path, challenge, document)

    if errors:
        print("\n".join(errors))
        return 1
    print("All challenges look fine.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
