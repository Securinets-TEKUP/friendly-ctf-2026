FROM nginxinc/nginx-unprivileged:1.29-alpine

COPY nginx.conf /etc/nginx/nginx.conf
COPY start.sh /start.sh

EXPOSE 8080

ENTRYPOINT ["/start.sh"]
