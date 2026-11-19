#!/bin/sh
set -eu

if [ -n "${RCTF_FLAG:-}" ]; then
  printf '%s\n' "$RCTF_FLAG" > /srv/app/flag.txt
  chmod 644 /srv/app/flag.txt
fi

