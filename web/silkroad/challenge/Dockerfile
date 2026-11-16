FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN groupadd -r ctf && useradd -r -g ctf ctf

WORKDIR /srv

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py .
COPY static ./static

RUN chown -R root:ctf /srv \
 && chmod 750 /srv \
 && chmod 755 /srv/static \
 && find /srv -type f -exec chmod 640 {} \;

USER ctf
EXPOSE 8080
CMD ["python", "server.py"]
