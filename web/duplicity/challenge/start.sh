#!/bin/sh
set -e
python3 /app/origin/server.py &
exec python3 /app/edge/cache_proxy.py
