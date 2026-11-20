FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .

# Unprivileged user: SSTI can lead to RCE, so limit the blast radius
RUN useradd --no-create-home --shell /usr/sbin/nologin ctf \
    && chown -R root:root /app && chmod -R 755 /app
USER ctf

# Real flag is injected at runtime by the rCTF instancer as RCTF_FLAG.
# This baked-in value is only a placeholder for local testing.
ENV FLAG="Securinets{f4k3_fl4g_f0r_t3st1ng}"

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "4", "--timeout", "10", "app:app"]
