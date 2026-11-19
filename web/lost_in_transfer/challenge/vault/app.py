import os

from flask import Flask, make_response

app = Flask(__name__)


@app.get("/")
def index():
    response = make_response(
        "Paper Vault archive index\n"
        "Available collections:\n"
        "  /reports/\n"
        "  /help/\n"
    )
    response.headers["Content-Type"] = "text/plain; charset=utf-8"
    return response


@app.get("/reports/")
def records():
    response = make_response(
        "Reports collection\n"
        "Available reports:\n"
        "  /reports/incident.txt\n"
        "  /reports/flag.txt\n"
    )
    response.headers["Content-Type"] = "text/plain; charset=utf-8"
    return response


@app.get("/reports/incident.txt")
def flag():
    response = make_response(
        "CONFIDENTIAL - Paper Vault migration incident report\n"
        "The retired importer remained able to reach this archive during migration.\n"
        "Finding: the retired importer could reach internal archive content.\n"
    )
    response.headers["Content-Type"] = "text/plain; charset=utf-8"
    return response


@app.get("/reports/flag.txt")
def secret_flag():
    response = make_response(
        f"{os.environ.get('RCTF_FLAG', 'Securinets{local_test_flag}')}\n"
    )
    response.headers["Content-Type"] = "text/plain; charset=utf-8"
    return response


@app.get("/reports/quarterly-summary.txt")
def decoy():
    response = make_response(
        "Quarterly summary: no transfer anomalies detected.\n"
        "Processing note: routed through the retired lockbox archive.\n"
    )
    response.headers["Content-Type"] = "text/plain; charset=utf-8"
    return response


@app.get("/help/")
def help_page():
    response = make_response("Document processor help\nUse the records collection for archived reports.\n")
    response.headers["Content-Type"] = "text/plain; charset=utf-8"
    return response


@app.get("/health")
def health():
    return "ok\n"


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
