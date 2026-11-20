"""
Minimal edge cache simulating a misconfigured CDN/reverse-proxy sitting in
front of the origin Flask app. Deliberately vulnerable -- see server.py for
the matching origin-side bugs this was written to pair with.

Design intent (do not "fix" without re-checking the solve path):
  - cache key = path + sorted(canonical_query) + Host header only.
  - Forwarded, X-Forwarded-Host, X-Forwarded-Server, X-Forwarded-Proto are
    all FORWARDED to the origin unchanged but NONE of them are part of the
    cache key. the origin only actually *uses* `Forwarded` (bug #2).
  - canonical_query is built with urllib.parse.parse_qsl() fed into a plain
    dict() -- last value wins on duplicate keys. the origin's own query
    parsing (werkzeug MultiDict.get()) is first-value-wins (bug #1).
  - cache is shared across ALL clients. no Vary handling at all.
"""

import hashlib
import http.server
import socketserver
import time
import urllib.parse
import urllib.request
import urllib.error

ORIGIN = "http://127.0.0.1:5000"
TTL_SECONDS = 120

_cache = {}  # key -> (expires_at, status, headers_list, body_bytes)

FORWARDED_HEADERS = [
    "Forwarded",
    "X-Forwarded-Host",
    "X-Forwarded-Server",
    "X-Forwarded-Proto",
]


def cache_key(path, qs, host_header):
    canonical = dict(urllib.parse.parse_qsl(qs))  # last-value-wins
    sorted_q = "&".join(f"{k}={v}" for k, v in sorted(canonical.items()))
    raw = f"{path}?{sorted_q}|host={host_header.lower()}"
    return hashlib.sha256(raw.encode()).hexdigest()


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        self._handle(cacheable=True)

    def do_POST(self):
        self._handle(cacheable=False)

    def _handle(self, cacheable):
        parsed = urllib.parse.urlsplit(self.path)
        path, qs = parsed.path, parsed.query
        host_header = self.headers.get("Host", "")

        key = None
        if cacheable:
            key = cache_key(path, qs, host_header)
            hit = _cache.get(key)
            if hit and hit[0] > time.time():
                _, status, headers, body = hit
                self._send(status, headers + [("X-Cache", "HIT")], body)
                return

        # forward to origin, passing through every header the client sent
        # (including all of FORWARDED_HEADERS) completely unkeyed
        req_headers = {k: v for k, v in self.headers.items() if k.lower() != "host"}
        req_headers["Host"] = host_header
        body = None
        if cacheable is False:
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length) if length else None

        url = ORIGIN + self.path
        try:
            req = urllib.request.Request(
                url, data=body, headers=req_headers, method=self.command
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                status = resp.status
                resp_headers = list(resp.getheaders())
                resp_body = resp.read()
        except urllib.error.HTTPError as e:
            status = e.code
            resp_headers = list(e.headers.items())
            resp_body = e.read()

        cache_control = next(
            (v for k, v in resp_headers if k.lower() == "cache-control"), ""
        )
        if cacheable and "public" in cache_control.lower() and key:
            _cache[key] = (time.time() + TTL_SECONDS, status, resp_headers, resp_body)

        self._send(status, resp_headers + [("X-Cache", "MISS")], resp_body)

    def _send(self, status, headers, body):
        self.send_response(status)
        skip = {"content-length", "transfer-encoding", "connection"}
        for k, v in headers:
            if k.lower() not in skip:
                self.send_header(k, v)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    with socketserver.ThreadingTCPServer(("0.0.0.0", 8080), Handler) as httpd:
        httpd.allow_reuse_address = True
        httpd.serve_forever()
