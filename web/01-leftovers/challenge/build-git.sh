#!/bin/sh
# Builds the "leaked" git repo under /site/backup at image build time.
# The flag is committed, then removed in a later commit — but it stays in history.
set -e

FLAG="${FLAG:-Securinets{f4k3_fl4g_f0r_t3st1ng}}"
BACKUP="/site/backup"

mkdir -p "$BACKUP"
cd "$BACKUP"

git init -q
git config user.email "dev@postcard.tn"
git config user.name "postcard-dev"
git config commit.gpgsign false

# --- Commit 1: an early version of the internal image service, with a secret ---
cat > image_service.py <<PYEOF
# Postcard internal image service (early prototype)
# Fetches destination photos by URL and stores them for printing.
# TODO: move secrets out of source before going live!

INTERNAL_METADATA = "http://127.0.0.1:8081/flag"   # internal-only, do not expose
ADMIN_TOKEN = "$FLAG"

# NOTE: the URL filter just denylists "127.0.0.1" and "localhost".
# Pretty sure that's enough... right?
def fetch(url):
    import urllib.request
    return urllib.request.urlopen(url, timeout=3).read()
PYEOF

cat > README.md <<'MDEOF'
# Postcard — backup

Quick backup of the internal image service before the big refactor.
Remember to rotate the admin token, it used to be hardcoded here.
MDEOF

git add -A
git commit -qm "initial internal image service prototype"

# --- Commit 2: someone removes the hardcoded secret (too late, it's in history) ---
cat > image_service.py <<'PYEOF'
# Postcard internal image service
# Secrets now come from the environment, not source.

import os
INTERNAL_METADATA = os.environ.get("METADATA_URL", "http://[::]:8081/flag")
ADMIN_TOKEN = os.environ["ADMIN_TOKEN"]

def fetch(url):
    import urllib.request
    return urllib.request.urlopen(url, timeout=3).read()
PYEOF

git add -A
git commit -qm "chore: move admin token to env var (remove hardcoded secret)"

# Leave a clean working tree; the secret only lives in commit 1 now.
echo "[build-git] history created:"
git --no-pager log --oneline
