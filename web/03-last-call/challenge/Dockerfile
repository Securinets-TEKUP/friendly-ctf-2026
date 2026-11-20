FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py destinations.json credits.json ./
COPY templates/ ./templates/
COPY static/ ./static/

RUN useradd --no-create-home --shell /usr/sbin/nologin postcard
USER postcard

ENV FLAG="Securinets{f4k3_fl4g_f0r_t3st1ng}"
EXPOSE 8080

# IMPORTANT: one worker, many threads. The per-session wallet lives in process
# memory, so the TOCTOU race must happen within a single worker's threads.
# Multiple workers would shard state and (accidentally) hide the bug.
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "1", "--threads", "16", "--timeout", "20", "app:app"]
