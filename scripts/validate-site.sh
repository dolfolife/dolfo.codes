#!/bin/sh
# Build outside the checkout so tracked generated files are never overwritten.
set -eu
cd "$(dirname "$0")/.."
if ! command -v hugo >/dev/null 2>&1; then
  echo 'Hugo is required; see README.md for prerequisites.' >&2
  exit 1
fi
if [ ! -f themes/papermod/theme.toml ]; then
  echo 'PaperMod is missing; initialize the pinned theme submodule before validating.' >&2
  exit 1
fi
tmp_dir=$(mktemp -d "${TMPDIR:-/tmp}/dolfo-validation.XXXXXXXX")
trap 'rm -rf "$tmp_dir"' EXIT HUP INT TERM
hugo --destination "$tmp_dir/site" --cacheDir "$tmp_dir/cache" --gc --minify
for path in index.html index.json posts/index.html search/index.html; do
  if [ ! -s "$tmp_dir/site/$path" ]; then
    echo "Missing or empty generated page: $path" >&2
    exit 1
  fi
done
echo 'Site build and output checks passed.'
