import os
import secrets
import sqlite3
import base64
import binascii
import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone
from functools import wraps
from pathlib import Path

from flask import Flask, jsonify, make_response, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash


app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "staffhub-local-development-key")

DB_PATH = Path(os.environ.get("DATABASE_PATH", "/tmp/staffhub/staffhub.db"))
FLAG = os.environ.get(
    "RCTF_FLAG", "Securinets{trust_issues_are_the_real_vulnerability}"
)
JWT_SECRET = os.environ.get("JWT_SECRET", "staffhub-verification-secret")


def utcnow():
    return datetime.now(timezone.utc)


def get_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    with get_db() as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS pending_resets (
                id INTEGER PRIMARY KEY,
                username TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                nonce TEXT UNIQUE NOT NULL,
                verification_code TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );
            """
        )
        users = [
            ("employee", "Welcome2026!", "employee"),
            ("admin", "StaffHub-Admin-2026!", "admin"),
        ]
        for username, password, role in users:
            existing = db.execute(
                "SELECT id FROM users WHERE username = ?", (username,)
            ).fetchone()
            if existing is None:
                db.execute(
                    "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
                    (username, generate_password_hash(password), role),
                )


def b64url_encode(value):
    raw = value if isinstance(value, bytes) else value.encode("utf-8")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def b64url_decode(value):
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding)


def sign_jwt(payload):
    header = {"alg": "HS256", "typ": "JWT"}
    encoded_header = b64url_encode(json.dumps(header, separators=(",", ":")))
    encoded_payload = b64url_encode(json.dumps(payload, separators=(",", ":")))
    signing_input = f"{encoded_header}.{encoded_payload}".encode("ascii")
    signature = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{encoded_header}.{encoded_payload}.{b64url_encode(signature)}"


def decode_jwt_claims(token):
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header = json.loads(b64url_decode(parts[0]))
        claims = json.loads(b64url_decode(parts[1]))
        if not isinstance(header, dict) or not isinstance(claims, dict):
            return None
        return claims
    except (binascii.Error, ValueError, json.JSONDecodeError, UnicodeDecodeError):
        return None


def activate_pending_reset(pending_id):
    with get_db() as db:
        pending = db.execute(
            """
            SELECT username, password_hash, expires_at
            FROM pending_resets
            WHERE id = ?
            """,
            (pending_id,),
        ).fetchone()
        if pending is None:
            return False

        expires_at = datetime.fromisoformat(pending["expires_at"])
        if expires_at <= utcnow():
            db.execute("DELETE FROM pending_resets WHERE id = ?", (pending_id,))
            return False

        db.execute(
            "UPDATE users SET password_hash = ? WHERE username = ?",
            (pending["password_hash"], pending["username"]),
        )
        db.execute("DELETE FROM pending_resets WHERE id = ?", (pending_id,))
        return True


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("username"):
            return redirect(url_for("login"))
        return view(*args, **kwargs)
    return wrapped


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("username"):
            return redirect(url_for("login"))
        if session.get("role") != "admin":
            return render_template("forbidden.html"), 403
        return view(*args, **kwargs)
    return wrapped


@app.before_request
def ensure_database():
    if not hasattr(app, "_database_initialized"):
        init_db()
        app._database_initialized = True


@app.get("/")
def index():
    if session.get("username"):
        return redirect(url_for("dashboard"))
    return redirect(url_for("login"))


@app.route("/login", methods=["GET", "POST"])
def login():
    error = None
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        with get_db() as db:
            user = db.execute(
                "SELECT username, password_hash, role FROM users WHERE username = ?",
                (username,),
            ).fetchone()
        if user and check_password_hash(user["password_hash"], password):
            session.clear()
            session["username"] = user["username"]
            session["role"] = user["role"]
            return redirect(url_for("admin_dashboard" if user["role"] == "admin" else "dashboard"))
        error = "The username or password you entered is incorrect."
    return render_template("login.html", error=error)


@app.get("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.get("/dashboard")
@login_required
def dashboard():
    return render_template(
        "dashboard.html",
        username=session["username"],
        role=session["role"],
    )


@app.route("/forgot-password", methods=["GET", "POST"])
def forgot_password():
    message = None
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        with get_db() as db:
            user = db.execute(
                "SELECT id FROM users WHERE username = ?", (username,)
            ).fetchone()
        if user:
            session["reset_username"] = username
            return redirect(url_for("reset_password"))
        else:
            message = f"The username '{username}' does not exist."
    return render_template("forgot_password.html", message=message)


@app.route("/reset-password", methods=["GET", "POST"])
def reset_password():
    error = None
    initial_username = session.pop("reset_username", "")
    if request.method == "GET" and not initial_username:
        initial_username = request.args.get("username", "")
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        new_password = request.form.get("new_password", "")
        confirm_password = request.form.get("confirm_password", "")

        if len(new_password) < 8:
            error = "Your new password must be at least 8 characters."
        elif new_password != confirm_password:
            error = "The passwords do not match."
        else:
            with get_db() as db:
                user = db.execute(
                    "SELECT id FROM users WHERE username = ?", (username,)
                ).fetchone()
                if user is None:
                    error = "The account was not found."
                else:
                    nonce = secrets.token_urlsafe(18)
                    verification_code = f"{secrets.randbelow(1000000):06d}"
                    expires_at = (utcnow() + timedelta(minutes=30)).isoformat()
                    cursor = db.execute(
                        """
                        INSERT INTO pending_resets
                            (username, password_hash, nonce, verification_code, expires_at)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        (
                            username,
                            generate_password_hash(new_password),
                            nonce,
                            verification_code,
                            expires_at,
                        ),
                    )
                    session["pending_reset_id"] = cursor.lastrowid
                    return redirect(url_for("verification"))

    return render_template(
        "reset_password.html",
        error=error,
        initial_username=initial_username,
    )


@app.route("/verification", methods=["GET", "POST"])
def verification():
    pending_id = session.get("pending_reset_id")
    if not pending_id:
        return redirect(url_for("reset_password"))

    with get_db() as db:
        pending = db.execute(
            "SELECT username, nonce, verification_code, expires_at FROM pending_resets WHERE id = ?",
            (pending_id,),
        ).fetchone()
    if pending is None:
        session.pop("pending_reset_id", None)
        return redirect(url_for("reset_password"))

    expires_at = datetime.fromisoformat(pending["expires_at"])
    if expires_at <= utcnow():
        with get_db() as db:
            db.execute("DELETE FROM pending_resets WHERE id = ?", (pending_id,))
        session.pop("pending_reset_id", None)
        return render_template(
            "verification.html",
            error="The password reset request has expired.",
        )

    now = int(utcnow().timestamp())
    pending_token = sign_jwt(
        {
            "username": pending["username"],
            "purpose": "password_reset",
            "status": "pending",
            "iat": now,
            "exp": int(expires_at.timestamp()),
        }
    )

    submitted_token = request.args.get("token", "").strip()
    if not submitted_token and request.method == "POST":
        submitted_token = request.form.get("token", "").strip()
    if not submitted_token:
        submitted_token = request.headers.get("X-Verification-JWT", "").strip()

    if submitted_token:
        claims = decode_jwt_claims(submitted_token)
        try:
            token_exp = int(claims.get("exp", 0)) if claims else 0
        except (TypeError, ValueError):
            token_exp = 0
        if (
            claims
            and claims.get("status") == "verified"
            and claims.get("purpose") == "password_reset"
            and claims.get("username") == pending["username"]
            and token_exp >= now
            and expires_at > utcnow()
        ):
            activate_pending_reset(pending_id)
            session.pop("pending_reset_id", None)
            session.pop("email_verified", None)
            return render_template(
                "reset_confirmation.html",
                success="Password reset completed successfully.",
            )

    error = None
    if request.method == "POST":
        submitted_code = request.form.get("code", "").strip()
        if not hmac.compare_digest(submitted_code, pending["verification_code"]):
            error = "The verification code is incorrect."
        else:
            session["email_verified"] = True
            verified_token = None

    response = make_response(
        render_template(
            "verification.html",
            error=error,
            verified=session.get("email_verified") is True,
            pending_token=pending_token,
        )
    )
    response.headers["X-Verification-JWT"] = pending_token
    return response


@app.route("/reset-password/confirm", methods=["POST"])
def confirm_reset():
    pending_id = session.get("pending_reset_id")
    token = request.form.get("token", "").strip()

    if not pending_id:
        return render_template(
            "reset_confirmation.html",
            error="There is no active password reset request.",
        ), 400

    with get_db() as db:
        pending = db.execute(
            """
            SELECT username, password_hash, nonce, expires_at
            FROM pending_resets WHERE id = ?
            """,
            (pending_id,),
        ).fetchone()

    if pending is None:
        return render_template(
            "reset_confirmation.html",
            error="The password reset request is invalid.",
        ), 400

    claims = decode_jwt_claims(token)
    if claims is None:
        return render_template(
            "reset_confirmation.html",
            error="The verification token is invalid.",
        ), 400

    expires_at = datetime.fromisoformat(pending["expires_at"])
    try:
        token_exp = int(claims.get("exp", 0))
    except (TypeError, ValueError):
        token_exp = 0

    # INTENTIONALLY VULNERABLE:
    # This endpoint decodes the JWT claims but never validates the signature.
    if (
        claims.get("status") == "verified"
        and claims.get("purpose") == "password_reset"
        and claims.get("username") == pending["username"]
        and token_exp >= int(utcnow().timestamp())
        and expires_at > utcnow()
    ):
        activate_pending_reset(pending_id)
        session.pop("pending_reset_id", None)
        session.pop("email_verified", None)
        return render_template(
            "reset_confirmation.html",
            success="Password changed successfully. You can now sign in.",
        )

    return render_template(
        "reset_confirmation.html",
        error="Identity verification is not complete.",
    ), 403


@app.get("/admin/dashboard")
@admin_required
def admin_dashboard():
    return render_template(
        "admin_dashboard.html",
        username=session["username"],
        flag=FLAG,
    )


@app.get("/api/status")
def status():
    return jsonify(status="ok", service="StaffHub")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080)
