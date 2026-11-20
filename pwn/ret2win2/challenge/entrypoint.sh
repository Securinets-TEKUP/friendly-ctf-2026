#!/bin/sh
set -e
# $FLAG is injected by the rCTF/kona instancer
echo "$FLAG" > /srv/app/flag.txt
exec /jail/run
