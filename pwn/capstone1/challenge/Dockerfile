FROM debian:bookworm-slim AS glibc-rootfs
FROM pwn.red/jail

COPY --from=glibc-rootfs / /srv
COPY capstone1 /srv/app/run
RUN chmod +x /srv/app/run

COPY hook.sh /jail/hook.sh
RUN chmod +x /jail/hook.sh

ENV JAIL_TIME=30 JAIL_MEM=64M JAIL_CPU=100 JAIL_PORT=8080
EXPOSE 8080
