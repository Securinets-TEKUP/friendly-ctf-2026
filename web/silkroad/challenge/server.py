import hashlib
import os

from flask import Flask, Response, abort, request

# ---------------------------------------------------------------------------
# config
# ---------------------------------------------------------------------------
FLAG = os.environ.get("RCTF_FLAG", "Securinets{local_test_flag}")
app = Flask(__name__, static_folder=None)

# ---------------------------------------------------------------------------
# users
# ---------------------------------------------------------------------------
USERNAMES = [
    "admin",
    "support",
    "moderator",
    "dark_market_staff",
    "xXx_drug_lord_xXx",
    "carder_king",
    "0day_dealer",
    "cryptoqueen",
    "silkroad_vendor_01",
    "silkroad_vendor_02",
    "anonymous_buyer",
    "ledger_lord",
    "dark_pool",
    "hackerman",
    "w0nd3r",
]

# ---------------------------------------------------------------------------
# chats
# ---------------------------------------------------------------------------
def chat_id(a, b):
    return hashlib.sha256(f"{a}_{b}".encode()).hexdigest()


CHATS = {}


def add_chat(a, b, messages):
    CHATS[chat_id(a, b)] = {"participants": (a, b), "messages": messages}


# THE FLAG CHAT
add_chat("admin", "ledger_lord", [
    ("admin",       "honeypot accounts are working well. The new script logs everything now."),
    ("ledger_lord", "how many did we catch this week?"),
    ("admin",       "3 more yesterday. Two from that amsterdam kid, one from a bot."),
    ("ledger_lord", "are they getting suspicious?"),
    ("admin",       "nah. they're still trying to beat some chess bot lol. totally clueless."),
    ("ledger_lord", "we should be more careful. one got close last month."),
    ("admin",       "relax, this channel is hashed. nobody can find it without the notes."),
    ("ledger_lord", "what about that kid on the forum asking questions about the API?"),
    ("admin",       "already got his IP. he's in amsterdam though, nothing we can do from here."),
    ("ledger_lord", "what about the ledger? are we clean?"),
    ("admin",       "cleaned last week. everything's clean. no traces."),
    ("ledger_lord", "good. keep it that way."),
    ("admin",       "btw here's the new flag in case you need it for the sting op tomorrow:"),
    ("admin",       FLAG),
    ("admin",       "don't paste it anywhere, especially not into the forum. mods are watching."),
    ("ledger_lord", "understood. deleting this chat after."),
    ("admin",       "cool. talk later."),
])

# Demo support chat
add_chat("guest", "support", [
    ("guest",   "hi, where's my order #4471?"),
    ("support", "sir, this is not the support channel for that."),
    ("support", "please open a ticket at /tickets (currently down)."),
    ("guest",   "how do i open a ticket if the page is down?"),
    ("support", "not my problem."),
])

# Decoys
DECOYS = {
    "support": [
        ("support", "flag check?"),
        ("admin",   "green."),
    ],
    "moderator": [
        ("moderator", "we got a spammer on the forum."),
        ("admin",     "ban him."),
    ],
    "dark_market_staff": [
        ("dark_market_staff", "vendor deposits are up 12% this week."),
        ("admin",             "nice."),
    ],
    "xXx_drug_lord_xXx": [
        ("xXx_drug_lord_xXx", "you got my shipment?"),
        ("admin",             "yeah. it's clean."),
    ],
    "carder_king": [
        ("carder_king", "new dump batch uploaded."),
        ("admin",       "saw it. prices look good."),
    ],
    "0day_dealer": [
        ("0day_dealer", "i've got something for you. off channel."),
        ("admin",       "later."),
    ],
    "cryptoqueen": [
        ("cryptoqueen", "monero only from now on?"),
        ("admin",       "yes."),
    ],
    "silkroad_vendor_01": [
        ("silkroad_vendor_01", "listing approved?"),
        ("admin",             "pending review."),
    ],
    "silkroad_vendor_02": [
        ("silkroad_vendor_02", "i need 24h more for the batch."),
        ("admin",             "granted."),
    ],
    "anonymous_buyer": [
        ("anonymous_buyer", "is this safe?"),
        ("admin",           "yes."),
    ],
    "dark_pool": [
        ("dark_pool", "escrow release?"),
        ("admin",     "released."),
    ],
    "hackerman": [
        ("hackerman", "i'm in."),
        ("admin",     "cool."),
    ],
    "w0nd3r": [
        ("w0nd3r", "who are you really?"),
        ("admin",  "nobody."),
    ],
}
for user, msgs in DECOYS.items():
    add_chat("admin", user, msgs)


# ---------------------------------------------------------------------------
# CSS
# ---------------------------------------------------------------------------
CSS = """
:root {
    --bg: #f5efdc;
    --bg-alt: #ede2c4;
    --bg-panel: #faf6e9;
    --ink: #3a2d1c;
    --ink-muted: #7a6a4a;
    --header-bg: #1a1410;
    --header-ink: #d4af37;
    --gold: #b8860b;
    --green: #4a7c59;
    --red: #8b2c2c;
    --border: #c4b68a;
}
* { box-sizing: border-box; }
body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: "Times New Roman", "Georgia", serif;
    font-size: 15px;
    line-height: 1.45;
}
a { color: #6a4a1a; }
a:hover { color: var(--gold); }
header {
    background: var(--header-bg);
    color: var(--header-ink);
    padding: 14px 28px;
    border-bottom: 3px solid var(--gold);
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
}
header .logo {
    font-family: "Courier New", monospace;
    font-size: 26px;
    font-weight: bold;
    letter-spacing: 2px;
    text-shadow: 2px 2px 0 #000;
}
header .onion {
    font-family: "Courier New", monospace;
    font-size: 11px;
    color: #8a7a4a;
    background: #0d0a08;
    padding: 3px 8px;
    border-radius: 2px;
    border: 1px solid #3a2d1c;
}
header .status { font-size: 12px; color: var(--green); }
nav {
    background: var(--bg-alt);
    border-bottom: 1px solid var(--border);
    padding: 8px 28px;
    font-size: 13px;
}
nav a { color: var(--ink); margin-right: 20px; text-decoration: none; }
nav a:hover { text-decoration: underline; }
.wrap { max-width: 1000px; margin: 0 auto; padding: 20px 28px 60px; }
.disclaimer {
    background: #f0d9b5;
    border: 1px solid var(--gold);
    padding: 8px 12px;
    font-size: 12px;
    margin-bottom: 20px;
    color: #5a4a2a;
}
h1, h2, h3 { font-family: "Times New Roman", Georgia, serif; }
h1 { font-size: 26px; margin: 0 0 16px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
h2 { font-size: 20px; margin: 24px 0 12px; }
h3 { font-size: 16px; margin: 0 0 4px; }

.product {
    border: 1px solid var(--border);
    background: var(--bg-panel);
    padding: 12px;
    margin-bottom: 10px;
    display: grid;
    grid-template-columns: 110px 1fr auto;
    gap: 12px 14px;
    align-items: start;
}
.product-img {
    width: 110px;
    height: 110px;
    object-fit: cover;
    border: 1px solid var(--border);
    border-radius: 2px;
    filter: sepia(15%) contrast(92%);
    background: var(--bg-alt);
}
.product-body { min-width: 0; }
.product-body h3 { margin: 2px 0 6px; }
.product .cat {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--ink-muted);
}
.product .price {
    font-family: "Courier New", monospace;
    color: var(--gold);
    font-weight: bold;
    font-size: 15px;
    white-space: nowrap;
}
.product .desc {
    font-size: 13px;
    color: var(--ink-muted);
    font-style: italic;
}

.wa-shell {
    max-width: 720px;
    margin: 0 auto;
    background: #efeae2;
    border: 1px solid var(--border);
    border-radius: 4px;
    overflow: hidden;
    box-shadow: 0 4px 18px rgba(0,0,0,0.12);
    font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
.wa-header {
    background: #075e54;
    color: #fff;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    gap: 12px;
}
.wa-avatar {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: #128c7e;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
    font-size: 16px;
    flex-shrink: 0;
}
.wa-avatar.red { background: #b71c1c; }
.wa-header .wa-name { font-size: 16px; font-weight: 600; }
.wa-header .wa-sub { font-size: 12px; opacity: 0.85; }
.wa-messages {
    padding: 18px 14px;
    max-height: 560px;
    overflow-y: auto;
    background-color: #efeae2;
}
.wa-date {
    text-align: center;
    margin: 8px 0 14px;
    font-size: 11px;
    color: #667781;
}
.wa-date span {
    background: #fff;
    padding: 4px 10px;
    border-radius: 10px;
    box-shadow: 0 1px 0.5px rgba(11,20,26,0.13);
    font-weight: 500;
}
.wa-msg { display: flex; margin-bottom: 6px; }
.wa-msg.left { justify-content: flex-start; }
.wa-msg.right { justify-content: flex-end; }
.wa-bubble {
    max-width: 75%;
    padding: 6px 10px 8px;
    border-radius: 8px;
    position: relative;
    box-shadow: 0 1px 0.5px rgba(11,20,26,0.13);
    font-size: 14px;
    line-height: 1.35;
}
.wa-msg.left .wa-bubble { background: #fff; border-top-left-radius: 0; }
.wa-msg.right .wa-bubble { background: #dcf8c6; border-top-right-radius: 0; }
.wa-sender { font-size: 12px; font-weight: 600; color: #1f7a5c; margin-bottom: 2px; }
.wa-msg.right .wa-sender { color: #b71c1c; }
.wa-text { color: #303030; word-wrap: break-word; }
.wa-meta {
    font-size: 10.5px;
    color: #667781;
    text-align: right;
    margin-top: 2px;
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    align-items: center;
}
.wa-check { color: #53bdeb; font-size: 12px; }

.admin-panel {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    padding: 18px 22px;
    margin-bottom: 16px;
}
.admin-panel h2 { color: var(--red); margin-top: 0; }
.dev-notes {
    background: #1a1410;
    color: #d4af37;
    font-family: "Courier New", monospace;
    font-size: 12px;
    line-height: 1.5;
    padding: 14px 18px;
    border: 1px solid var(--gold);
    white-space: pre-wrap;
    overflow-x: auto;
}
button, input[type=submit] {
    background: var(--header-bg);
    color: var(--header-ink);
    border: 1px solid var(--gold);
    padding: 7px 16px;
    font-family: "Courier New", monospace;
    font-size: 13px;
    cursor: pointer;
}
button:hover { background: #2a2018; }
.forbidden {
    max-width: 500px;
    margin: 80px auto;
    padding: 30px;
    border: 2px solid var(--red);
    background: #f5e8e8;
    text-align: center;
}
.forbidden h1 {
    color: var(--red);
    border-bottom: 1px solid var(--red);
    font-family: "Courier New", monospace;
    font-size: 42px;
    margin-bottom: 12px;
}
footer {
    margin-top: 40px;
    padding: 20px 0;
    border-top: 1px solid var(--border);
    font-size: 12px;
    color: var(--ink-muted);
    text-align: center;
    font-style: italic;
}
"""


# ---------------------------------------------------------------------------
# MARKET_HTML
# ---------------------------------------------------------------------------
def _product(seed, cat, price, name, desc):
    return (
        '<div class="product">\n'
        f'    <img src="https://picsum.photos/seed/{seed}/200/200" class="product-img" alt="">\n'
        '    <div class="product-body">\n'
        f'      <div class="cat">{cat}</div>\n'
        f'      <h3>{name}</h3>\n'
        f'      <div class="desc">{desc}</div>\n'
        '    </div>\n'
        f'    <div class="price">{price}</div>\n'
        '  </div>'
    )


_PRODUCTS_HTML = "".join([
    _product("afghan-heroin", "Opioids", "&#8383; 1.240",
             "Afghan Heroin, 500 g",
             "Lab-tested, 91% purity. Ships from Kandahar, vacuum-sealed, discreet."),
    _product("colombian-cocaine", "Stimulants", "&#8383; 0.890",
             "Colombian Cocaine, 1 kg",
             "Direct from source. 95% purity. Escrow required for new buyers."),
    _product("mdma-crystals", "Empathogens", "&#8383; 0.160",
             "MDMA Crystals, 100 g",
             "Dutch quality, tested at 87% by lab. Ships from Rotterdam."),
    _product("lsd-blotters", "Psychedelics", "&#8383; 0.045",
             "LSD Blotters, 100 tabs",
             "Hoffman's best, 150ug per tab. Berberine test clear."),
    _product("us-drivers-license", "ID", "&#8383; 0.085",
             "US Driver's License (real, scannable)",
             "Works in 43 states. Includes holographic overlay and barcode."),
    _product("eu-passport", "Passport", "&#8383; 0.420",
             "EU Passport (multiple nationalities)",
             "Bio chip included. Valid 10 years. Shipment from Cyprus."),
    _product("university-degree", "Education", "&#8383; 0.030",
             "University Degree (any major)",
             "Verifiable transcripts, 4.0 GPA, real alumni email."),
    _product("glock-19", "Handgun", "&#8383; 0.500",
             "Glock 19 (used, no serial)",
             "10 rounds of freedom. Cleaned, tested. Ships disassembled in 3 packages."),
    _product("suppressor", "Accessory", "&#8383; 0.300",
             "Suppressor, 6 inch",
             "Reduces dB by 40. Aluminum baffles. Thread pitch 1/2x28."),
    _product("ak-47", "Rifle", "&#8383; 0.800",
             "AK-47 (refurbished)",
             "Functionally new, no historical trace. Ships in 4 packages."),
    _product("credit-card-dumps", "Cards", "&#8383; 0.020",
             "Credit Card Dumps (10x)",
             "US/UK/EU. Updated weekly. Track1+Track2 included. No refunds."),
    _product("netflix-premium", "Accounts", "&#8383; 0.005",
             "Netflix Premium (1 year)",
             "Guaranteed to work. Replaced if dead within 30 days."),
    _product("found-bitcoin-wallet", "Crypto", "&#8383; 0.100",
             "\"Found\" Bitcoin Wallet (2011)",
             "500 BTC inside. No really. Trust me."),
])

MARKET_HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Silk Road :: Anonymous Marketplace</title>
<style>""" + CSS + """</style>
</head>
<body>
<header>
  <div class="logo">SR  Silk Road</div>
  <div class="onion">http://silkroadmarketplacexxx.onion</div>
  <div class="status">&#9679; node online</div>
</header>
<nav>
  <a href="/">Home</a>
  <a href="/">Drugs</a>
  <a href="/">Documents</a>
  <a href="/">Weapons</a>
  <a href="/">Digital Goods</a>
  <a href="/">Vendor Signup</a>
  <a href="/chat/__SUPPORT_HASH__">Contact Support</a>
</nav>
<div class="wrap">
  <div class="disclaimer">
    <b>Notice:</b> This is a fictional recreation of a 2013 darknet marketplace,
    built for a CTF security challenge. No real goods, users, or transactions
    exist. All listings are parody. Do not attempt to access any external
    service referenced here.
  </div>
  <h1>Welcome, anonymous visitor</h1>
  <p>Browse our selection of goods below. All purchases go through escrow.
  Shipping from multiple regions. Tor only. No refunds.</p>

  <h2>Listings</h2>
  __PRODUCTS__

  <h2>Need Help?</h2>
  <p>Contact our support staff via the
     <a href="/chat/__SUPPORT_HASH__">support channel</a>.</p>
</div>
<footer>
  Silk Road Marketplace &mdash; 2011&ndash;2013 &mdash; fictional CTF replica.<br>
  PGP key: 0xDEADBEEF &mdash; escrow: multisig &mdash; no logs retained.
</footer>
</body>
</html>
"""


# ---------------------------------------------------------------------------
# ADMIN_HTML
# ---------------------------------------------------------------------------
ADMIN_HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Admin :: Silk Road</title>
<style>""" + CSS + """</style>
</head>
<body>
<header>
  <div class="logo">SR  Silk Road</div>
  <div class="onion">http://silkroadmarketplacexxx.onion/admin</div>
  <div class="status">&#9679; admin session</div>
</header>
<nav>
  <a href="/">Return to shop</a>
  <a href="/admin">Panel</a>
</nav>
<div class="wrap">
  <div class="admin-panel">
    <h2>Admin Control Panel</h2>
    <p>Session established. Role: <code>admin</code>. All actions logged.</p>

    <h3>Current Users</h3>
    <p>15 registered users. Download the full list below.</p>
    <form method="POST" action="/admin/export">
      <button type="submit">Download users.txt</button>
    </form>
  </div>

  <h2>Developer Notes</h2>
  <div class="dev-notes">
CHAT SYSTEM MIGRATION -- 2024-09-15
====================================

We've deprecated the old sequential chat IDs (123, 124, ...) --
too easy for bots to enumerate.

Chat URLs are now deterministic SHA-256 hashes of the participants:
    chat_url = "/chat/" + sha256("&lt;sender&gt;_&lt;recipient&gt;")

Admin-initiated chats always start with "admin_":
    admin talking to alice        ->  /chat/sha256("admin_alice")
    admin talking to ledger_lord  ->  /chat/sha256("admin_ledger_lord")

All usernames are lowercase. Hash input is the two usernames joined
by a SINGLE underscore. Admin always goes first because admin
initiates all admin conversations.

Verify with python:
    python3 -c "import hashlib; print(hashlib.sha256(b'admin_ledger_lord').hexdigest())"

NOTE: Every admin_&lt;user&gt; chat exists in the database, including
short placeholder chats. Only real conversations are long.

TODO: implement chat key rotation before Q1. Old keys are still
cacheable in CDN. Do not share these notes externally.

- dev team
  </div>
</div>
<footer>
  Silk Road Marketplace &mdash; admin interface &mdash; fictional CTF replica.
</footer>
</body>
</html>
"""


# ---------------------------------------------------------------------------
# FORBIDDEN_HTML
# ---------------------------------------------------------------------------
FORBIDDEN_HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>403 :: Silk Road</title>
<style>""" + CSS + """</style>
</head>
<body>
<header>
  <div class="logo">SR  Silk Road</div>
  <div class="onion">http://silkroadmarketplacexxx.onion/admin</div>
</header>
<div class="wrap">
  <div class="forbidden">
    <h1>403</h1>
    <p><b>Forbidden.</b></p>
    <p>Admin access requires an authenticated session.<br>
       This incident has been logged.</p>
    <p><a href="/">&larr; return to shop</a></p>
  </div>
</div>
</body>
</html>
"""


# ---------------------------------------------------------------------------
# CHAT_HTML (WhatsApp-style shell)
# ---------------------------------------------------------------------------
CHAT_HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Chat :: Silk Road</title>
<style>""" + CSS + """</style>
</head>
<body>
<header>
  <div class="logo">SR  Silk Road</div>
  <div class="onion">http://silkroadmarketplacexxx.onion/chat</div>
</header>
<nav>
  <a href="/">Return to shop</a>
</nav>
<div class="wrap">
  <h1>Private Chat Archive</h1>
  <p style="font-size:12px;color:var(--ink-muted);font-style:italic;margin-bottom:14px;">
    Decrypted from the server cache. Auto-generated export &mdash; read-only.
  </p>
  <div class="wa-shell">
    <div class="wa-header">
      <div class="wa-avatar red">__THEM_INITIAL__</div>
      <div>
        <div class="wa-name">__THEM__</div>
        <div class="wa-sub">last seen recently</div>
      </div>
    </div>
    <div class="wa-messages">
      <div class="wa-date"><span>September 15, 2024</span></div>
      __MESSAGES__
    </div>
  </div>
</div>
<footer>
  Silk Road Marketplace &mdash; private channels &mdash; fictional CTF replica.
</footer>
</body>
</html>
"""


# ---------------------------------------------------------------------------
# routes
# ---------------------------------------------------------------------------
@app.get("/")
def index():
    sh = chat_id("guest", "support")
    html = (MARKET_HTML
            .replace("__SUPPORT_HASH__", sh)
            .replace("__PRODUCTS__", _PRODUCTS_HTML))
    return html


@app.get("/robots.txt")
def robots():
    body = (
        "User-agent: *\n"
        "Disallow: /admin\n"
        "Disallow: /admin/export\n"
    )
    return Response(body, mimetype="text/plain")


@app.route("/admin", methods=["GET", "POST"])
def admin():
    # VULN: auth check missing on POST branch
    if request.method == "GET":
        return FORBIDDEN_HTML, 403
    return ADMIN_HTML


@app.post("/admin/export")
def admin_export():
    body = "\n".join(USERNAMES) + "\n"
    return Response(
        body,
        mimetype="text/plain",
        headers={"Content-Disposition": "attachment; filename=users.txt"},
    )


@app.get("/chat/<chat_hash>")
def chat_view(chat_hash):
    from datetime import datetime, timedelta
    c = CHATS.get(chat_hash)
    if c is None:
        abort(404)
    a, b = c["participants"]
    if "admin" in (a, b):
        you = "admin"
        them = b if a == "admin" else a
    else:
        you, them = a, b
    base = datetime(2024, 9, 15, 14, 23)
    parts = []
    for i, (sender, text) in enumerate(c["messages"]):
        ts = (base + timedelta(minutes=2 * i)).strftime("%H:%M")
        side = "right" if sender == you else "left"
        if sender == you:
            sender_html = ""
            check = '<span class="wa-check">&#10003;&#10003;</span>'
        else:
            sender_html = '<div class="wa-sender">' + sender + '</div>'
            check = ""
        bubble = (
            '<div class="wa-bubble">'
            + sender_html
            + '<div class="wa-text">' + text + '</div>'
            + '<div class="wa-meta">' + ts + ' ' + check + '</div>'
            + '</div>'
        )
        parts.append('<div class="wa-msg ' + side + '">' + bubble + '</div>')
    return (CHAT_HTML
            .replace("__THEM__", them)
            .replace("__THEM_INITIAL__", them[0].upper())
            .replace("__MESSAGES__", "\n".join(parts)))


@app.get("/healthz")
def healthz():
    return "ok"


if __name__ == "__main__":
    from waitress import serve
    serve(app, host="0.0.0.0", port=8080, threads=4)
