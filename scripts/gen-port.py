#!/usr/bin/env python3
"""Generate one TCP port unused by the challenge manifests and local host."""

from __future__ import annotations

import socket
import secrets
from pathlib import Path

import yaml


def port_available(port: int) -> bool:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind(("0.0.0.0", port))
        return True
    except OSError:
        return False
    finally:
        sock.close()


def challenge_ports(root: Path) -> set[int]:
    ports: set[int] = set()
    for path in sorted(root.glob("**/kona.y*")):
        if "templates" in path.parts or "solution" in path.parts:
            continue
        try:
            document = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        except (OSError, yaml.YAMLError):
            continue

        for challenge in document.get("challenges") or []:
            instancer = challenge.get("instancerConfig") or {}
            services = ((instancer.get("config") or {}).get("services") or {})
            for service in services.values():
                for value in service.get("expose") or []:
                    ports.add(int(value))

            for endpoint in instancer.get("expose") or []:
                if endpoint.get("containerPort"):
                    ports.add(int(endpoint["containerPort"]))
                public_port = {
                    "http": 80,
                    "https": 443,
                    "tcp": 1337,
                    "tcp-ssl": 1337,
                }.get(endpoint.get("kind"))
                if public_port:
                    ports.add(public_port)
    return ports


def main() -> int:
    used = challenge_ports(Path.cwd())
    candidates = list(range(8000, 65536))
    secrets.SystemRandom().shuffle(candidates)
    for port in candidates:
        if port not in used and port_available(port):
            print(port)
            return 0
    print("No unused port found between 8000 and 65535")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())