import hashlib
import hmac
import os

from flask import Flask, abort, redirect, request

app = Flask(__name__)

# Injected per team by the Docker instancer.
FLAG = os.environ["RCTF_FLAG"]

# Must match the admin bot: sha256Hex(flag) in admin-bot.ts.
ADMIN_TOKEN = hashlib.sha256(FLAG.encode()).hexdigest()

# In-memory store: every team has its own container, so this is per-team.
COMMENTS: list[str] = []
MAX_COMMENTS = 100
MAX_COMMENT_LEN = 2000

PAGE = """<!doctype html>
<html>
<head><meta charset="utf-8"><title>__SLUG__</title></head>
<body>
  <h1>Guestbook</h1>
  <form method="POST" action="/comment">
    <textarea name="comment" rows="4" cols="50"></textarea><br>
    <button type="submit">Post</button>
  </form>
  <hr>
  {comments}
</body>
</html>
"""


@app.get("/")
def index():
    # VULNERABLE (intentional): comments are rendered without html.escape,
    # so any stored HTML/JS executes for everyone who views this page.
    rendered = "".join(f"<div class='comment'>{c}</div>" for c in COMMENTS)
    return PAGE.format(comments=rendered)


@app.post("/comment")
def comment():
    text = request.form.get("comment", "")[:MAX_COMMENT_LEN]
    if text:
        COMMENTS.append(text)
        del COMMENTS[:-MAX_COMMENTS]
    return redirect("/")


@app.get("/admin/dashboard")
def admin_dashboard():
    session = request.cookies.get("session", "")
    if not hmac.compare_digest(session, ADMIN_TOKEN):
        abort(403)
    return f"<h1>Admin dashboard</h1><p>{FLAG}</p>"


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080)
