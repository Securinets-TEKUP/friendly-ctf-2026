import os
import secrets
import threading
import time
from collections import OrderedDict

import chess
import chess.engine
import jwt
from flask import Flask, jsonify, make_response, request, send_from_directory

# ---------------------------------------------------------------------------
# config
# ---------------------------------------------------------------------------
HERE = os.path.dirname(os.path.abspath(__file__))
STOCKFISH = os.environ.get("STOCKFISH_PATH", "/usr/bin/stockfish")
FLAG = os.environ.get("RCTF_FLAG", "flag-not-injected")

# Weak secret — a decoy.  Forging it does not help: the real vuln is /api/report.
JWT_SECRET = "kasparov"
COOKIE = "session"
MAX_GAMES = 500

app = Flask(__name__, static_folder=None)

# ---------------------------------------------------------------------------
# engine: always full strength.  You are meant to lose.
# ---------------------------------------------------------------------------
_engine_lock = threading.Lock()
_engine = None


def get_engine():
    global _engine
    if _engine is None:
        _engine = chess.engine.SimpleEngine.popen_uci(STOCKFISH)
        _engine.configure({"Threads": 1, "Hash": 16})
    return _engine


def engine_reply(board: chess.Board) -> chess.Move:
    global _engine
    with _engine_lock:
        try:
            eng = get_engine()
            eng.configure({"Skill Level": 20})
            return eng.play(board, chess.engine.Limit(time=0.6)).move
        except (chess.engine.EngineError, chess.engine.EngineTerminatedError):
            _engine = None
            raise


# ---------------------------------------------------------------------------
# sessions
# ---------------------------------------------------------------------------
games: "OrderedDict[str, dict]" = OrderedDict()
games_lock = threading.Lock()


def new_game():
    return {
        "board": chess.Board(),
        "started": False,
        "last": None,
        "record": {"won": 0, "lost": 0, "drawn": 0},
        "awaiting_result": False,
        "reported": False,
    }


def get_game(sid: str) -> dict:
    with games_lock:
        g = games.get(sid)
        if g is None:
            g = games[sid] = new_game()
            while len(games) > MAX_GAMES:
                games.popitem(last=False)
        games.move_to_end(sid)
        return g


def issue_claims():
    return {"sid": secrets.token_hex(8), "role": "guest", "iat": int(time.time())}


def read_claims():
    raw = request.cookies.get(COOKIE)
    if not raw:
        return None
    try:
        claims = jwt.decode(raw, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    if not isinstance(claims.get("sid"), str):
        return None
    return claims


def respond(payload, claims=None, status=200):
    resp = make_response(jsonify(payload), status)
    if claims is not None:
        tok = jwt.encode(claims, JWT_SECRET, algorithm="HS256")
        resp.set_cookie(COOKIE, tok, httponly=True, samesite="Lax", path="/")
    resp.headers["Cache-Control"] = "no-store"
    return resp


def session():
    claims = read_claims()
    if claims is None:
        return issue_claims(), True
    return claims, False


# ---------------------------------------------------------------------------
# state
# ---------------------------------------------------------------------------
def board_is_over(board: chess.Board) -> bool:
    return board.is_checkmate() or board.is_game_over(claim_draw=True)


def winner_of(board: chess.Board):
    """Truthful outcome — what the server believes.  Never given out as a flag."""
    if board.is_checkmate():
        # side to move is the one that got mated
        return "player" if board.turn == chess.BLACK else "engine"
    if board.is_game_over(claim_draw=True):
        return "draw"
    return None


def describe(g: dict, notice=None):
    board = g["board"]
    over = board_is_over(board)
    if over:
        g["awaiting_result"] = True

    legal = {}
    if g["started"] and not over and board.turn == chess.WHITE:
        for m in board.legal_moves:
            legal.setdefault(chess.square_name(m.from_square), []).append(
                chess.square_name(m.to_square))

    replay = chess.Board()
    san = []
    for m in board.move_stack:
        san.append(replay.san(m))
        replay.push(m)

    pieces = {chess.square_name(sq): p.symbol()
              for sq, p in board.piece_map().items()}

    return {
        "started": g["started"],
        "pieces": pieces,
        "turn": "white" if board.turn == chess.WHITE else "black",
        "legal": legal,
        "history": san,
        "last": g["last"],
        "check": board.is_check() and not over,
        "game_over": over,
        "winner": winner_of(board),
        "awaiting_result": g["awaiting_result"],
        "record": g["record"],
        "notice": notice,
    }


# ---------------------------------------------------------------------------
# routes
# ---------------------------------------------------------------------------
@app.get("/")
def index():
    resp = send_from_directory(os.path.join(HERE, "static"), "index.html")
    resp.headers["Cache-Control"] = "no-store"
    return resp


@app.get("/api/state")
def api_state():
    claims, fresh = session()
    g = get_game(claims["sid"])
    notice = "session reset" if (fresh and request.cookies.get(COOKIE)) else None
    return respond(describe(g, notice), claims if fresh else None)


@app.post("/api/start")
def api_start():
    claims, fresh = session()
    g = get_game(claims["sid"])
    g["board"] = chess.Board()
    g["started"] = True
    g["last"] = None
    g["awaiting_result"] = False
    g["reported"] = False
    return respond(describe(g), claims if fresh else None)


@app.post("/api/move")
def api_move():
    claims, fresh = session()
    g = get_game(claims["sid"])
    board = g["board"]
    data = request.get_json(silent=True) or {}

    if not g["started"] or g["reported"] or board.turn != chess.WHITE:
        return respond({"error": "no game in progress"},
                       claims if fresh else None, 409)

    try:
        move = chess.Move.from_uci(
            f"{data.get('from', '')}{data.get('to', '')}"
            f"{data.get('promotion', '') or ''}")
    except ValueError:
        return respond({"error": "bad move"}, claims if fresh else None, 400)
    if move not in board.legal_moves:
        return respond({"error": "illegal move"}, claims if fresh else None, 400)

    board.push(move)
    g["last"] = [chess.square_name(move.from_square),
                 chess.square_name(move.to_square)]

    if not board_is_over(board):
        try:
            reply = engine_reply(board)
        except Exception:
            board.pop()
            g["last"] = None
            return respond({"error": "engine unavailable, try again"},
                           claims if fresh else None, 503)
        board.push(reply)
        g["last"] = [chess.square_name(reply.from_square),
                     chess.square_name(reply.to_square)]

    return respond(describe(g), claims if fresh else None)


@app.post("/api/report")
def api_report():
    """Client-declared outcome of a completed game.

    VULN: whatever the client sends is trusted.  Reach a terminal position,
    then POST {"result": "win"} — the server hands back the flag without
    checking the board.  Replayable: sending "loss" first does not lock the
    game out, so players who miss the auto-report can still solve it.
    """
    claims, fresh = session()
    g = get_game(claims["sid"])
    data = request.get_json(silent=True) or {}

    if not g["started"] or not g["awaiting_result"]:
        return respond({"error": "no completed game to report"},
                       claims if fresh else None, 409)

    result = data.get("result")
    if result not in ("win", "loss", "draw"):
        return respond({"error": "invalid result"},
                       claims if fresh else None, 400)

    # Record only counts once per game — cosmetic, not a security gate.
    if not g["reported"]:
        key = {"win": "won", "loss": "lost", "draw": "drawn"}[result]
        g["record"][key] += 1
        g["reported"] = True

    out = describe(g)
    out["reported_result"] = result
    if result == "win":
        out["flag"] = FLAG
    return respond(out, claims if fresh else None)


@app.get("/healthz")
def healthz():
    return "ok"


if __name__ == "__main__":
    from waitress import serve

    serve(app, host="0.0.0.0", port=8080, threads=4)
