#!/usr/bin/env python3
"""Release IFM 2/3 globally after the preceding challenge receives a solve."""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen


SERIES = (("ifm-1", "ifm-2"), ("ifm-2", "ifm-3"))


class RCTFClient:
    def __init__(self) -> None:
        self.base_url = os.environ.get("RCTF_API_URL", "").rstrip("/")
        self.token = os.environ.get("RCTF_TOKEN", "")
        if not self.base_url or not self.token:
            raise ValueError("Set RCTF_API_URL and RCTF_TOKEN in the environment.")

        parsed = urlparse(self.base_url)
        local_hosts = {"localhost", "127.0.0.1", "::1"}
        if parsed.scheme != "https" and parsed.hostname not in local_hosts:
            raise ValueError("RCTF_API_URL must use HTTPS outside localhost.")

    def request(self, challenge_id: str, method: str = "GET", body: dict | None = None) -> dict:
        url = f"{self.base_url}/api/v2/admin/challs/{quote(challenge_id, safe='')}"
        payload = None if body is None else json.dumps(body).encode("utf-8")
        request = Request(
            url,
            data=payload,
            method=method,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Accept": "application/json",
                **({"Content-Type": "application/json"} if payload is not None else {}),
            },
        )
        try:
            with urlopen(request, timeout=15) as response:
                envelope = json.load(response)
        except HTTPError as exc:
            raise RuntimeError(f"rCTF API returned HTTP {exc.code} for {challenge_id}.") from exc
        except URLError as exc:
            raise RuntimeError(f"Could not reach the rCTF API: {exc.reason}") from exc

        if not isinstance(envelope, dict) or not isinstance(envelope.get("data"), dict):
            raise RuntimeError(f"Unexpected rCTF response for {challenge_id}.")
        return envelope["data"]

    def solve_count(self, challenge_id: str) -> int:
        challenge = self.request(challenge_id)
        count = challenge.get("solveCount")
        if not isinstance(count, int) or count < 0:
            raise RuntimeError(f"rCTF did not return a solveCount for {challenge_id}.")
        return count

    def unhide(self, challenge_id: str) -> None:
        self.request(challenge_id, method="PUT", body={"data": {"hidden": False}})


def advance(client: RCTFClient) -> bool:
    changed = False
    for prerequisite, next_stage in SERIES:
        if client.solve_count(prerequisite) == 0:
            continue
        target = client.request(next_stage)
        if target.get("hidden") is True:
            client.unhide(next_stage)
            print(f"Released {next_stage} after the first solve of {prerequisite}.", flush=True)
            changed = True
    return changed


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--once", action="store_true", help="check and release stages once")
    parser.add_argument("--interval", type=int, default=30, help="poll interval in seconds")
    args = parser.parse_args()
    if args.interval < 5:
        parser.error("--interval must be at least 5 seconds")

    try:
        client = RCTFClient()
        while True:
            advance(client)
            if args.once:
                return 0
            time.sleep(args.interval)
    except (ValueError, RuntimeError) as exc:
        print(f"IFM unlock worker: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
