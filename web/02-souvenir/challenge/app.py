import os
import socket
import threading
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

from flask import Flask, request, render_template_string

app = Flask(__name__)

FLAG = os.environ.get("RCTF_FLAG") or os.environ.get("FLAG") or "Securinets{f4k3_fl4g_f0r_t3st1ng}"

INTERNAL_PORT = 8081

# --- Naive SSRF filter -------------------------------------------------------
# The dev "blocked loopback" by denylisting the obvious spellings only.
BLOCKED_HOSTS = {"localhost", "127.0.0.1", "0.0.0.0", "::1", "[::]", "::"}


def is_blocked(url: str):
    try:
        parsed = urllib.parse.urlparse(url)
    except Exception:
        return True, "could not parse URL"
    if parsed.scheme not in ("http", "https"):
        return True, "only http/https URLs are allowed"
    host = (parsed.hostname or "").lower()
    if host in BLOCKED_HOSTS:
        return True, "nice try — internal addresses are not allowed"
    return False, None


# --- Internal metadata / flag service (IPv4 loopback only) --------------------
class InternalHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.rstrip("/") == "/flag":
            body = FLAG.encode()
        else:
            body = b"postcard internal metadata service\navailable: /flag\n"
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


def start_internal():
    # Bound to loopback only — never exposed to the outside.
    try:
        server = HTTPServer(("127.0.0.1", INTERNAL_PORT), InternalHandler)
    except OSError:
        return  # another worker already owns the port
    server.serve_forever()


_booted = False


def boot_internal_once():
    global _booted
    if _booted:
        return
    _booted = True
    threading.Thread(target=start_internal, daemon=True).start()


# Start the internal service on import so it runs under gunicorn workers too.
boot_internal_once()


# --- Public image-fetch feature ----------------------------------------------
PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Postcard — Souvenir uploader</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Poppins', system-ui, sans-serif; color: #1d2b3a;
           background: linear-gradient(160deg,#eaf3fb,#dfeefc); min-height: 100vh; }
    header { background: linear-gradient(120deg,#0f4c75,#1b6ca8); color: #fff; padding: 30px 32px 54px;
             box-shadow: 0 4px 20px rgba(15,76,117,.25); position: relative; overflow: hidden; }
    header .scene { position: absolute; inset: 0; opacity: .25; width: 100%; height: 100%; }
    header .photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .35; }
    header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; position: relative; }
    header p { margin: 6px 0 0; opacity: .9; position: relative; }
    main { max-width: 680px; margin: -32px auto 0; padding: 0 20px 48px; position: relative; }
    .panel { background: #fff; border-radius: 18px; padding: 26px; box-shadow: 0 10px 30px rgba(20,50,80,.12); }
    label { display: block; font-weight: 600; margin-bottom: 8px; }
    input[type=url] { width: 100%; padding: 13px; border: 1px solid #c3d2de; border-radius: 10px;
                      font-size: 1rem; font-family: inherit; }
    input[type=url]:focus { outline: none; border-color: #1b6ca8; box-shadow: 0 0 0 3px rgba(27,108,168,.15); }
    .btn { margin-top: 16px; padding: 12px 24px; border: 0; border-radius: 10px; font-family: inherit;
           font-weight: 600; background: linear-gradient(120deg,#1b6ca8,#2e9bd6); color: #fff; font-size: 1rem;
           cursor: pointer; box-shadow: 0 4px 12px rgba(27,108,168,.35); transition: transform .08s; }
    .btn:active { transform: scale(.98); }
    .out { margin-top: 22px; }
    .out h3 { margin-top: 0; color: #0f4c75; }
    pre { background: #0f1f2e; color: #7CFC98; padding: 16px; border-radius: 12px; overflow-x: auto;
          white-space: pre-wrap; word-break: break-all; font-family: ui-monospace, monospace; }
    .err { color: #b00020; }
    .hint { font-size: .85rem; color: #6b8196; margin-top: 8px; }
    footer { text-align: center; padding: 22px; font-size: .82rem; color: #6b8196; }
  </style>
</head>
<body>
  <header>
    <svg class="scene" viewBox="0 0 800 160" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <circle cx="680" cy="48" r="34" fill="#fff"/>
      <rect x="60" y="96" width="80" height="64" fill="#fff"/>
      <rect x="160" y="78" width="96" height="82" fill="#fff"/>
      <path d="M160 78 Q208 40 256 78 Z" fill="#fff"/>
      <rect x="300" y="104" width="70" height="56" fill="#fff"/>
      <rect x="420" y="70" width="14" height="90" fill="#fff"/>
    </svg>
    <img class="photo" alt="" loading="lazy"
         src="https://loremflickr.com/1200/300/travel,postcard/all?lock=3"
         onerror="this.style.display='none'">
    <h1>✉ Postcard — Souvenir uploader</h1>
    <p>Grab a destination photo from the web for your postcard</p>
  </header>
  <main>
    <div class="panel">
      <form method="POST">
        <label for="url">Image URL</label>
        <input id="url" name="url" type="url" placeholder="https://example.com/beach.jpg"
               value="{{ url_value }}" required>
        <p class="hint">We fetch the image server-side and attach it to your card.</p>
        <button class="btn" type="submit">Fetch photo</button>
      </form>
      {% if result is not none %}
      <div class="out">
        <h3>Fetched {{ fetched_bytes }} bytes from your URL</h3>
        <pre>{{ result }}</pre>
      </div>
      {% endif %}
      {% if error %}
      <div class="out"><h3 class="err">Could not fetch</h3><p>{{ error }}</p></div>
      {% endif %}
    </div>
  </main>
  <footer>© 2026 Postcard · internal services are firewalled, don't even try 😉</footer>
</body>
</html>"""


@app.route("/", methods=["GET", "POST"])
def index():
    result = None
    error = None
    fetched_bytes = 0
    url_value = ""

    if request.method == "POST":
        url_value = request.form.get("url", "").strip()
        blocked, reason = is_blocked(url_value)
        if blocked:
            error = reason
        else:
            try:
                req = urllib.request.Request(url_value, headers={"User-Agent": "PostcardFetcher/1.0"})
                with urllib.request.urlopen(req, timeout=4) as resp:
                    data = resp.read(4096)
                fetched_bytes = len(data)
                try:
                    result = data.decode("utf-8", "replace")
                except Exception:
                    result = repr(data[:200])
            except Exception as e:
                error = f"{type(e).__name__}: {e}"

    return render_template_string(
        PAGE, result=result, error=error, fetched_bytes=fetched_bytes, url_value=url_value,
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080)
