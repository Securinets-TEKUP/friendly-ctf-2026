#!/bin/sh
set -eu

umask 022
printf '%s' "${RCTF_FLAG:-}" > /flag
chmod 0444 /flag

mkdir -p /tmp/ifm/public/admin /tmp/ifm/public/fonts /tmp/ifm/public/assets /tmp/ifm/public/jail
cp /opt/ifm/home.html /tmp/ifm/public/index.html
cp /opt/ifm/index.php /tmp/ifm/public/admin/index.php
cp /opt/ifm/fonts/IBMPlexSans-Variable.ttf /tmp/ifm/public/fonts/
cp /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg /tmp/ifm/public/assets/
cd /tmp/ifm/public/jail
exec php -c /opt/ifm/php.ini -S 0.0.0.0:8080 -t /tmp/ifm/public
