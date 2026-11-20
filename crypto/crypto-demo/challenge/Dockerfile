FROM python:3.12-alpine

RUN addgroup -S ctf && adduser -S -G ctf ctf
WORKDIR /srv
RUN pip install --no-cache-dir "PyJWT[crypto]"
COPY server.py .
RUN chown -R root:ctf /srv && chmod 750 /srv && chmod 755 /srv/server.py
USER ctf
EXPOSE 8080
CMD ["python", "server.py"]
