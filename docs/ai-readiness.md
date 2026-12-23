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

Real project retrieval and Markdown redistribution await owner-approved material. Feeds, sitemap, crawler policy, live headers, browser checks and external indexing remain unverified here. The [inventory](migration.md) records the historical snapshot limitations.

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
