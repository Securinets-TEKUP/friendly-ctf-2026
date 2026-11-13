#!/usr/bin/env bash
set -euo pipefail

KIT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT="$KIT_ROOT"
cd "$ROOT"

kind="${1:-}"
category="${2:-}"
slug="${3:-}"

if [[ ! "$kind" =~ ^(static|dynamic)$ || -z "$category" || -z "$slug" ]]; then
    echo "Usage: $0 <static|dynamic> <category> <slug>" >&2
    exit 2
fi

if [[ ! "$category" =~ ^[a-z0-9-]+$ ]]; then
    echo "Category must contain only lowercase letters, digits, and dashes." >&2
    exit 2
fi

if [[ ! "$slug" =~ ^[a-z0-9-]+$ ]]; then
    echo "Slug must contain only lowercase letters, digits, and dashes." >&2
    exit 2
fi

template="$KIT_ROOT/templates/$kind"
destination="$ROOT/$category/$slug"

if [[ -e "$destination" ]]; then
    echo "Destination already exists: $destination" >&2
    exit 1
fi

mkdir -p "$ROOT/$category"
cp -R "$template" "$destination"

find "$destination" -type f -name '*.template.yaml' -print0 |
    while IFS= read -r -d '' file; do
        target="${file%.template.yaml}.yaml"
        mv "$file" "$target"
    done

find "$destination" -type f \( -name '*.yaml' -o -name '*.md' -o -name '*.py' \) -print0 |
    xargs -0 sed -i \
        -e "s/__CATEGORY__/$category/g" \
        -e "s/__SLUG__/$slug/g"

echo "Created $category/$slug"
echo "Edit $category/$slug/kona.yaml, then run:"
echo "  python3 challenges/scripts/validate.py"
