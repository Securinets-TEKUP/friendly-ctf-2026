#!/bin/sh
printf '%s' "$RCTF_FLAG" > /srv/app/flag.txt
exec "$@"
