#!/bin/sh
# Runs validate-site.sh in a container without network access or credentials.
set -eu
cd "$(dirname "$0")/.."
docker build --tag dolfo-site-checks - < .github/site-checks.Dockerfile
exec docker run --rm --network none --cap-drop ALL \
  --security-opt no-new-privileges --user "$(id -u):$(id -g)" \
  --volume "$PWD:/site" --workdir /site --env HOME=/tmp \
  dolfo-site-checks sh scripts/validate-site.sh "$@"
