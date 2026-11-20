import os
import time

from flask import Flask, request, jsonify, send_from_directory
import jwt

# ---------------------------------------------------------------------------
# config
# ---------------------------------------------------------------------------
FLAG = os.environ.get("RCTF_FLAG", "Securinets{local_test_flag}")

# VULN: weak dictionary-crackable HS256 secret. Anyone who cracks it can
# forge a token for ANY "character" claim, and the server trusts that claim
# blindly -- there is no check that the account owns the character.
SECRET = "monster110"

ENEMY_NAME = "The Hollow Reaper"
ENEMY_POWER = 4880
DEFAULT_POWER = 138

# NPC characters cannot be claimed via /api/register -- they exist only in
# the leaderboard, so the only way to fight as them is to forge a JWT.
RESERVED_NAMES = {"Colossal Knight", "Shade Wanderer", "Iron Jester", "Wisp Rookie"}

app = Flask(__name__, static_folder="static")

users = {}
characters = {
    "Colossal Knight": 15000,
    "Shade Wanderer": 2200,
    "Iron Jester": 980,
    "Wisp Rookie": 150,
}


def make_token(character):
    return jwt.encode(
        {"character": character, "iat": int(time.time())},
        SECRET, algorithm="HS256",
    )


def get_character_power(name):
    return characters.get(name, DEFAULT_POWER)


def decode_token(req):
    auth = req.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    try:
        return jwt.decode(auth[7:], SECRET, algorithms=["HS256"])
    except Exception:
        return None


# ---------------------------------------------------------------------------
# routes
# ---------------------------------------------------------------------------
@app.route("/")
def index():
    return send_from_directory("static", "index.html")


@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("static", path)


@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(force=True, silent=True) or {}
    name = (data.get("name") or "").strip()

    if not name:
        return jsonify({"error": "name required"}), 400
    if len(name) > 24:
        return jsonify({"error": "name too long"}), 400
    if name in RESERVED_NAMES:
        return jsonify({"error": "that name is not available"}), 403

    if name not in users:
        users[name] = ""
        if name not in characters:
            characters[name] = DEFAULT_POWER

    return jsonify({
        "token": make_token(name),
        "character": name,
        "power": get_character_power(name),
    })


@app.route("/api/leaderboard")
def leaderboard():
    board = [{"name": n, "power": p} for n, p in characters.items()]
    board.sort(key=lambda x: -x["power"])
    return jsonify(board[:20])


@app.route("/api/state")
def state():
    payload = decode_token(request)
    if not payload:
        return jsonify({"error": "unauthorized"}), 401
    name = payload.get("character", "unknown")
    return jsonify({
        "character": name,
        "power": get_character_power(name),
        "enemy_name": ENEMY_NAME,
        "enemy_power": ENEMY_POWER,
    })


@app.route("/api/attack", methods=["POST"])
def attack():
    payload = decode_token(request)
    if not payload:
        return jsonify({"error": "unauthorized"}), 401
    name = payload.get("character", "unknown")
    if get_character_power(name) > ENEMY_POWER:
        return jsonify({"result": "win", "flag": FLAG})
    return jsonify({"result": "lose"})


@app.route("/healthz")
def healthz():
    return "ok"


if __name__ == "__main__":
    from waitress import serve
    serve(app, host="0.0.0.0", port=8080, threads=4)
