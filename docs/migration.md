# Migration baseline and release freeze

Source revision `7d7759fb89bc4a87cd479ab89969e27c8478e47f` pins PaperMod at `3bb0ca281fd17eff8e3489011a444f326d7c4c72`. The [earlier audit](../homelab-drafts/new-me-audit.md) records ten rendered posts with Hugo Extended 0.147.9. That measurement belongs to the historical Hugo build. The removed deployment steps used 0.101.0, below the recorded theme minimum of 0.146.0.

The [PR workflow](../.github/workflows/validate-site.yaml) runs the offline TypeScript validation script only when `OFFLINE_SITE_RUNNER_READY` equals `true`. The isolated self-hosted runner needs preinstalled tools. Checkout skips submodules and the job installs nothing. Runner availability and CI success remain unverified.

## Frozen local evidence

The [baseline](migration-baseline.json) captures the version 1 map at `7fe6721b4364bd45c9b80a756cee263210048314` with stable IDs, slugs, authors and SHA-256 fingerprints of UTF-8 Markdown after the closing front matter delimiter line, including trailing whitespace. Inventory tests pin the file digest. Keep it unchanged through conversions. Record reviewed body edits separately with the ID, both fingerprints and the reason.

Run the [offline commands](../README.md#offline-migration-inventory) on a clean source tree. The map contains internal draft evidence and must stay outside public artifacts.

| Evidence | Finding |
| --- | --- |
| sources | 11 articles and one search layout. Ten dated non-drafts are candidates only. The retrospective has no date and is marked draft despite the brief describing it as public. |
| saved | 34 tracked files with eight article pages. WorkChoir and Docker Sandboxes are missing from both saved pages and sitemap. Canonicals use localhost and robots disallows all crawling. |
| assets | 19 files. The prior audit observed Hugo copying all seven SVG and Mermaid files under year-building-ai despite draft exclusion. Quarantine that entire directory. |
| routes | 60 unique paths including inferred and excluded entries. Snapshot presence and sitemap membership are independent. Compare 82 saved heading IDs within their pages. Fragments for missing articles remain unknown. |

## JSON header migration

All eleven articles and Search now use version 1 JSON headers. The three
existing descriptions became summaries. Eight articles and Search gained
summaries for review. The change adds no update dates. Hello World's old
weight has no effect on chronological order. Search keeps its undated route.

At the 2026-12-22 UTC selection boundary, ten historical articles and twelve
historical assets qualify. The retrospective and its seven files remain
excluded. The header conversion preserved all twelve bodies, including
Search's trailing newline. The [migration tests](../tests/migration_test.ts)
also check the original dates, cover, attribution, routes, tags and ordering.

## Reviewed TDD image edit

The owner approved reuse of `/absolutes.jpg` in the TDD article with the
alternative text “Only a Sith deals in absolutes.” The [edit record](migration-edits.json)
stores the exact HTML and Markdown and both body fingerprints. This approval
does not authorize redistribution of the article as Markdown.

Inventory tests allow only this edit and pin the resulting hash. Migration
tests reverse exactly one Markdown image and compare the reconstructed body
with the frozen hash. The other eleven bodies must match directly. Regenerating
the current map changed only the TDD body fingerprint.

## Reading the [generated map](migration-map.json)

Version 2 reports current metadata including publication and expiry dates, visibility and editorial status. Search is a page. Historical paths remain in scope even when tags change. The historical totals above apply only to the baseline. Inventory tests compare each original source by ID and check saved evidence, asset membership and historical route decisions. New records can increase totals. Record externally verified exceptions with dated evidence separately from generated observations.

Paths are relative to the configured origin `https://dolfo.codes`. A saved index.html maps to its directory. Each row gives the old path, proposed destination and decision.

- **preserve** keeps the path, subject to eligibility and asset review. Includes the root, posts, search, tags, categories, their existing feeds, JSON search, sitemap, robots and 404. Preserve the robots endpoint pending a policy decision.
- **alias** keeps the observed page-one behavior. Saved HTML refreshes from `/posts/page/1/` to `/posts/`. HTTP behavior is unknown. Use single-hop permanent redirects for confirmed URL changes and test for loops.
- **verify-taxonomy** projects six tag slugs and corresponding feeds from dated source tags. Verify spellings, case, pagination and additional terms externally.
- **review** leaves the four fingerprinted theme bundles unresolved. Check inbound dependencies before retiring them.
- **exclude-archived** withholds a private archived record.
- **exclude-draft** withholds private drafts and associated files. A null destination never authorizes deletion.

## Evidence required before sign-off

Obtain an authorized dated crawl with statuses, redirect chains, canonical URLs, dates, metadata, anchors, links, media, taxonomies, search, feeds, sitemap and robots. Reconcile differences against the map. Capture mobile and desktop screenshots, keyboard and accessibility results and performance baselines with device and network conditions. Compare relevant engineering portfolios, project docs and knowledge gardens. Record dated official sources on framework maintenance, rendering, search, accessibility, SEO, hosting and discovery formats in the ADR. All remain unavailable offline. No live parity is established.

## Release and recovery

The manual production workflow intentionally fails without checkout, credentials or release actions. The [manual preview workflow](vercel.md#approve-a-preview) verifies an approved candidate on a separate GitHub-hosted runner and skips domain assignment. A successful preview provides review evidence only. Independently verify Vercel Git integration and other host triggers before relying on the freeze. Keep the domain and provider unchanged.

Before cutover, retain a verified known-good deployment or immutable artifact externally and record its ID and restoration test. None is verified here. Require separate owner approvals for preview and production of the reviewed public artifact. Check redirects, content types, cache headers, critical paths and draft exclusions in preview and again after release.

If checks regress, halt promotion or restore the verified prior deployment under authorization and repeat those checks. For source recovery use the recorded content, configuration and theme pin with the historical validator. Keep the production freeze in place and avoid restoring old push workflows. The localhost snapshot is unsuitable for rollback.

## Local compatibility check · 2026-12-22

`deno task validate` compares two builds at one clock, then checks the
generated files through in-memory preview responses. The independent Python
check parses the XML, verifies exact canonical coverage and compares feed
items with the public manifest. The historical decisions remain unchanged.

| Current map outcome | Paths | Local expectation |
| --- | ---: | --- |
| Preserve | 36 | 200 except for the error document, which returns 404 |
| Inferred taxonomy | 12 | Six tag directories and their RSS feeds return 200 |
| Permanent alias | 1 | `/posts/page/1/` returns 308 directly to `/posts/` with the query intact |
| Draft exclusions | 10 | 404 for both product drafts, the retrospective and its seven files |
| Theme review | 4 | 404 pending inbound-link evidence |
| Pending crawler policy | 1 | `/robots.txt` stays absent |

The current total of 64 includes About, WorkChoir and the two staged products.
The frozen inventory has 60.

Historical tests use 2026-12-22. For a public project outside the frozen
inventory with a later publication date, reconciliation requires 404 before
that date and 200 from publication onward. Each route is checked independently.
Pass the original build clock as the optional second argument to
`scripts/check_compatibility.ts` when checking a historical build.
The full inventory test advances to the latest published project date if
needed. Release validation omits the clock argument and requires every
preserved project route to resolve.
Unknown paths serve the same accessible error document as `/404.html` with
status 404. The error document has no canonical and stays out of the sitemap.

Only public article tags produce compatibility listings. Lowercase ASCII
letters, digits and hyphen-separated words are supported after replacing
spaces with hyphens. Ambiguous spellings fail the build. Other labels have
no inferred URL. The empty categories directory points readers to Topics.

### Package a validated export offline

Run `deno task release:export` as described in [engineering](engineering.md).
Pass its final directory to `deno task release:package .build/release-<suffix>`,
substituting the actual suffix. Use the same isolated checkout and trusted
export. The digest detects changes to the payload but cannot authenticate a
replacement of both the evidence and the payload.

The task prints a fresh `.build/vercel-<suffix>/.vercel/output` directory.
Only this directory forms the Build Output API v3 package. It contains
`config.json` and `static/`. The task checks the public digest and route
inventory, copies the checked bytes and verifies the written package. It
does not rebuild, read the historical Hugo output or publish anything.
Keep `release.json` and the build manifest private. The public digest covers
the original `www/` tree. The sole extra static file, `/revision.json`,
contains just the full Git SHA in a `revision` field. Like the export, this
marker identifies HEAD and cannot identify uncommitted changes.

Alias rules precede directory normalization. Both forms of
`/posts/page/1/` redirect directly to `/posts/` with 308. Directory
redirects also use 308. Locations omit a query so the host can forward the
original query. Directory URLs resolve to their own index documents.
Direct requests for `/404.html` and filesystem misses use that document
with status 404. Responses use `Cache-Control: no-store`, `nosniff` and
the preview MIME types. Review the package allowlist when adding output
formats. Crawler policy approval remains a production gate.

### Hosting evidence still required

The offline tests model the generated rules, including query forwarding.
Before host acceptance, verify the serving root, directory normalization,
query handling,
single-hop redirects, custom 404 status, cache and MIME headers against an
authorized dated capture. Reconcile tag spellings and old theme references
separately. No production behavior was observed.

The optional third argument to `generate` accepts an explicitly approved
policy with `ownerApproved: true` and nonempty user-agent directives. The
renderer appends the canonical sitemap URL. Only synthetic tests supply
this argument. The CLI has no policy configured and the release checks
reject robots output until the owner approves actual directives and the
checks are updated for that reviewed policy.

Keep the ten historical articles, twelve assets and 82 saved heading IDs
anchored to the migration evidence. Real project tests read each page’s
editorial state and date independently. Product availability and waitlist
access do not establish a page publication date.

Synthetic projects exercise the millisecond before and the instant of each
publication across HTML, the manifest, both resource and project catalogs,
search and the sitemap. A dated private draft stays absent throughout.
The private project fixture and in-memory draft copies keep preview isolation
covered even after both product pages become public. A build missing a future
preserved project can pass historical reconciliation only with the appropriate
clock. The same build must fail complete release reconciliation.
