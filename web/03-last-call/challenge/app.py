import os
import time
import uuid
import threading

from flask import Flask, request, jsonify, make_response, render_template_string

app = Flask(__name__)

FLAG = os.environ.get("RCTF_FLAG") or os.environ.get("FLAG") or "Securinets{f4k3_fl4g_f0r_t3st1ng}"

COUPON_VALUE = 100          # credits granted by the one-time launch coupon
COUPON_CODE = "LAUNCH100"

# --- Destination artwork (self-contained inline SVG, no external images) ------
def scene(sky1, sky2, body):
    return (
        f'<svg viewBox="0 0 320 190" xmlns="http://www.w3.org/2000/svg" '
        f'preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block">'
        f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0" stop-color="{sky1}"/><stop offset="1" stop-color="{sky2}"/>'
        f'</linearGradient></defs>'
        f'<rect width="320" height="190" fill="url(#g)"/>{body}</svg>'
    )

SVG = {
    "france": scene("#f7d9b8", "#e88b7d",
        '<circle cx="250" cy="48" r="20" fill="#fff3d6" opacity=".9"/>'
        '<polygon points="160,30 176,150 144,150" fill="#5b3a2e"/>'
        '<polygon points="150,90 170,90 176,150 144,150" fill="#6b463800"/>'
        '<rect x="150" y="92" width="20" height="6" fill="#5b3a2e"/>'
        '<rect x="146" y="118" width="28" height="6" fill="#5b3a2e"/>'
        '<rect x="0" y="150" width="320" height="40" fill="#7a5c48"/>'),
    "japan": scene("#ffd6e0", "#ff9bb0",
        '<circle cx="60" cy="52" r="22" fill="#fff0f3" opacity=".9"/>'
        '<rect x="120" y="40" width="90" height="12" fill="#c0392b"/>'
        '<rect x="112" y="52" width="106" height="8" fill="#a93226"/>'
        '<rect x="132" y="60" width="12" height="90" fill="#c0392b"/>'
        '<rect x="186" y="60" width="12" height="90" fill="#c0392b"/>'
        '<rect x="0" y="150" width="320" height="40" fill="#4a6a4a"/>'),
    "italy": scene("#fbe3c0", "#e2a66a",
        '<circle cx="255" cy="46" r="19" fill="#fff6e6" opacity=".9"/>'
        '<rect x="110" y="70" width="100" height="80" rx="6" fill="#d9c3a0"/>'
        '<rect x="122" y="84" width="14" height="26" rx="7" fill="#b89a73"/>'
        '<rect x="146" y="84" width="14" height="26" rx="7" fill="#b89a73"/>'
        '<rect x="170" y="84" width="14" height="26" rx="7" fill="#b89a73"/>'
        '<rect x="122" y="118" width="14" height="26" rx="7" fill="#b89a73"/>'
        '<rect x="170" y="118" width="14" height="26" rx="7" fill="#b89a73"/>'
        '<rect x="0" y="150" width="320" height="40" fill="#8a7a5c"/>'),
    "morocco": scene("#ffe6b8", "#f08a5d",
        '<circle cx="60" cy="50" r="20" fill="#fff4d6" opacity=".9"/>'
        '<path d="M150 150 L150 95 Q160 72 180 95 L180 150 Z" fill="#c75c3c"/>'
        '<path d="M158 150 L158 108 Q165 95 172 108 L172 150 Z" fill="#8a3b22"/>'
        '<rect x="196" y="70" width="14" height="80" fill="#c75c3c"/>'
        '<polygon points="196,70 210,70 203,58" fill="#8a3b22"/>'
        '<rect x="0" y="150" width="320" height="40" fill="#9a5a3a"/>'),
    "greece": scene("#bfe9ff", "#5aa9e6",
        '<circle cx="258" cy="44" r="18" fill="#fffbe6" opacity=".9"/>'
        '<rect x="120" y="96" width="36" height="54" fill="#f7fbff"/>'
        '<rect x="168" y="104" width="30" height="46" fill="#f7fbff"/>'
        '<path d="M120 96 Q138 72 156 96 Z" fill="#2e6fb0"/>'
        '<path d="M168 104 Q183 84 198 104 Z" fill="#2e6fb0"/>'
        '<rect x="0" y="150" width="320" height="40" fill="#2e6fb0"/>'),
    "sidi-bou-said": scene("#bfe3ff", "#4a9fe0",
        # sea
        '<rect x="0" y="150" width="320" height="40" fill="#2f7fc4"/>'
        '<circle cx="262" cy="42" r="18" fill="#fffbe6" opacity=".95"/>'
        # white houses
        '<rect x="40" y="96" width="70" height="54" fill="#ffffff"/>'
        '<rect x="118" y="80" width="84" height="70" fill="#fdfdfd"/>'
        '<rect x="210" y="104" width="64" height="46" fill="#ffffff"/>'
        # blue domes
        '<path d="M118 80 Q160 44 202 80 Z" fill="#1f6fb2"/>'
        '<path d="M40 96 Q75 70 110 96 Z" fill="#2a86c9"/>'
        # blue doors & windows
        '<rect x="150" y="104" width="20" height="46" rx="10" fill="#1f6fb2"/>'
        '<rect x="128" y="96" width="12" height="12" fill="#2a86c9"/>'
        '<rect x="180" y="96" width="12" height="12" fill="#2a86c9"/>'
        '<rect x="62" y="116" width="12" height="34" rx="6" fill="#2a86c9"/>'
        '<rect x="232" y="118" width="12" height="32" rx="6" fill="#1f6fb2"/>'
        # minaret
        '<rect x="288" y="70" width="12" height="80" fill="#ffffff"/>'
        '<polygon points="288,70 300,70 294,58" fill="#1f6fb2"/>'),
}

# The postcard shop. Sidi Bou Saïd is the traveller's favourite — and the priciest.
# `q` = keyword tags for the royalty-free photo loaded at runtime (SVG is the fallback).
POSTCARDS = [
    {"id": "france",        "name": "Paris, France",          "price": 20,  "tag": "Eiffel at dusk",   "q": "paris,eiffeltower"},
    {"id": "japan",         "name": "Kyoto, Japan",           "price": 25,  "tag": "Torii gate",       "q": "kyoto,torii"},
    {"id": "italy",         "name": "Rome, Italy",            "price": 20,  "tag": "The Colosseum",    "q": "rome,colosseum"},
    {"id": "morocco",       "name": "Marrakech, Morocco",     "price": 30,  "tag": "Medina arches",    "q": "marrakech,morocco"},
    {"id": "greece",        "name": "Santorini, Greece",      "price": 35,  "tag": "Blue domes",       "q": "santorini,greece"},
    {"id": "sidi-bou-said", "name": "Sidi Bou Saïd, Tunisia", "price": 150, "tag": "Blue & white, the one", "q": "sidibousaid,tunisia"},
]
for _p in POSTCARDS:
    _p["svg"] = SVG[_p["id"]]
PRICE = {p["id"]: p["price"] for p in POSTCARDS}
NAME = {p["id"]: p["name"] for p in POSTCARDS}

# --- Server-authoritative session state --------------------------------------
# State lives only on the server, keyed by a server-ISSUED id. Clients cannot
# forge a session or inject credits: unknown ids are rejected. The only way to
# exceed one coupon is to win the redeem race.
_sessions = {}
_valid_sids = set()


def new_session():
    sid = uuid.uuid4().hex
    _sessions[sid] = {"credits": 0, "coupon_used": False, "owned": set()}
    _valid_sids.add(sid)
    return sid


def valid_state():
    """Return the state for a server-issued sid, or None if the cookie is missing/forged."""
    sid = request.cookies.get("sid")
    if sid and sid in _valid_sids:
        return _sessions[sid]
    return None


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Postcard — Last Call</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Poppins', system-ui, sans-serif; color: #1d2b3a;
           background: linear-gradient(160deg,#eaf3fb 0%,#dfeefc 100%); min-height: 100vh; }
    header { background: linear-gradient(120deg,#0f4c75,#1b6ca8); color: #fff; padding: 18px 30px;
             display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
             box-shadow: 0 4px 20px rgba(15,76,117,.25); }
    header .brand { font-size: 1.35rem; font-weight: 700; letter-spacing: .3px; }
    header .brand small { font-weight: 400; opacity: .8; font-size: .8rem; display: block; }
    .wallet { background: rgba(255,255,255,.15); backdrop-filter: blur(6px); padding: 9px 18px;
              border-radius: 30px; font-weight: 600; font-size: .95rem; border: 1px solid rgba(255,255,255,.25); }
    .wallet b { font-size: 1.1rem; }
    main { max-width: 900px; margin: 0 auto; padding: 32px 20px 48px; }
    .banner { background: linear-gradient(100deg,#fff6e0,#ffe9c7); border: 1px solid #ffdca0;
              color: #7a5300; padding: 16px 20px; border-radius: 16px; margin-bottom: 26px;
              display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
              box-shadow: 0 6px 18px rgba(214,160,23,.12); }
    .banner .txt { font-size: .95rem; }
    .banner code { background: #fff; padding: 2px 8px; border-radius: 6px; font-weight: 600; color: #b5651d; }
    .btn { border: 0; border-radius: 10px; padding: 11px 20px; font-family: inherit; font-weight: 600;
           font-size: .9rem; cursor: pointer; transition: transform .08s, box-shadow .15s; }
    .btn:active { transform: scale(.97); }
    .btn-primary { background: linear-gradient(120deg,#1b6ca8,#2e9bd6); color: #fff;
                   box-shadow: 0 4px 12px rgba(27,108,168,.35); }
    .btn-primary:disabled { background: #b4c6d4; box-shadow: none; cursor: not-allowed; }
    #msg { text-align: center; min-height: 22px; margin-bottom: 14px; font-weight: 500; font-size: .92rem; color: #b00020; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px,1fr)); gap: 20px; }
    .card { background: #fff; border-radius: 18px; overflow: hidden; box-shadow: 0 8px 24px rgba(20,50,80,.1);
            transition: transform .15s, box-shadow .15s; display: flex; flex-direction: column; }
    .card:hover { transform: translateY(-4px); box-shadow: 0 14px 32px rgba(20,50,80,.16); }
    .card .art { height: 150px; position: relative; overflow: hidden; }
    .card .art .art-svg { position: absolute; inset: 0; }
    .card .art .art-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .card .art .stamp { position: absolute; top: 10px; right: 10px; width: 40px; height: 48px; background: rgba(255,255,255,.9); z-index: 3;
                        border: 2px dashed #1b6ca8; border-radius: 4px; display: flex; align-items: center;
                        justify-content: center; font-size: 22px; }
    .card .body { padding: 16px 18px 18px; display: flex; flex-direction: column; flex: 1; }
    .card .name { font-weight: 600; font-size: 1.02rem; }
    .card .tag { color: #6b8196; font-size: .8rem; margin: 2px 0 10px; }
    .card .row { display: flex; align-items: center; justify-content: space-between; margin-top: auto; gap: 10px; }
    .card .price { font-weight: 700; color: #0f4c75; }
    .card .price span { font-weight: 400; font-size: .78rem; color: #6b8196; }
    .card.hero { grid-column: 1 / -1; }
    .card.hero .art { height: 200px; }
    .card.hero { border: 2px solid #e3b23c; box-shadow: 0 10px 30px rgba(227,178,60,.28); }
    .ribbon { position: absolute; top: 12px; left: -2px; background: #e3b23c; color: #4a3400;
              font-size: .72rem; font-weight: 700; padding: 5px 14px 5px 10px; border-radius: 0 20px 20px 0; }
    .owned { color: #1a7f37; font-weight: 600; font-size: .9rem; }
    .flag { margin-top: 12px; background: #0f1f2e; color: #7CFC98; padding: 12px; border-radius: 10px;
            font-family: ui-monospace, monospace; font-size: .9rem; word-break: break-all; }
    footer { text-align: center; padding: 20px; font-size: .82rem; color: #6b8196; }
  </style>
</head>
<body>
  <header>
    <div class="brand">✉ Postcard <small>Last Call — launch week sale</small></div>
    <div class="wallet">Wallet &nbsp;<b id="credits">{{ credits }}</b> credits</div>
  </header>
  <main>
    <div class="banner">
      <div class="txt">🎉 Launch week! Code <code>{{ coupon_code }}</code> gives {{ coupon_value }} free credits — <b>one per customer</b>.</div>
      <button class="btn btn-primary" onclick="redeem()" id="redeemBtn" {{ 'disabled' if coupon_used else '' }}>
        {{ 'Coupon used' if coupon_used else 'Redeem coupon' }}
      </button>
    </div>
    <div id="msg"></div>
    <div class="grid">
      {% for p in postcards %}
      <div class="card {{ 'hero' if p.id == 'sidi-bou-said' else '' }}">
        <div class="art">
          <div class="art-svg">{{ p.svg|safe }}</div>
          <img class="art-img" loading="lazy" alt="{{ p.name }}"
               src="https://loremflickr.com/640/420/{{ p.q }}/all?lock={{ loop.index }}"
               onerror="this.style.display='none'">
          <div class="stamp">{{ '🇹🇳' if p.id=='sidi-bou-said' else '✉' }}</div>
          {% if p.id == 'sidi-bou-said' %}<div class="ribbon" style="z-index:3">★ The one</div>{% endif %}
        </div>
        <div class="body">
          <div class="name">{{ p.name }}</div>
          <div class="tag">{{ p.tag }}</div>
          <div class="row">
            <div class="price">{{ p.price }} <span>credits</span></div>
            {% if p.id in owned %}
              <div class="owned">✓ Purchased</div>
            {% else %}
              <button class="btn btn-primary" onclick="buy('{{ p.id }}')">Buy</button>
            {% endif %}
          </div>
          {% if p.id == 'sidi-bou-said' and p.id in owned %}<div class="flag">{{ flag }}</div>{% endif %}
        </div>
      </div>
      {% endfor %}
    </div>
  </main>
  <footer>© 2026 Postcard · The traveller just wants that Sidi Bou Saïd card…</footer>

  <script>
    async function redeem() {
      const r = await fetch('/redeem', {method:'POST', headers:{'Content-Type':'application/json'},
                                        body: JSON.stringify({code:'{{ coupon_code }}'})});
      const j = await r.json();
      document.getElementById('msg').textContent = j.message || '';
      if (j.credits !== undefined) document.getElementById('credits').textContent = j.credits;
      setTimeout(() => location.reload(), 600);
    }
    async function buy(id) {
      const r = await fetch('/buy', {method:'POST', headers:{'Content-Type':'application/json'},
                                     body: JSON.stringify({id})});
      const j = await r.json();
      document.getElementById('msg').textContent = j.message || '';
      setTimeout(() => location.reload(), 400);
    }
  </script>
</body>
</html>"""


@app.route("/")
def index():
    s = valid_state()
    resp_new = False
    if s is None:
        sid = new_session()
        s = _sessions[sid]
        resp_new = True
    resp = make_response(render_template_string(
        PAGE, credits=s["credits"], coupon_used=s["coupon_used"], owned=s["owned"],
        postcards=POSTCARDS, coupon_code=COUPON_CODE, coupon_value=COUPON_VALUE, flag=FLAG,
    ))
    if resp_new:
        resp.set_cookie("sid", sid, httponly=True, samesite="Lax")
    return resp


@app.route("/redeem", methods=["POST"])
def redeem():
    s = valid_state()
    if s is None:
        return jsonify(message="Open the shop first."), 400
    data = request.get_json(silent=True) or {}
    if data.get("code") != COUPON_CODE:
        return jsonify(message="Unknown coupon code.", credits=s["credits"]), 200

    # VULNERABLE: check-then-act with no lock. Concurrent requests all pass the
    # coupon_used check before any of them flips it -> the coupon applies twice.
    # Everything else (credits, ownership, prices) is server-side and tamper-proof,
    # so winning this race is the ONLY way past "one per customer".
    if s["coupon_used"]:
        return jsonify(message="This coupon was already used.", credits=s["credits"]), 200
    time.sleep(0.15)                 # widen the race window (simulates a DB round-trip)
    s["credits"] += COUPON_VALUE
    s["coupon_used"] = True
    return jsonify(message=f"Coupon applied! +{COUPON_VALUE} credits.", credits=s["credits"]), 200


@app.route("/buy", methods=["POST"])
def buy():
    s = valid_state()
    if s is None:
        return jsonify(message="Open the shop first."), 400
    data = request.get_json(silent=True) or {}
    item = data.get("id")
    if item not in PRICE:
        return jsonify(message="Unknown postcard."), 400
    if item in s["owned"]:
        return jsonify(message="You already own this one."), 200
    if s["credits"] < PRICE[item]:
        return jsonify(message=f"Not enough credits for {NAME[item]} "
                               f"({PRICE[item]} needed, you have {s['credits']})."), 200
    s["credits"] -= PRICE[item]
    s["owned"].add(item)
    out = {"message": f"Purchased {NAME[item]}!", "credits": s["credits"]}
    if item == "sidi-bou-said":
        out["flag"] = FLAG
        out["message"] = f"The traveller finally gets their Sidi Bou Saïd postcard! {FLAG}"
    return jsonify(out), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080, threaded=True)
