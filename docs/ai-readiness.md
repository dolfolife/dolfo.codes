# AI-readiness assessment

## Offline discovery evidence · 2026-12-22

The [knowledge interface](knowledge-interface.md) exposes three v1 catalogs, a For Agents guide and experimental `/llms.txt`. The local build has nine articles, one undated About page, seven populated topics and zero public projects. Structured metadata uses the author registry’s ID and display name. External profiles remain unverified and are omitted.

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
