import json
import os
import sys
import time
import uuid

from flask import Flask, abort, jsonify, make_response, render_template, request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder=os.path.join(BASE_DIR, "static"),
            template_folder=os.path.join(BASE_DIR, "templates"))

FLAG = os.environ.get("RCTF_FLAG") or os.environ.get("FLAG") or "Securinets{f4k3_fl4g_f0r_t3st1ng}"

COUPON_VALUE = 100          # credits granted by the one-time launch coupon
COUPON_CODE = "LAUNCH100"

# --- Shop catalogue (shared postcard collection) -----------------------------
with open(os.path.join(BASE_DIR, "destinations.json"), encoding="utf-8") as fh:
    DESTINATIONS = json.load(fh)
with open(os.path.join(BASE_DIR, "credits.json"), encoding="utf-8") as fh:
    CREDITS = json.load(fh)

# Launch-week prices (credits). Sidi Bou Saïd is the traveller's favourite — and
# the priciest, one credit out of reach of a single coupon.
PRICES = {
    "sidi-bou-said": 150, "santorini": 35, "marrakech": 30, "kyoto": 25,
    "paris": 20, "rome": 20, "carthage": 18, "djerba": 22, "chebika": 15, "tunis-medina": 15,
}
GRAIL = "sidi-bou-said"

SHOP = []
for d in DESTINATIONS:
    item = dict(d)
    item["price"] = PRICES.get(d["id"], 20)
    SHOP.append(item)
SHOP.sort(key=lambda x: (x["id"] != GRAIL, x["price"]))   # grail first, then cheap→dear
PRICE = {x["id"]: x["price"] for x in SHOP}
NAME = {x["id"]: x["name"] for x in SHOP}
BY_ID = {x["id"]: x for x in SHOP}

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


def ensure_session():
    """Return (state, sid_to_set_or_None)."""
    s = valid_state()
    if s is not None:
        return s, None
    sid = new_session()
    return _sessions[sid], sid


@app.context_processor
def inject_globals():
    return {"destinations": DESTINATIONS, "credits": CREDITS,
            "coupon_code": COUPON_CODE, "coupon_value": COUPON_VALUE}


# --- Pages -------------------------------------------------------------------
@app.route("/")
def home():
    return render_template("home.html", page="home", shop=SHOP, grail=BY_ID[GRAIL])


@app.route("/shop")
def shop():
    s, sid = ensure_session()
    resp = make_response(render_template(
        "shop.html", page="shop", shop=SHOP, grail=BY_ID[GRAIL],
        state_credits=s["credits"], coupon_used=s["coupon_used"], owned=list(s["owned"]),
        flag=FLAG, got_flag=(GRAIL in s["owned"]),
    ))
    if sid:
        resp.set_cookie("sid", sid, httponly=True, samesite="Lax")
    return resp


@app.route("/postcard/<pid>")
def postcard(pid):
    item = BY_ID.get(pid) or abort(404)
    return render_template("postcard.html", page="shop", d=item, shop=SHOP)


@app.route("/how-it-works")
def how():
    return render_template("how.html", page="how")


@app.route("/credits")
def credits_page():
    return render_template("credits.html", page="credits")


@app.route("/state")
def state():
    s = valid_state()
    if s is None:
        return jsonify(credits=0, coupon_used=False, owned=[], signed_in=False)
    return jsonify(credits=s["credits"], coupon_used=s["coupon_used"],
                   owned=list(s["owned"]), signed_in=True)


@app.route("/redeem", methods=["POST"])
def redeem():
    s = valid_state()
    if s is None:
        return jsonify(ok=False, message="Open the shop first."), 400
    data = request.get_json(silent=True) or {}
    if data.get("code") != COUPON_CODE:
        return jsonify(ok=False, message="Unknown coupon code.", credits=s["credits"]), 200

    # VULNERABLE: check-then-act with no lock. Concurrent requests all pass the
    # coupon_used check before any of them flips it -> the coupon applies twice.
    # Everything else (credits, ownership, prices) is server-side and tamper-proof,
    # so winning this race is the ONLY way past "one per customer".
    if s["coupon_used"]:
        return jsonify(ok=False, message="This coupon was already used.", credits=s["credits"]), 200
    time.sleep(0.15)                 # widen the race window (simulates a DB round-trip)
    s["credits"] += COUPON_VALUE
    s["coupon_used"] = True
    return jsonify(ok=True, message=f"Coupon applied! +{COUPON_VALUE} credits.", credits=s["credits"]), 200


@app.route("/buy", methods=["POST"])
def buy():
    s = valid_state()
    if s is None:
        return jsonify(ok=False, message="Open the shop first."), 400
    data = request.get_json(silent=True) or {}
    item = data.get("id")
    if item not in PRICE:
        return jsonify(ok=False, message="Unknown postcard."), 400
    if item in s["owned"]:
        return jsonify(ok=False, message="You already own this one.", credits=s["credits"]), 200
    if s["credits"] < PRICE[item]:
        return jsonify(ok=False, credits=s["credits"],
                       message=f"Not enough credits for {NAME[item]} "
                               f"({PRICE[item]} needed, you have {s['credits']}).") , 200
    s["credits"] -= PRICE[item]
    s["owned"].add(item)
    out = {"ok": True, "message": f"Purchased {NAME[item]}!", "credits": s["credits"], "id": item}
    if item == GRAIL:
        out["flag"] = FLAG
        out["message"] = f"The traveller finally gets their Sidi Bou Saïd postcard! {FLAG}"
    return jsonify(out), 200


@app.errorhandler(404)
def not_found(_):
    return render_template("404.html", page=None), 404


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    app.run(host="0.0.0.0", port=port, threaded=True)
