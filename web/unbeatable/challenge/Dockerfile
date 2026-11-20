FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    STOCKFISH_PATH=/usr/local/bin/stockfish

# Stockfish 19 universal: runtime CPU dispatch, one binary for every x86-64 host.
COPY stockfish-bin /usr/local/bin/stockfish
RUN chmod 755 /usr/local/bin/stockfish

RUN groupadd -r ctf && useradd -r -g ctf ctf

WORKDIR /srv

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py .
COPY static ./static

RUN chown -R root:ctf /srv \
 && chmod 750 /srv \
 && find /srv -type f -exec chmod 640 {} \;

USER ctf
EXPOSE 8080
CMD ["python", "server.py"]
