import base64
import json
import os
import sys
import threading
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

from flask import Flask, abort, render_template, request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder=os.path.join(BASE_DIR, "static"),
            template_folder=os.path.join(BASE_DIR, "templates"))

FLAG = os.environ.get("RCTF_FLAG") or os.environ.get("FLAG") or "Securinets{f4k3_fl4g_f0r_t3st1ng}"

INTERNAL_PORT = 8081

with open(os.path.join(BASE_DIR, "destinations.json"), encoding="utf-8") as fh:
    DESTINATIONS = json.load(fh)
with open(os.path.join(BASE_DIR, "credits.json"), encoding="utf-8") as fh:
    CREDITS = json.load(fh)
BY_ID = {d["id"]: d for d in DESTINATIONS}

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


# --- Server-side photo fetcher -----------------------------------------------
MAX_IMAGE_BYTES = 3 * 1024 * 1024   # images up to 3 MB are rendered on the card
MAX_TEXT_PREVIEW = 4096             # non-image responses: show the first 4 KB


def fetch_url(url):
    """Fetch `url` server-side. Returns a dict describing what came back."""
    req = urllib.request.Request(url, headers={"User-Agent": "PostcardFetcher/1.0"})
    with urllib.request.urlopen(req, timeout=4) as resp:
        data = resp.read(MAX_IMAGE_BYTES + 1)
        ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        status = getattr(resp, "status", 200)
    out = {"status": status, "content_type": ctype or "unknown", "bytes": len(data), "image": None, "text": None}
    if ctype.startswith("image/") and len(data) <= MAX_IMAGE_BYTES:
        out["image"] = f"data:{ctype};base64,{base64.b64encode(data).decode()}"
    else:
        out["text"] = data[:MAX_TEXT_PREVIEW].decode("utf-8", "replace")
    return out


# --- Pages ---------------------------------------------------------------------
@app.context_processor
def inject_globals():
    return {"destinations": DESTINATIONS, "credits": CREDITS}


@app.route("/")
def home():
    return render_template("home.html", page="home")


@app.route("/destinations")
def destinations():
    return render_template("destinations.html", page="destinations")


@app.route("/destinations/<dest_id>")
def destination(dest_id):
    d = BY_ID.get(dest_id) or abort(404)
    return render_template("destination.html", page="destinations", d=d)


@app.route("/about")
def about():
    return render_template("about.html", page="about")


@app.route("/help")
def help_page():
    return render_template("help.html", page="help")


@app.route("/credits")
def credits_page():
    return render_template("credits.html", page="credits")


@app.route("/studio", methods=["GET", "POST"])
@app.route("/", methods=["POST"])          # legacy endpoint, kept for old clients
def studio():
    ctx = {
        "page": "studio", "url_value": "", "result": None, "error": None,
        "message": "", "recipient": "", "preset": None, "source": None,
    }
    preset_id = request.values.get("photo")
    if preset_id in BY_ID:
        ctx["preset"] = BY_ID[preset_id]

    if request.method == "POST":
        ctx["message"] = request.form.get("message", "")[:280]
        ctx["recipient"] = request.form.get("recipient", "")[:80]
        url_value = request.form.get("url", "").strip()
        ctx["url_value"] = url_value
        if url_value:
            blocked, reason = is_blocked(url_value)
            if blocked:
                ctx["error"] = reason
            else:
                try:
                    ctx["result"] = fetch_url(url_value)
                    ctx["source"] = url_value
                except Exception as e:
                    ctx["error"] = f"{type(e).__name__}: {e}"
        elif not ctx["preset"]:
            ctx["error"] = "Paste an image URL or pick a photo from our library."

    return render_template("studio.html", **ctx)


@app.errorhandler(404)
def not_found(_):
    return render_template("404.html", page=None), 404


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    app.run(host="0.0.0.0", port=port, threaded=True)
