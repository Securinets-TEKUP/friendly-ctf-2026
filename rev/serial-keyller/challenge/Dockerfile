FROM ubuntu:24.04 AS build
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev && rm -rf /var/lib/apt/lists/*
COPY chall.c /src/chall.c
RUN gcc -O2 -s -o /src/chall /src/chall.c

FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends socat && rm -rf /var/lib/apt/lists/* \
    && useradd -m ctf
WORKDIR /home/ctf
COPY --from=build /src/chall ./chall
RUN chown root:ctf chall && chmod 750 chall
USER ctf
EXPOSE 20025
# Flag comes from the RCTF_FLAG env var (per team).
CMD ["socat", "-T60", "TCP-LISTEN:20025,reuseaddr,fork", "EXEC:./chall,stderr"]
