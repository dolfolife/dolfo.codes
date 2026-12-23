# The exact tools that scripts/check_tools.ts requires. No site files are copied in.
FROM denoland/deno:bin-2.9.8@sha256:b507583d3c68ba69f3ed2ce5969ae5b8b70f43421c781279c7aea06435263543 AS deno
FROM python:3.15.2-slim-trixie@sha256:08a4c22c92b79ec821a7ad49768480039ee5b7accac3955228e75366e30abc8e
COPY --from=deno /deno /usr/local/bin/deno
RUN set -eu; \
  apt-get update -qq; \
  apt-get install -y -qq --no-install-recommends ca-certificates curl diffutils git; \
  rm -rf /var/lib/apt/lists/*; \
  arch=$(dpkg --print-architecture); \
  case "$arch" in \
    amd64) sum=c5f4720cdefb3f7bdc5d07202ef579feef0d1370773c873804dd8fdaa8c4f1b8 ;; \
    arm64) sum=c692f3d78a415741bbbac4cdbbbe26fa7edca1f43d2301b982fbf4009cc8cf7f ;; \
    *) exit 1 ;; \
  esac; \
  curl -fsSL -o /tmp/pandoc.tar.gz "https://github.com/jgm/pandoc/releases/download/3.14/pandoc-3.14-linux-$arch.tar.gz"; \
  echo "$sum  /tmp/pandoc.tar.gz" | sha256sum -c -; \
  tar xzf /tmp/pandoc.tar.gz -C /usr/local --strip-components=1; \
  rm /tmp/pandoc.tar.gz
