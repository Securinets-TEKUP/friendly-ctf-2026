FROM debian:bookworm-slim AS glibc-rootfs
FROM pwn.red/jail

COPY --from=glibc-rootfs / /srv
COPY format_string_1 /srv/app/run
RUN chmod +x /srv/app/run


ENV JAIL_TIME=30 JAIL_MEM=64M JAIL_CPU=100 JAIL_PORT=8080

EXPOSE 8080

COPY entrypoint.sh /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]
