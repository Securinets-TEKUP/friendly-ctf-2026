FROM python:3.12-alpine

RUN addgroup -S ctf && adduser -S -G ctf ctf
WORKDIR /srv
COPY server.py .
RUN chown -R root:ctf /srv && chmod 750 /srv && chmod 755 /srv/server.py
USER ctf
EXPOSE 29492
CMD ["python", "server.py"]
