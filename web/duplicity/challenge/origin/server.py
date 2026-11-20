import os
import re
import html
import hashlib
from flask import Flask, request, Response, make_response

app = Flask(__name__)

FLAG = os.environ.get("RCTF_FLAG", "Securinets{test_flag_only}")

# Template rule: cookie carries sha256(FLAG), not the raw flag.
# The bot computes the same hash from its own RCTF_FLAG env var.
ADMIN_TOKEN = hashlib.sha256(FLAG.encode("utf-8")).hexdigest()

# --- bug #2: naive RFC 7239 Forwarded-header parser -------------------------
# accepts: Forwarded: host=evil.tld
#          Forwarded: host="evil.tld"
#          Forwarded: for=1.2.3.4;host=evil.tld;proto=https
# origin trusts this to build the ABSOLUTE url of the sitewide js bundle.
# the edge cache (edge/cache_proxy.py) never includes this header in its key.
FWD_HOST_RE = re.compile(r'host="?([a-zA-Z0-9\.\-:]+)"?', re.IGNORECASE)


def resolve_asset_host():
    fwd = request.headers.get("Forwarded")
    if fwd:
        m = FWD_HOST_RE.search(fwd)
        if m:
            return m.group(1)
    return request.headers.get("Host", "localhost:8080")


PAGE = """<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>duplicity // home</title>
</head>
<body>
  <h1>welcome back{greeting}</h1>
  <p>lang: {lang}</p>
  <script src="//{asset_host}/static/app.js"></script>
  <hr>
  <form action="/submit" method="post">
    <label>URL for the moderator bot to review:
      <input name="url" size="60" placeholder="https://duplicity-<id>.ctf/">
    </label>
    <button>submit</button>
  </form>
</body>
</html>
"""


@app.route("/")
def index():
    # --- bug #1: param desync -------------------------------------------
    # origin uses MultiDict.get() (first value wins); edge cache uses
    # dict(parse_qsl()) (last value wins). ?lang=en&lang=fr caches the
    # en-rendered page under the fr key.
    lang = request.args.get("lang", "en")
    name = request.args.get("name", "")
    greeting = f", {html.escape(name)}" if name else ""
    asset_host = resolve_asset_host()

    resp = make_response(
        PAGE.format(greeting=greeting, lang=html.escape(lang), asset_host=asset_host)
    )
    resp.headers["Cache-Control"] = "public, max-age=120"
    resp.headers["Content-Type"] = "text/html"
    return resp


@app.route("/static/app.js")
def app_js():
    resp = make_response(
        "console.log('duplicity home bundle loaded, nothing to see here');"
    )
    resp.headers["Cache-Control"] = "public, max-age=300"
    resp.headers["Content-Type"] = "application/javascript"
    return resp


@app.route("/submit", methods=["POST"])
def submit():
    """Platform's bot picks up submissions from here. The bot visits
    the submitted URL with session=sha256(FLAG), which triggers the
    poisoned GET / and runs the injected XSS."""
    url = (request.form.get("url") or "").strip()
    if not url.startswith("https://"):
        return Response("only https URLs are accepted", status=400)
    # In production the platform provides the submit endpoint / queue.
    # Locally this endpoint just records it; see solve.py for a local
    # harness that simulates the visit.
    app.config.setdefault("SUBMITTED", []).append(url)
    return f"queued for bot review: {html.escape(url)}"


@app.route("/admin/dashboard")
def admin_dashboard():
    """The endgame: solver replays the stolen hash as Cookie: session=<hash>."""
    if request.cookies.get("session") != ADMIN_TOKEN:
        return Response("unauthorized", status=401)
    return FLAG


@app.route("/_internal/mint-admin-session")
def mint_admin_session():
    """LOCAL-TESTING ONLY. In production the bot sets the cookie itself
    via admin-bot.ts; this endpoint exists so you can curl the cookie
    during development. Uses the same sha256(FLAG) so /admin/dashboard
    accepts both paths."""
    resp = make_response("ok")
    resp.set_cookie("session", ADMIN_TOKEN, httponly=False, secure=False, samesite="Lax")
    return resp


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
