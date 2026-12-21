#!/bin/sh
# Build outside the checkout so tracked generated files are never overwritten.
set -eu
cd "$(dirname "$0")/.."
if ! command -v hugo >/dev/null 2>&1; then
  echo 'Hugo is required; see README.md for prerequisites.' >&2
  exit 1
fi
if ! command -v python3 >/dev/null 2>&1; then
  echo 'Python 3 is required to validate the generated site.' >&2
  exit 1
fi
if [ ! -f themes/papermod/theme.toml ]; then
  echo 'PaperMod is missing; initialize the pinned theme submodule before validating.' >&2
  exit 1
fi
if [ -e .git ]; then
  expected=$(git rev-parse HEAD:themes/papermod)
  actual=$(git -C themes/papermod rev-parse HEAD)
  if [ "$actual" != "$expected" ]; then
    echo 'PaperMod does not match the recorded submodule commit.' >&2
    exit 1
  fi
fi
tmp_dir=$(mktemp -d "${TMPDIR:-/tmp}/dolfo-validation.XXXXXXXX")
trap 'rm -rf "$tmp_dir"' EXIT HUP INT TERM
export HUGO_CACHEDIR="$tmp_dir/cache" HUGO_RESOURCEDIR="$tmp_dir/resources"
hugo --destination "$tmp_dir/site" --gc --minify
hugo list published --destination "$tmp_dir/site" > "$tmp_dir/published.csv"
for path in index.html index.json posts/index.html search/index.html; do
  if [ ! -s "$tmp_dir/site/$path" ]; then
    echo "Missing or empty generated page: $path" >&2
    exit 1
  fi
done
python3 scripts/check_generated.py "$tmp_dir/site" "$tmp_dir/published.csv"
