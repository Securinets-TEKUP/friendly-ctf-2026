import json
import re
import secrets
from functools import wraps
from logging.config import dictConfig
from pathlib import Path
from urllib.parse import urlsplit

import requests
from flask import (
    Flask,
    abort,
    jsonify,
    make_response,
    redirect,
    render_template,
    request,
    send_file,
    session,
    url_for,
)
from werkzeug.utils import secure_filename

dictConfig(
    {
        "version": 1,
        "formatters": {"default": {"format": "[%(asctime)s] %(levelname)s %(message)s"}},
        "handlers": {"wsgi": {"class": "logging.StreamHandler", "stream": "ext://sys.stderr", "formatter": "default"}},
        "root": {"level": "INFO", "handlers": ["wsgi"]},
    }
)


app = Flask(__name__)
app.secret_key = "transferbox-development-secret"
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

FETCH_TIMEOUT = 15
MAX_RESPONSE_SIZE = 2 * 1024 * 1024
DOCUMENT_DIR = Path("/tmp/paperlane-documents")
DOCUMENTS_FILE = DOCUMENT_DIR / "documents.json"
DOCUMENT_ID = re.compile(r"^[0-9a-f]{32}$")
SUPPORTED_TYPES = {
    "application/pdf",
    "image/gif",
    "image/jpeg",
    "image/png",
    "text/plain",
}

DOCUMENT_DIR.mkdir(parents=True, exist_ok=True)
if not DOCUMENTS_FILE.exists():
    DOCUMENTS_FILE.write_text("[]", encoding="utf-8")


def _fetch_document(target_url):
    try:
        parsed_url = urlsplit(target_url)
        hostname = parsed_url.hostname
    except ValueError:
        return None, (jsonify(error="invalid URL"), 400)
    if parsed_url.scheme not in {"http", "https"} or not parsed_url.netloc or not hostname:
        return None, (jsonify(error="only http and https URLs are supported"), 400)

    app.logger.info("Fetching document from %s://%s%s", parsed_url.scheme, hostname, parsed_url.path or "/")
    try:
        with requests.get(
            target_url,
            timeout=FETCH_TIMEOUT,
            allow_redirects=False,
            stream=True,
            verify=True,
        ) as upstream:
            upstream.raise_for_status()
            body = bytearray()
            for chunk in upstream.iter_content(64 * 1024):
                body.extend(chunk)
                if len(body) > MAX_RESPONSE_SIZE:
                    app.logger.warning("Rejected oversized document from %s", hostname)
                    return None, (jsonify(error="document is too large"), 413)
            content_type = upstream.headers.get("Content-Type", "").split(";", 1)[0].lower()
            if content_type not in SUPPORTED_TYPES:
                app.logger.info(
                    "Rejected unsupported document type %s from %s",
                    content_type or "unknown",
                    hostname,
                )
                return None, (jsonify(error=f"unsupported document type: {content_type or 'unknown'}"), 415)
            return (bytes(body), content_type), None
    except requests.exceptions.Timeout:
        app.logger.warning("Document source timed out: %s", hostname)
        return None, (jsonify(error="document source timed out"), 504)
    except requests.exceptions.SSLError:
        app.logger.warning("TLS verification failed for document source: %s", hostname)
        return None, (jsonify(error="document source TLS certificate could not be verified"), 502)
    except requests.exceptions.ConnectionError:
        app.logger.warning("Document source unavailable: %s", hostname)
        return None, (jsonify(error="document source unavailable (DNS or network connection error)"), 502)
    except requests.HTTPError:
        status = upstream.status_code
        app.logger.info("Document source returned HTTP %s: %s", status, hostname)
        return None, (jsonify(error=f"document source returned HTTP {status}"), 502)
    except requests.RequestException:
        app.logger.exception("Unexpected document fetch error for %s", hostname)
        return None, (jsonify(error="unable to fetch the document"), 502)


def _load_documents():
    return json.loads(DOCUMENTS_FILE.read_text(encoding="utf-8"))


def _save_document(body, content_type, target_url):
    parsed_url = urlsplit(target_url)
    original_name = secure_filename(Path(parsed_url.path).name) or "document"
    document_id = secrets.token_hex(16)
    content_path = DOCUMENT_DIR / document_id
    content_path.write_bytes(body)

    record = {
        "id": document_id,
        "name": original_name,
        "content_type": content_type,
        "size": len(body),
    }
    try:
        documents = _load_documents()
        documents.insert(0, record)
        DOCUMENTS_FILE.write_text(json.dumps(documents, indent=2), encoding="utf-8")
    except OSError:
        content_path.unlink(missing_ok=True)
        raise
    return record


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if session.get("username") != "analyst":
            if request.path.startswith("/api/"):
                return jsonify(error="authentication required"), 401
            return redirect(url_for("login"))
        return view(*args, **kwargs)

    return wrapped


@app.get("/")
def index():
    if session.get("username"):
        return redirect(url_for("dashboard"))
    return redirect(url_for("login"))


@app.route("/login", methods=["GET", "POST"])
def login():
    error = None
    if request.method == "POST":
        if request.form.get("username") == "analyst" and request.form.get(
            "password"
        ) == "transferbox":
            session["username"] = "analyst"
            return redirect(url_for("dashboard"))
        error = "Invalid credentials."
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
        documents=_load_documents(),
    )


@app.get("/robots.txt")
def robots():
    return "User-agent: *\nDisallow: /legacy/note.txt\n"


@app.get("/legacy/note.txt")
def legacy_note():
    return (
        "TODO:\n"
        "Clean this up after migration.\n"
        "\n"
        "ARCHIVE_HOST=paper-vault:5000\n"
        "\n"
        "Still pointing to the internal archive service for now.\n"
        "Don't expose this in public docs.\n"
    ), 200, {"Content-Type": "text/plain; charset=utf-8"}


@app.get("/sample/document.pdf")
def sample_document():
    return (
        b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n"
        b"Paperlane sample document\n%%EOF\n"
    ), 200, {"Content-Type": "application/pdf"}


@app.get("/sample/document.gif")
def sample_image():
    return (
        b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff"
        b"!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01"
        b"\x00\x00\x02\x02D\x01\x00;",
        200,
        {"Content-Type": "image/gif"},
    )


@app.get("/api/status")
@login_required
def status():
    return jsonify(
        status="connected",
        message="The document processor is available.",
    )


@app.get("/api/documents")
@login_required
def documents():
    return jsonify(documents=_load_documents())


@app.route("/api/fetch", methods=["GET", "POST"])
@login_required
def fetch():
    payload = request.get_json(silent=True) or request.form
    target_url = request.args.get("url") if request.method == "GET" else payload.get("url")
    if not target_url:
        return jsonify(error="url is required"), 400

    fetched, error = _fetch_document(target_url)
    if error:
        return error
    body, content_type = fetched
    if request.method == "POST":
        try:
            record = _save_document(body, content_type, target_url)
        except OSError:
            app.logger.exception("Unable to save imported document")
            return jsonify(error="document was fetched but could not be saved"), 500
        return jsonify(document=record), 201

    response = make_response(body)
    response.headers["Content-Type"] = content_type
    return response


@app.get("/api/documents/<document_id>")
@login_required
def document(document_id):
    if not DOCUMENT_ID.fullmatch(document_id):
        abort(404)
    path = DOCUMENT_DIR / document_id
    if not path.is_file():
        abort(404)
    return send_file(path)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
