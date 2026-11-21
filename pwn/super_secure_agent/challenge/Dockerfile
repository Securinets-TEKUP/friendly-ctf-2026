FROM debian:bookworm-slim AS glibc-rootfs
FROM pwn.red/jail

COPY --from=glibc-rootfs / /srv
COPY main_remote /srv/app/run
COPY libc.so.6 ld-linux-x86-64.so.2 /srv/app/
RUN chmod +x /srv/app/run /srv/app/ld-linux-x86-64.so.2

ENV JAIL_TIME=30 JAIL_MEM=64M JAIL_CPU=100 JAIL_PORT=8080
EXPOSE 8080