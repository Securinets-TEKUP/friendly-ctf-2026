"""Reference solve for Open House."""

import os
import re
import sys
import urllib.request


BASE_URL = (
    sys.argv[1]
    if len(sys.argv) > 1
    else os.environ.get("BASE_URL", "http://127.0.0.1:8080")
).rstrip("/")


def fetch(path: str) -> str:
    with urllib.request.urlopen(f"{BASE_URL}{path}", timeout=10) as response:
        return response.read().decode()


def main() -> None:
    welcome = fetch("/open-house/welcome.txt")

    match = re.search(r"`([a-z0-9-]+)` bucket.*?`([^`]+)`", welcome, re.S)
    if not match:
        raise SystemExit("could not find the closing-notes location")

    bucket, key = match.groups()
    print(fetch(f"/{bucket}/{key}").strip())


if __name__ == "__main__":
    main()
