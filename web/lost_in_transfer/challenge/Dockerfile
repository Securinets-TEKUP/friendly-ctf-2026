FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY web/app.py /app/app.py
COPY web/templates /app/templates
COPY web/static /app/static
COPY vault/app.py /app/vault_app.py

EXPOSE 8080 5000
CMD ["sh", "-c", "python /app/vault_app.py & exec gunicorn --chdir /app --bind 0.0.0.0:8080 --workers 2 --timeout 60 app:app"]
