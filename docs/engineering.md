# Engineering guide

Start with the [local commands](../README.md#local-development). Run `sh scripts/validate-site.sh` before review. Resolve version failures using an already provisioned environment. Builds require no remote modules, npm resolution or deployment credentials.

## Execution boundaries

Deno tasks disable remote imports, npm and permission prompts. Tool verification invokes only Pandoc and Python for version checks. Generation reads content and static assets, imports local registries and writes only under ignored `.build/`. The validation script keeps its cache and temporary files there. Treat subprocesses as trusted binaries outside Deno’s permission sandbox. Pandoc receives data on stdin with fixed arguments and its own sandbox enabled. Preview grants network permission only for 127.0.0.1 port 8000 and serves the generated file map. Never serve the checkout or the parent build directory.

For reproduction, pass an explicit UTC instant such as `deno task build 2026-12-22T00:00:00Z`. Compare the printed directories with `diff -r`. Current-time builds use publication and expiry rules. The fixed-clock regression test pins the ten-article migration baseline. Review changes in eligibility and inventory before changing expectations.

## Verifying the shared header

`src/render/layout.ts` loads `/assets/theme.js` synchronously before the
stylesheet so a valid `pref-theme` value of `light` or `dark` applies
before body rendering. This adds a blocking local request. The script
binds the button at DOM readiness. Missing or invalid values follow
system changes until activation. If storage throws, the page still
honors the selection in memory. Clear the key and reload to test system
mode again.

Run `sh scripts/validate-site.sh` to check the script, palette parity,
navigation, fragments, draft and public asset serving, manifest and exact
generated asset bytes. Every HTML page including 404 requires the theme
script once. Search additionally requires its module and resources with
code blocks require the reading module. JSON-LD is checked separately.

For browser review, use an isolated profile. Set each saved value against
the opposite system preference and reload. Check the first frame and tab
through both navigation landmarks. Activate the toggle with Enter and Space,
then follow Writing and return via Approach. Repeat with invalid storage,
denied access and scripts disabled. Compare layout and focus with the
[header review](design-system.md#header-review-on-2026-12-23).

## Measuring search

Run the benchmark with the build instant to reproduce its eligible corpus.

```sh
deno task search:measure 2026-12-22T00:00:00Z
deno task search:measure 2027-01-01T00:00:00Z
```

Omitting the argument retains the first clock. Supply a UTC timestamp ending
in `Z`, with seconds and optionally one to three fractional digits. Invalid
calendar dates, offsets, date-only inputs and extra arguments fail before
generation. Compare record counts, uncompressed bytes and ordered result IDs
alongside the [local query timings](architecture.md#search-measurements-by-publication-date).
Use the actual publication instant when measuring a newly approved page.

A valid clock still requires a consistent collection. On 2026-12-18 UTC
the Docker Sandboxes article references `workchoir-origin`, which becomes
eligible on 2026-12-19. Generation rejects that unresolved relationship,
so the benchmark cannot report a corpus for December 18.

## Pull request validation

The [workflow](../.github/workflows/validate-site.yaml) gates the same script on the repository variable `OFFLINE_SITE_RUNNER_READY` equalling `true`. The job runs on a fresh GitHub-hosted machine, which is deleted afterwards. It checks out sources without submodules or persistent credentials, then runs `scripts/validate-isolated.sh`. That script builds a container image with the exact [tool versions](../README.md#local-development) and runs the validation in it with no network access, no secrets and no extra privileges. Only building the image uses the network. The base images and Pandoc are pinned by SHA-256 in `.github/site-checks.Dockerfile`. When a tool version changes, update that file and `scripts/check_tools.ts` together. Never use a self-hosted runner here: the repository is public, so a pull request could run code on that machine. A skipped job provides no validation evidence.

## Inventory maintenance

Use the [Deno tasks](../README.md#offline-migration-inventory) with Deno 2.9.8 and bundled TypeScript 6.0.3. The generator reads only the content and static trees and the frozen baseline and writes only the map. Tests also read the map and workflow files. Neither task grants network, subprocess or environment access to inventory code.

The scan includes untracked files in those trees. Compare against `git ls-files content static` before accepting changes. The adapter recognizes the observed header subset. Review format changes explicitly, including new draft media directories and slug overrides. Counts pin the migration baseline. Investigate differences before adjusting tests. Never use candidate status as permission to publish.

## Review

Review source and asset changes against the [publishing rules](publishing.md). Check generated pages, image descriptions, keyboard use and external references separately. The offline checks do not request external URLs or run a browser. Keep the frozen baseline untouched. The manual release gates remain closed. Record sanitized reproduction steps and verification gaps without private data.

## Draft isolation

The public build and ordinary preview use `generate`. Only the build entry
point writes a site and manifest. The separate `preview:draft` task grants
loopback access at 127.0.0.1 port 8001 and no Deno write permission.
`selectPreview` validates the public collection independently before checking
the combined records. This prevents a draft from satisfying a missing public
dependency. The shared renderer uses the combined set for reading, search
and catalog review. Feeds and sitemap keep the public selection.

The draft handler serves only the in-memory file map, checks host and origin,
and sends no-store, no-referrer and noindex headers. SVG bytes pass through
the Python build validator on stdin before serving. Treat Python and Pandoc
as trusted subprocesses. No draft server runs in CI. The normal content tests
include [in-memory preview scenarios](../tests/preview_test.ts) without network
or Deno write grants. CI builds only public trees.

For review, start with the [content model](content-model.md) and
[publishing checklist](publishing.md). Trace source validation in
`src/content/`, assembly in `src/build.ts`, presentation in `src/render/`
and catalogs in `src/knowledge/`. Report changed paths, reproduction commands,
observed results, unresolved evidence and any untested behavior.

## Reproducing release checks

Use the same checkout, pinned tools and UTC instant for both builds. Run
from the repository root with a fresh or trusted local build directory.

```sh
clock=2026-12-22T00:00:00Z
first=$(deno task build "$clock")
second=$(deno task build "$clock")
deno task release:check "$clock" "$first" "$second"
deno task performance:check "$first"
python3 -B scripts/check_generated.py "$first"
```

The normal `deno task validate` run picks one current UTC instant and
includes these checks, a recursive diff and the negative fixtures.
Keep the printed digest and payload JSON outside the serving root. For the
example clock at revision `7feb8e1` with these checks, the 69 public files
and private manifest produced SHA-256
`75f812e7f24b6a74ac7e2a0112cfc72931bb885577581a84805aa3c794975557`.
Changes in eligibility, source or rendering can legitimately change it.
Investigate differences before recording new [release evidence](release-checklist.md).

### Exporting a validated build offline

Run `deno task release:export` from a clean, isolated Git checkout of the
intended revision. This runs the full validation with one UTC clock. It
checks both fresh builds against the generated reference and rechecks the
first build's full fingerprint after the remaining checks pass. It never
selects a directory by age. Normal `deno task validate` skips export and
requires no Git lookup.

Only on success, take the last output line as the new
`.build/release-<suffix>` directory. Only its `www/` contents are public.
The private build manifest stays in the original build. Keep the sibling
`release.json` private as well. It records Git HEAD as `revision`, the UTC
build `clock` and `publicSha256`. HEAD must remain unchanged during the run.
Uncommitted edits are not identified by HEAD.

To reproduce the public digest, call `fingerprint(readTree(root))` from
`scripts/check_release.ts` with the staged `www` as root. The digest covers
sorted paths relative to that root with a leading slash, byte lengths and
file hashes. It differs from the full build digest above. Discard failed
runs and ignore any earlier exports. No publication step runs.


## Journey checks and private comparisons

After regeneration, fingerprint comparison and recursive diff,
`deno task journey:check .build/site-<suffix>` checks the first identical
tree. Pass the build directory containing the private manifest. The check
reads the expected public evidence, checks the default homepage fragment,
guide targets, original canonical and article heading links, and scans paths
and bytes for known private and review markers. The independent Python HTML
and link inspection, full route reconciliation and byte gates still apply.
Marker checks cannot establish editorial approval.

Use the same UTC instant for both sides of a comparison.

```sh
deno task journey:review 2026-12-23T00:00:00Z --fixture
deno task journey:review 2026-12-23T00:00:00Z
```

The first command uses synthetic claims from `tests/fixtures/assistance.ts`
for engineering checks only. The second requires resolved public evidence
with an approach tied to the featured original, a verified decision and
a benefit/cost pair or alternative. An empty registry stops this command
before any review directory is created. Follow the
[owner gates](journey-validation.md) before using any material with readers.

Each successful run prints a fresh `.build/journey-review-*/` directory.
Treat A and B as separate document roots. Neither contains a build manifest.
Compare with `diff -qr "$root/A" "$root/B"` using the printed directory as
`root`. Expect status 1 and only `index.html` listed. The generator checks
both trees against existing payload limits. Tests verify the exact allowed
homepage transformation and unchanged files. Absolute citations retain
their canonical destinations. Offline checks map their paths to generated
files locally. Live correspondence requires separate verification.
Never copy the review directories to a release or expose the parent directory.

## Building an immutable release candidate

Leave `PRODUCTION_BRANCH` unset until the owner confirms the production
branch in Vercel. Set this GitHub repository variable to the exact short
branch name. GitHub evaluates the [candidate workflow](../.github/workflows/build-release.yaml)
on branch pushes and manual dispatches. Only the configured branch can run
the job. Select that branch for a manual retry. Tag, deletion and pull
request events cannot produce a candidate. A rerun uses the original SHA
and gets a distinct attempt number.

The job uses the same offline container as pull requests. Only the checkout,
the image build and the artifact upload use the network. Never give this job
deployment credentials. It is skipped while `OFFLINE_SITE_RUNNER_READY` or
`PRODUCTION_BRANCH` is unset. A skipped job supplies no release evidence.

For local review in a clean disposable checkout, run
`sh scripts/validate-site.sh --candidate "$(git rev-parse HEAD)"`.
The script checks HEAD, validates and exports the first verified build,
then packages that export with the same revision and UTC clock. An existing
`.build/candidate` causes failure. Only a successful run reaches upload.
Hidden files are included solely within this fresh directory to preserve
`.vercel/output`. Keep the sibling `candidate.json` outside the serving root.

For review, record the successful workflow run, attempt, source SHA,
artifact ID and GitHub archive digest. Select the immutable artifact
`site-<sha>-<run-id>-<attempt>` from that run. Reject incomplete or failed
runs. Verify the archive digest before extraction and compare these values
with the private candidate record.

- Match `revision` to the run SHA and `.vercel/output/static/revision.json`.
- Check the UTC `clock` and recompute `publicSha256` over the static tree
  excluding the generated `/revision.json` marker.
- Recompute `outputSha256` with `fingerprint(readTree(root))` at
  `.vercel/output`, including routing configuration and the marker.

Both deployments remain frozen. Candidate verification grants no publication
approval.
