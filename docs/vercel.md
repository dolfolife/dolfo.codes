# Checking a Vercel release

GitHub Actions builds a candidate when the configured production branch and
isolated runner gates pass. Candidate upload does not publish the site. Both
deployment workflows remain frozen. The active Vercel configuration, deployment
and domain assignment require separate evidence.

## Read-only settings audit

Record the observation time in UTC and the following values before any
separately approved cutover.

1. Match the Vercel team, project ID, connected repository and exact production
   branch spelling to the intended project and GitHub `PRODUCTION_BRANCH`.
   Confirm the Actions run, attempt, source SHA and artifact name. Check
   `OFFLINE_SITE_RUNNER_READY` and runner availability if no candidate appeared.
2. Record the Vercel root directory, framework preset, install and build commands,
   output override and ignored-build rules. Flag Hugo or `public/` settings.
   The tracked snapshot is obsolete. The generator writes `.build/<build>/www/`.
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
script and index, sitemap and main, posts, tags and categories feeds. It checks
content types, no-store, nosniff, one-hop 308 destinations and custom 404 bytes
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
