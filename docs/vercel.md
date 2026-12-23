# Checking a Vercel release

## Vercel project settings

GitHub Actions runs the Deno and Pandoc build and packages the pages and
routing rules in `.vercel/output/`. The deployment workflows upload that
package with `vercel deploy --prebuilt`, bypassing Vercel's build step.
There is no dashboard build command. Even `deno task build` writes to a
fresh directory on each run and skips the release packaging step.

The repository contains no prebuilt site, so a Vercel Git deployment of a
branch has nothing to serve. `vercel.json` disables Vercel Git deployments.
Keep it in place and publish only prebuilt releases. After the [settings audit](#read-only-settings-audit),
use these values.

| Vercel setting | Target for prebuilt releases |
| --- | --- |
| Framework Preset | Other |
| Build Command | Empty, Override off |
| Output Directory | Unset, Override off |
| Install Command | Override off |
| Development Command | Override off |
| Root Directory | `./` |

Saving these settings alone won't update `dolfo.codes`. To view a release
first, open the protected preview URL from an
[approved preview](#approve-a-preview). Open `/revision.json` and compare
`revision` with the full reviewed commit SHA. Check the homepage and
`/projects/` against the candidate. If the preview matches but the public
domain differs, check which deployment owns the domain. Only
[separately approved promotion](#promote-or-restore) moves the domain to the
reviewed release.

## Release status

GitHub Actions builds a candidate when the configured production branch and
`OFFLINE_SITE_RUNNER_READY` gates pass. Candidate upload does not publish the site. Preview and
production require independent manual approval. The active Vercel configuration, deployment
and domain assignment require separate evidence.

## Read-only settings audit

Record the observation time in UTC and the following values before any
separately approved cutover.

1. Match the Vercel team, project ID, connected repository and exact production
   branch spelling to the intended project and GitHub `PRODUCTION_BRANCH`.
   Confirm the Actions run, attempt, source SHA and artifact name. Check
   `OFFLINE_SITE_RUNNER_READY` if no candidate appeared.
2. Record the Vercel root directory, framework preset, install and build commands,
   output override and ignored-build rules. Flag any
   framework preset or output override. The generator writes `.build/<build>/www/`.
   The approved handoff uses the candidate's prebuilt `.vercel/output/` with
   routing configuration and static files. Keep candidate evidence outside the
   serving root.
3. Inspect Git integration events, ignored or canceled builds, deployment logs,
   preview protection and production promotion history. Record whether native
   Git triggers compete with Actions. Disable competing publication only during
   a separately authorized cutover once the replacement pipeline is ready.
4. Trace `dolfo.codes` to the assigned project and active production deployment
   ID. Compare its source SHA with the latest approved release and the historical
   investigation reference `b7c2e3c4ee13d24d91a992fe03eeb603911a2f2c`.
   Record the immutable deployment URL and last tested rollback ID.

## Approve a preview

1. Complete the [release checklist](release-checklist.md) and settings audit. Configure
   the GitHub `preview` environment with required owner review, self-review
   and administrator bypass disabled, and only the protected production
   branch allowed. Match the repository variable `PRODUCTION_BRANCH` exactly.
   Keep the candidate job free of deployment credentials.
2. Confirm an existing team project with Vercel Authentication or password
   protection covering previews. Set `VERCEL_ORG_ID` (team ID) and
   `VERCEL_PROJECT_ID` as environment variables in GitHub and restrict
   `VERCEL_TOKEN` and `VERCEL_AUTOMATION_BYPASS_SECRET` to that environment.
   Use the least access available for project inspection and preview upload.
3. Select a successful Build release candidate push or manual run for the
   current production branch tip. Review the exact SHA, run ID and attempt,
   `site-<sha>-<run>-<attempt>` artifact and its contents. Record the numeric
   artifact ID and the archive SHA-256 from the upload result. This digest
   covers the ZIP and differs from both tree fingerprints in `candidate.json`.
4. Dispatch `deploy-preview` on that branch with `artifact_id` and the 64
   lowercase hex digits of `archive_sha256`. Before approval compare the
   dispatch SHA and both inputs to the review record. Reject discrepancies.
   A retry needs a new dispatch and approval. The workflow checks approval
   history, run and artifact metadata, ZIP bytes, both trees and revision.
5. The hosted runner uses Deno 2.9.8 and Vercel CLI 48.10.2. It checks project
   protection and uploads only the prebuilt output with domain assignment
   skipped. It checks the returned deployment against the project, requires
   an anonymous 401 or 403 and sends the automation header only to the
   verified deployment with redirects disabled. Any failure blocks sign-off.
6. Retain the successful `preview-<run>-<attempt>` evidence artifact with
   the approval record. Check the URL, deployment ID, source, UTC times,
   digests and probe count. Failed runs may have partial evidence. In an
   authorized browser session compare layout and published content with the
   reviewed candidate and confirm the production domain assignment and
   deployment ID stayed unchanged. Record these observations separately.
   Production still requires independent authorization and a crawler decision.

## Promote or restore

Protect the GitHub `production` environment with the owner as required
reviewer, self-review and administrator bypass disabled, and only the protected
`PRODUCTION_BRANCH` allowed. Restrict changes to workflow code and environment
settings. Configure production-scoped Vercel credentials and IDs with the same
names as preview, for the audited project, with production promotion access.
Verify no competing publisher can move the domain. Set `RELEASE_OWNER` to the
exact reviewing GitHub login. Leave `CRAWLER_POLICY` unset until the owner
explicitly approves omission, then set it to `approved-omit-robots.txt`.
A different policy requires a reviewed package and verifier change.

Record a tested, ready production deployment in the environment variable
`KNOWN_GOOD`. Use JSON with string fields `id` (Vercel deployment ID),
`revision` (full SHA), `artifactId` (Actions candidate ID) and `digest`
(lowercase archive SHA-256 without prefix). Keep that archive available in
Actions throughout the recovery window. Expiry blocks release and rollback.
If the current site lacks a matching verified package and revision marker,
stop cutover until the owner establishes a compatible recovery baseline.

1. Dispatch `deploy-production` from the current protected branch tip.
   For `release`, supply the latest successful branch preview run ID in
   `preview_run`, its `approved_sha`, `artifact_id` and `archive_sha256`,
   plus the current dolfo.codes deployment ID in `current_id`. It must
   equal the recovery ID. Review all inputs before granting approval.
   Use a new dispatch for each attempt.
2. The serialized job verifies preview evidence and checks the recovery
   deployment against its archive. It stages the same reviewed output with
   domain assignment skipped. It checks the immutable URL, rechecks branch,
   preview and alias, promotes by ID and probes the public site without a
   bypass. Confirm the alias and public revision independently. Retain
   `production-<run>-1` with the run conclusion and preview evidence.
3. On a post-promotion failure, inspect the actual alias before acting.
   For an authorized restoration or drill, dispatch `rollback` with the
   current live ID and the recorded recovery SHA, artifact ID and digest.
   Omit the preview run. Obtain fresh owner approval. The job probes and
   promotes the recorded ID directly and repeats the public checks. If
   verification fails, withhold sign-off and escalate. Keep the prior
   record until sign-off and a tested replacement are available.

## What browsers keep

The packaged release and the local preview share these rules, set in
`src/content/routes.ts`.

| Files | `Cache-Control` | What it means |
| --- | --- | --- |
| Stylesheet and scripts | `public, max-age=31536000, immutable` | Kept for a year |
| Fonts and images | `public, max-age=86400` | Kept for a day, then checked |
| Pages, feeds, catalogs, search index, redirects and missing files | `no-cache` | Checked on every visit |

The stylesheet and scripts are named after their contents, such as
`/assets/site.0123456789abcdef.css`. Any change gives the file a new name, and
pages always ask for the current one. A new page can't load an old stylesheet
or script, including after a rollback. The old names return 404.

Fonts and images keep their names. After replacing one, some visitors see the
old version for up to a day. Give the new file a new name if that matters.

Packaging stops if a stylesheet or script doesn't match its name. Private
draft previews use `no-store`, so browsers keep nothing from them.

The hosting checks compare these headers exactly. A rollback package built
before these rules existed fails them, so record a newer one.

## Verify the reviewed candidate

Offline validation uses mocked HTTP responses in `deno task content:test`.
The following command makes live GET requests and requires separate network
authorization. Run it outside the isolated build with the approved artifact
extracted under `.build/candidate/`, including `candidate.json` and hidden
`.vercel/output/`. Confirm the artifact belongs to the reviewed Actions run
and compare both SHA-256 values with the retained release record. Take the
full lowercase SHA from the approval record independently of the host.

```sh
deno task deployment:verify "$DEPLOYMENT_ORIGIN" "$APPROVED_SHA"
```

Use the exact HTTPS deployment origin from the project's deployment details
(a single label under `vercel.app`). After separately approved promotion, repeat
with `https://dolfo.codes` and the same candidate. Never supply tokens, query
strings or credentials. The command sends no credentials. A protection challenge
or 401/403 leaves verification incomplete. Keep protection enabled and arrange
authorized access before retrying.

The command checks both local fingerprints, the revision marker and exact
response bytes for the homepage, projects index, WorkChoir, search page,
index, sitemap and main, posts, tags and categories feeds, plus every
stylesheet, script, font and image. It checks content types, [browser
storage](#what-browsers-keep), nosniff, one-hop 308 destinations and custom 404 bytes
on missing, withheld and representative private paths. Redirects are inspected
without following them. A nonzero exit blocks sign-off. Retain the origin, UTC
time, deployment ID, SHA and sanitized result. These probes sample the hosted
tree. They cannot establish project ownership or rule out every private file.

## Diagnose and escalate

- If the candidate check fails, confirm the approved run and artifact integrity
  before investigating hosting.
- If the deployment URL fails, compare its revision, packaged output, route
  configuration and response headers with the candidate. A matching marker
  with different page bytes still fails verification.
- If only the domain fails, compare its alias target and promotion time with
  the verified deployment. Check for a later competing deployment.

For an unresolved mismatch, prepare a support request for owner review. Include
project ID, expected SHA, observed revision or missing marker, deployment ID,
affected origin and path, UTC event times, expected and actual status and
sanitized log excerpts. Remove cookies, tokens, private content and signed URLs.
For a Git-triggered release ask Vercel to trace Git event receipt, scheduling,
ignored-build decisions and build completion. For a prebuilt release ask them
to trace the uploaded deployment ID. In either case ask which output settings
or domain promotion events explain the served revision. Sending requires
separate authorization.
