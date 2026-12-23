#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
case "$#" in
  0) ;;
  1) test "$1" = --export || exit 2
     revision=$(git rev-parse --verify HEAD) ;;
  2) test "$1" = --candidate || exit 2
     revision=$(git rev-parse --verify HEAD)
     test "$revision" = "$2" || exit 1 ;;
  *) exit 2 ;;
esac
test ! -L .build
mkdir -p .build
export TMPDIR="$PWD/.build" DENO_NO_UPDATE_CHECK=1 DENO_DIR="$PWD/.build/cache"
deno run --no-remote --no-npm --no-prompt --allow-run=pandoc,python3 scripts/check_tools.ts
deno fmt --check schemas/knowledge-v1.schema.json deno.json assets/site.css assets/reading.js assets/search.js assets/theme.js src tests/*.ts scripts/*.ts
deno lint assets/reading.js assets/search.js assets/theme.js src tests/*.ts scripts/*.ts
deno check --no-remote --no-npm src/build.ts src/preview.ts scripts/*.ts tests/*.ts
deno check --no-remote --no-npm --check-js assets/reading.js assets/search.js assets/theme.js
deno task inventory:test
deno task content:test
python3 -B scripts/test_check_generated.py
clock=$(date -u +%Y-%m-%dT%H:%M:%SZ)
first=$(deno task build "$clock")
second=$(deno task build "$clock")
test "$first" != "$second"
if test "$#" -gt 0; then
  digest=$(deno task release:check --digest-only "$clock" "$first" "$second")
else
  deno task release:check "$clock" "$first" "$second"
fi
diff -r "$first" "$second"
deno task journey:check "$first"
deno task performance:check "$first"
deno run --no-remote --no-npm --no-prompt --allow-read="$first/www/knowledge" scripts/check_knowledge.ts "$first"
deno run --no-remote --no-npm --no-prompt --allow-read="$first/www" scripts/smoke_discovery.ts "$first"
deno run --no-remote --no-npm --no-prompt --allow-read="$first/www" scripts/check_compatibility.ts "$first"
python3 -B scripts/check_generated.py "$first"
printf 'Identical builds in %s and %s\n' "$first" "$second"
if test "$#" -gt 0; then
  test "$revision" = "$(git rev-parse --verify HEAD)"
  release=$(deno run --no-remote --no-npm --no-prompt --allow-read=.build --allow-write=.build scripts/export_release.ts "$first" "$digest" "$revision" "$clock")
  if test "$1" = --candidate; then
    deno task release:package "$release" --candidate "$revision" "$clock"
  else
    printf '%s\n' "$release"
  fi
fi
