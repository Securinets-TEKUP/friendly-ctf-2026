FROM ubuntu:24.04 AS build
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev && rm -rf /var/lib/apt/lists/*
COPY chall.c /src/chall.c
RUN gcc -O2 -s -o /src/chall /src/chall.c

FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends socat && rm -rf /var/lib/apt/lists/* \
    && useradd -m ctf
WORKDIR /home/ctf
COPY --from=build /src/chall ./chall
COPY flag.txt ./flag.txt
RUN chown root:ctf chall flag.txt && chmod 750 chall && chmod 440 flag.txt
USER ctf
EXPOSE 20025
# Flag comes from RCTF_FLAG (per team); falls back to flag.txt if the env var is missing.
CMD ["socat", "-T60", "TCP-LISTEN:20025,reuseaddr,fork", "EXEC:./chall,stderr"]
