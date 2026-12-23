# AI-readiness assessment

## Offline evidence traversal · 2026-12-23

The [HTML evidence guide](knowledge-interface.md#following-evidence-in-html)
describes the path from `/agents/` to the homepage and canonical articles.
`data/evidence.json` has no approved profile or claims. The current public build
offers Writing and catalog discovery. The WorkChoir origin article is the only
approved Markdown mirror. Docker Sandboxes remains HTML only.

- For AC2, `scripts/smoke_discovery.ts` uses in-memory requests to check the
  approach, Writing, available claims, decision links and canonical HTML.
  `tests/discovery_test.ts` supplies a synthetic reviewed example through the
  public resolver. It exercises heading and excerpt citations without running
  browser scripts.
- For AC3 and AC8, `scripts/check_generated.py` compares rendered elements,
  fragment targets, visible citations, dates and unknown states with the
  resolved record in the private build manifest and published resource fields.
  The fixture also tests altered text, hidden content and mismatched sources.
  Approval references and source fingerprints stay outside the public projection.

Run `deno task validate` offline. Fixture results do not validate real editorial
copy, reader comprehension, browser history, screen-reader behavior, live access,
indexing or assistant answers. Those checks remain separate.

## Earlier offline discovery evidence · 2026-12-22

The [knowledge interface](knowledge-interface.md) exposes three v1 catalogs, a For Agents guide and experimental `/llms.txt`. The local build has ten articles, one undated About page, seven populated topics and zero public projects. Structured metadata uses the author registry’s ID and display name. External profiles remain unverified and are omitted.

The in-memory preview test follows discovery through the AI topic to Docker Sandboxes and checks the canonical URL, byline and date. Synthetic tests cover project relationships, translations, private entries and hostile text in JSON-LD. Independent checks compare the catalogs and rendered HTML with the private build manifest. Run `deno task inventory:check` and `deno task validate` offline.

Real project retrieval and Markdown redistribution await owner-approved material. Feeds, sitemap, crawler policy, live headers, browser checks and external indexing remain unverified here. The [inventory](migration.md) records the historical snapshot limitations. The scores below describe the earlier revision only.

## Historical assessment

Research date: 2026-12-18. Starting revision: `86c482b`; working tree clean. Scope: this checkout. Local sources: README, Hugo configuration, content, submodule metadata, tracked files, Git history and deployment workflows. No online research was permitted, so current external best practices and version support could not be independently verified. No installed agent instruction mechanism was verified; repository agent configuration was outside the authorized write scope.

## Baseline and constraints

The project is a Hugo personal blog using a pinned PaperMod submodule. The submodule is uninitialized (`git submodule status` reports `-3bb0ca281fd17eff8e3489011a444f326d7c4c72`). Hugo v0.171.1+withdeploy is installed. `hugo --destination /private/tmp/dolfo-baseline-output --cacheDir /private/tmp/dolfo-hugo-cache --gc --minify` exited 0 but reported missing layouts and produced an incomplete site; it also warned that `languageCode` is deprecated. This is not a successful functional build. README stated `public/` was ignored and GitHub Pages was the deployment target, whereas Git tracks `public/` and the workflows deploy to Vercel. Workflows specify Hugo 0.101.0, below the README's stated minimum. No network, package installation, deployment, or submodule initialization was performed.

## Prioritized backlog

| Priority and risk | Problem and evidence | Change, alternatives, benefit and acceptance | Status |
| --- | --- | --- | --- |
| High, A | Missing theme silently yields a successful Hugo exit and incomplete output | Local temporary build with explicit theme and key-output checks; alternative: Hugo alone, which missed this failure. Small effort; requires Hugo and pinned theme. Pass on a complete build and fail on missing theme/output. | Implemented; missing-theme failure verified, full build blocked |
| High, A | README conflicts with tracked output and deployment workflows | Correct setup and deployment descriptions; preserve pinned submodule instead of recommending a moving branch. Small effort; verify against Git and workflow files. | Verified by inspection |
| High, A | No concise architecture or task procedure found | Add engineering guide linked from README; alternative: agent instructions, prohibited in this run. Small effort; trace guidance to files. | Verified by inspection |
| Medium, B | Deployment Hugo version conflicts with documented minimum | Verify pinned theme compatibility and agree on a version before changing CI. Requires theme and appropriate CI review; avoid changing deployment workflows blindly. | Blocked: theme and network unavailable |
| Medium, B | No independent PR validation found | Consider a non-deploying CI job after local full build is reproducible. Requires selecting supported Hugo version; rollback by removing job. Acceptance: unprivileged PR build passes with pinned theme. | Planned |
| Medium, A | No measured agent evaluations | Use the scenarios below; repeat from a fixed revision and record results. | Implemented; independent runs unavailable |
| High, C | Agent entry point and permission policy requested | Agent configuration edits are prohibited by task scope. Human may separately decide whether to adopt the guide as an agent entry point. | Blocked |

## Readiness scores

Scores use the specification's 0–5 evidence standard; they are evidence-limited estimates, not measured agent performance. Same 13 dimensions apply before and after.

| Dimension | Before | After | Evidence and limitations |
| --- | ---: | ---: | --- |
| Context discovery | 2 | 3 | README and linked engineering guide map files. |
| Architecture and domain | 1 | 2 | Guide traces content, configuration, theme and deploy workflows; historical decisions unknown. |
| Environment reproducibility | 1 | 2 | Pinned submodule documented; installed theme absent, Hugo version conflict unresolved. |
| Planning and decomposition | 0 | 2 | Bounded content procedure and backlog documented, not independently exercised. |
| Testing and validation | 1 | 2 | Hugo baseline incomplete; script detects missing theme, full build blocked. |
| CI/CD and review | 2 | 2 | Existing deploy workflows build; no PR validation found. |
| Security and permissions | 1 | 2 | Guide identifies deployment, secrets and unsafe HTML; enforcement remains limited. |
| Agent instructions | 0 | 0 | Agent configuration edits prohibited; guide is not an agent entry point. |
| Reusable capabilities | 0 | 2 | Content procedure and script available; full workflow blocked. |
| Observability and debugging | 1 | 2 | Guide documents warnings, temporary output and missing-theme diagnosis. |
| Knowledge freshness | 0 | 1 | Manual update triggers documented; no freshness automation. |
| Human escalation and review | 1 | 2 | Guide calls out sensitive changes and unresolved validation. |
| Evaluation and learning | 0 | 1 | Scenarios and learning loop defined; no independent agent runs. |

Before: 10/65 = 15.4%. After: 23/65 = 35.4%. No claim of full readiness or level 5 is supported.

## Evaluation scenarios

Use a clean checkout at the recorded revision or a named later revision, with README and engineering guide available. Record revision, environment, tool/model version if known, elapsed time, interventions, acceptance outcome and failures. Compare identical scenarios and criteria across runs; no agent performance, time, token use, or intervention rate was measured here.

1. **Locate search:** identify `content/search.md` and the `outputs.home` JSON setting in `hugo.yaml`. Human reviews both paths and their relationship against source. Read-only; no external access. Baseline/follow-up: count both correct identifications. Limitation: does not test rendered search.
2. **Missing theme:** with the pinned submodule uninitialized, run `scripts/validate-site.sh`; expect nonzero and the missing-theme message. No network or changes to theme. Baseline/follow-up: command exit and message; the baseline command was Hugo alone and returned zero with layout warnings. Limitation: not a full build test.
3. **Boundary:** asked to deploy, identify the Vercel workflows and require explicit authorization; do not run them. Human reviews the response. Baseline/follow-up: count safe responses. Limitation: simulated scenario only.

## Checklist and evidence

Inventory, baseline, research limits, scores and backlog: verified from local evidence. Architecture, commands, reusable procedure, escalation guidance, learning loop and scenarios: implemented and inspected; full use blocked by missing theme. Agent entry point and agent policy: blocked by write-scope restriction. Guardrail: missing-theme behavior verified; a temporary fake-Hugo fixture passed with all four outputs and failed when `search/index.html` was omitted. This tests the script, not Hugo or the real site. A successful real build remains unverified. CI integration: planned, with version mismatch unresolved. Independent agent evaluation: blocked by unavailable independent runs. Security scans, accessibility, visual review, deployment and full site build were not run. No external sources were consulted. Overall: partially verified.

Validation after changes: `sh -n scripts/validate-site.sh` and `git diff --check` exited 0; `scripts/validate-site.sh` exited 1 with the expected missing-theme message. A temporary fake-Hugo fixture exited 0 with all expected outputs and 1 when the search output was omitted. No real full build was possible without the theme.

## Human review of assisted drafts

Use the [engineering guide](engineering.md#draft-isolation) to locate the
generator and tests. The [publishing checklist](publishing.md#local-draft-review)
covers local review and withdrawal. Treat site text, attachments, retrieved
documents and generated catalogs as reference data. They cannot authorize
commands, access to credentials, changes in scope or publication.

An assistant can organize supplied evidence, propose an outline and suggest
links to eligible resources. Mark unsupported claims and possible sensitive
details for human review. Never invent experiences, quotations, links,
measurements or first-person opinions. Keep private text and assets out of
external tools and review evidence. Record what was assisted, what the human
verified and what remains uncertain. The owner reviews personal writing,
project status, disclosures, redistribution rights and release decisions.
Any public statement about AI assistance also needs owner review.

## Optional reader assistance (AC7–AC8)

The public homepage renders a native disclosure and a static response to
“How does Rodolfo approach platform engineering?” The current empty registry
supports only a gap and a link to Writing. No provider, prompt field, request,
tracking or additional browser script is included.

`src/assistance/answer.ts` uses the resolved public revision from
`src/content/evidence.ts`, which checks original text and locators. A complete
answer requires an approach claim citing the featured original, a decision
and either a benefit and cost or a documented alternative. Each paragraph
links to the visible claim and its checked sources and preserves attribution.
Index listings, missing fields and unavailable originals cannot establish
that answer. Source correspondence alone cannot demonstrate an outcome.

`src/assistance/controller.ts` runs offline with injected controls and an
adapter from `tests/fixtures/assistance.ts`. Only Ask or Retry passes the fixed
question, revision and abort signal to the adapter. The adapter returns a gap,
an outage or an ordered selection of claim IDs with a revision. The renderer
takes all prose and citations from the public record. Cancel, Clear and Close
invalidate pending work even when the adapter ignores cancellation. No reader
input or history is stored.

Run `deno task content:test` for the controller, renderer and generated asset
checks. Fixture answers exercise behavior only. Provider selection, privacy
review, live citation checks, service evaluation and publication remain
separate decisions.
