#!/bin/bash
set -euo pipefail

umask 022
printf '%s' "${RCTF_FLAG:-}" > /flag
chmod 0444 /flag

mkdir -p /tmp/nginx/client_temp /tmp/nginx/fastcgi_temp /tmp/nginx/proxy_temp \
    /tmp/nginx/uwsgi_temp /tmp/nginx/scgi_temp \
    /var/www/html/admin /var/www/html/assets
cp /opt/mosaique/home.html /var/www/html/index.html
cp /opt/mosaique/tinyfilemanager.php /var/www/html/admin/index.php
cp /opt/mosaique/config.php /var/www/html/admin/config.php
cp /opt/mosaique/translation.json /var/www/html/translation.json
cp /opt/mosaique/mosaique-fm-logo.png /var/www/html/assets/

php-fpm -F &
fpm_pid=$!
nginx -e stderr -g 'daemon off;' &
nginx_pid=$!

stop_services() {
    kill "$nginx_pid" "$fpm_pid" 2>/dev/null || true
    wait "$nginx_pid" 2>/dev/null || true
    wait "$fpm_pid" 2>/dev/null || true
}
trap stop_services TERM INT

set +e
wait -n "$fpm_pid" "$nginx_pid"
status=$?
stop_services
exit "$status"
