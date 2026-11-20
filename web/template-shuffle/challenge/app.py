from flask import Flask, request, render_template_string
import os

app = Flask(__name__)
app.config["FLAG"] = (
    os.environ.get("RCTF_FLAG")
    or os.environ.get("FLAG")
    or "Securinets{f4k3_fl4g_f0r_t3st1ng}"
)

MAX_LEN = 300


def shuffl3(text: str) -> str:
    """Our 'premium' card printer: swaps every adjacent pair of characters."""
    chars = list(text)
    for i in range(0, len(chars) - 1, 2):
        chars[i], chars[i + 1] = chars[i + 1], chars[i]
    return "".join(chars)


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>C4rdF4ct0ry — Greeting Cards</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Georgia, serif; background: #f6efe6; color: #3b2f2f;
           min-height: 100vh; display: flex; flex-direction: column; align-items: center; }
    header { width: 100%; padding: 18px 32px; background: #7a2e3a; color: #fff;
             display: flex; justify-content: space-between; align-items: center; }
    header h1 { margin: 0; font-size: 1.5rem; letter-spacing: 1px; }
    header span { font-size: .9rem; opacity: .85; font-style: italic; }
    main { width: 100%; max-width: 640px; padding: 40px 20px; }
    form { background: #fff; padding: 24px; border-radius: 10px;
           box-shadow: 0 4px 14px rgba(0,0,0,.08); }
    label { display: block; margin: 12px 0 6px; font-weight: bold; }
    input, select { width: 100%; padding: 10px; border: 1px solid #c9b8a6;
                    border-radius: 6px; font-size: 1rem; font-family: inherit; }
    button { margin-top: 18px; width: 100%; padding: 12px; border: 0; border-radius: 6px;
             background: #7a2e3a; color: #fff; font-size: 1rem; cursor: pointer; }
    button:hover { background: #5e222c; }
    .card { margin-top: 32px; padding: 40px 30px; background: #fffaf2;
            border: 3px double #7a2e3a; border-radius: 12px; text-align: center;
            box-shadow: 0 6px 18px rgba(0,0,0,.1); }
    .card .occasion { font-size: 1.8rem; color: #7a2e3a; margin-bottom: 14px; }
    .card .to { font-size: 1.3rem; word-break: break-all; }
    .card .sig { margin-top: 24px; font-style: italic; opacity: .7; }
    .error { margin-top: 20px; color: #a00; text-align: center; }
    footer { margin-top: auto; padding: 16px; font-size: .8rem; opacity: .6; }
  </style>
</head>
<body>
  <header>
    <h1>✉ C4rdF4ct0ry</h1>
    <span>Handcrafted cards, printed by our vintage machine since 1987</span>
  </header>
  <main>
    <form method="POST">
      <label for="name">Recipient's name</label>
      <input id="name" name="name" maxlength="{{ max_len }}" placeholder="e.g. Alice" required>
      <label for="occasion">Occasion</label>
      <select id="occasion" name="occasion">
        {% for o in occasions %}<option {% if o == occasion %}selected{% endif %}>{{ o }}</option>{% endfor %}
      </select>
      <button type="submit">Print my card</button>
    </form>
    {% if error %}<p class="error">{{ error }}</p>{% endif %}
    {% if card is not none %}
    <div class="card">
      <div class="occasion">{{ occasion }}</div>
      <div class="to">Dear {{ card }},</div>
      <div class="sig">Warm wishes from the C4rdF4ct0ry team</div>
    </div>
    {% endif %}
  </main>
  <footer>© 1987–2026 C4rdF4ct0ry · Our printer is old but it never gives up</footer>
</body>
</html>"""

OCCASIONS = ["Happy Birthday!", "Congratulations!", "Merry Christmas!", "Get Well Soon!", "Thank You!"]


@app.route("/", methods=["GET", "POST"])
def index():
    card, error = None, None
    occasion = OCCASIONS[0]

    if request.method == "POST":
        name = request.form.get("name", "")
        occasion = request.form.get("occasion", OCCASIONS[0])
        if occasion not in OCCASIONS:
            occasion = OCCASIONS[0]

        if not name or len(name) > MAX_LEN:
            error = f"Name must be between 1 and {MAX_LEN} characters."
        else:
            printed = shuffl3(name)
            try:
                # VULN: the "printed" name is rendered as a Jinja2 template (SSTI)
                card = render_template_string(printed)
            except Exception:
                error = "Our printer jammed... please try another name."

    return render_template_string(
        PAGE, card=card, error=error, occasion=occasion,
        occasions=OCCASIONS, max_len=MAX_LEN,
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
