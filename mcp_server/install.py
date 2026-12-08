"""One-command installer for fluent-mcp and fluent-teacher skill across AI agents."""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SKILL_SOURCE = REPO_ROOT / ".agents" / "skills" / "fluent-teacher"
DEFAULT_BACKEND_URL = "https://agrse-fluent-english-backend.hf.space"


def build_mcp_entry(backend_url: str, email: str = "", password: str = "") -> dict:
    env = {
        "FLUENT_BACKEND_URL": backend_url.rstrip("/"),
        "PYTHONPATH": str(REPO_ROOT),
    }
    if email:
        env["FLUENT_EMAIL"] = email
    if password:
        env["FLUENT_PASSWORD"] = password
    return {
        "command": sys.executable,
        "args": ["-m", "mcp_server.server"],
        "cwd": str(REPO_ROOT),
        "env": env,
    }


def _target_paths(home: Path) -> dict[str, dict[str, Path]]:
    return {
        "antigravity": {
            "mcp": home / ".gemini" / "antigravity" / "mcp_config.json",
            "skill": home / ".gemini" / "config" / "skills" / "fluent-teacher",
        },
        "claude": {
            "mcp": home / ".claude.json",
            "skill": home / ".claude" / "skills" / "fluent-teacher",
        },
        "cursor": {
            "mcp": home / ".cursor" / "mcp.json",
            "skill": home / ".cursor" / "skills" / "fluent-teacher",
        },
        "codex": {
            "mcp": home / ".codex" / "config.toml",
            "skill": home / ".agents" / "skills" / "fluent-teacher",
        },
    }


def _upsert_json_mcp(config_path: Path, entry: dict, dry_run: bool) -> str:
    data = {}
    if config_path.exists():
        raw = config_path.read_text(encoding="utf-8").strip()
        if raw:
            data = json.loads(raw)
    servers = data.setdefault("mcpServers", {})
    servers["fluent-mcp"] = entry
    rendered = json.dumps(data, indent=2, ensure_ascii=False)
    if not dry_run:
        config_path.parent.mkdir(parents=True, exist_ok=True)
        config_path.write_text(rendered + "\n", encoding="utf-8")
    return rendered


def _upsert_codex_toml(config_path: Path, entry: dict, dry_run: bool) -> str:
    cmd = entry["command"].replace("\\", "\\\\")
    cwd = entry["cwd"].replace("\\", "\\\\")
    env_pairs = ", ".join(
        f'{k} = "{v.replace(chr(92), chr(92) * 2)}"' for k, v in entry["env"].items()
    )
    block = (
        "\n[mcp_servers.fluent-mcp]\n"
        f'command = "{cmd}"\n'
        'args = ["-m", "mcp_server.server"]\n'
        f'cwd = "{cwd}"\n'
        f"env = {{ {env_pairs} }}\n"
    )
    existing = config_path.read_text(encoding="utf-8") if config_path.exists() else ""
    if "[mcp_servers.fluent-mcp]" in existing:
        return existing
    updated = existing.rstrip() + "\n" + block if existing.strip() else block.lstrip()
    if not dry_run:
        config_path.parent.mkdir(parents=True, exist_ok=True)
        config_path.write_text(updated, encoding="utf-8")
    return updated


def install(
    targets: list[str],
    backend_url: str,
    email: str = "",
    password: str = "",
    install_skill: bool = True,
    dry_run: bool = False,
    home_dir: Path | None = None,
) -> list[str]:
    home = home_dir or Path.home()
    paths = _target_paths(home)
    entry = build_mcp_entry(backend_url=backend_url, email=email, password=password)
    summary: list[str] = []

    for target in targets:
        if target not in paths:
            raise ValueError(f"Unknown target '{target}'. Choose from: {list(paths)}")
        mcp_path = paths[target]["mcp"]
        if target == "codex":
            _upsert_codex_toml(mcp_path, entry, dry_run=dry_run)
        else:
            _upsert_json_mcp(mcp_path, entry, dry_run=dry_run)
        summary.append(f"[{target}] MCP config -> {mcp_path}")

        if install_skill and SKILL_SOURCE.exists():
            skill_dest = paths[target]["skill"]
            if not dry_run:
                skill_dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copytree(SKILL_SOURCE, skill_dest, dirs_exist_ok=True)
            summary.append(f"[{target}] Skill -> {skill_dest}")

    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Install fluent-mcp and fluent-teacher skill.")
    parser.add_argument(
        "--target",
        choices=["antigravity", "codex", "claude", "cursor", "all"],
        default="antigravity",
        help="Target AI agent client",
    )
    parser.add_argument("--backend-url", default=DEFAULT_BACKEND_URL)
    parser.add_argument("--email", default="", help="Optional educator email for auto-login")
    parser.add_argument("--password", default="", help="Optional educator password for auto-login")
    parser.add_argument("--no-skill", action="store_true", help="Only install MCP config, skip skill copy")
    parser.add_argument("--dry-run", action="store_true", help="Print actions without writing files")
    args = parser.parse_args()

    targets = ["antigravity", "codex", "claude", "cursor"] if args.target == "all" else [args.target]
    actions = install(
        targets=targets,
        backend_url=args.backend_url,
        email=args.email,
        password=args.password,
        install_skill=not args.no_skill,
        dry_run=args.dry_run,
    )
    prefix = "[DRY RUN] " if args.dry_run else ""
    for line in actions:
        print(f"{prefix}{line}")


if __name__ == "__main__":
    main()
