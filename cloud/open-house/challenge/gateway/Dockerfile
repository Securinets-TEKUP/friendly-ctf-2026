FROM nginxinc/nginx-unprivileged:1.29-alpine

USER root

RUN adduser -D -u 1001 -G root docker

COPY nginx.conf /etc/nginx/nginx.conf
COPY start.sh /start.sh

RUN chmod 0755 /start.sh

USER docker

EXPOSE 8080

ENTRYPOINT ["/start.sh"]