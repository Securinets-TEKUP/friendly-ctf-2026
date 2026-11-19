#!/bin/sh
set -eu

umask 022
printf '%s' "${RCTF_FLAG:-}" > /flag
chmod 0444 /flag

mkdir -p /tmp/ifm/public/admin /tmp/ifm/public/fonts /tmp/ifm/public/assets
mkdir -p /tmp/apache2/run /tmp/apache2/lock /tmp/apache2/log
cp /opt/ifm/home.html /tmp/ifm/public/index.html
cp /opt/ifm/index.php /tmp/ifm/public/admin/index.php
cp /opt/ifm/fonts/IBMPlexSans-Variable.ttf /tmp/ifm/public/fonts/
cp /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg /tmp/ifm/public/assets/

exec apache2-foreground
