FROM python:3.12-alpine

RUN addgroup -S ctf && adduser -S -G ctf ctf
WORKDIR /srv
COPY server.py .
COPY chall.py .
RUN chown -R root:ctf /srv && chmod 750 /srv && chmod 755 /srv/server.py /srv/chall.py
USER ctf
EXPOSE 8998
CMD ["python", "server.py"]
