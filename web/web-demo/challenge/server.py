import html
import os
from http.server import BaseHTTPRequestHandler, HTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        flag = html.escape(os.environ.get("RCTF_FLAG", "flag-not-injected"))
        body = f"""<!doctype html>
<html>
  <body>
    <h1>web-starter</h1>
    <p>Replace this service with the challenge application.</p>
    <p>Flag: <code>{flag}</code></p>
  </body>
</html>
"""
        payload = body.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


HTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
