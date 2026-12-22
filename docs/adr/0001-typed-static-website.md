# ADR 1 — A typed static website

Accepted for incremental implementation at the [migration baseline](../migration.md). The owner wants a personalized, statically checked site independent of a blog framework. This supersedes the retention proposal in the [historical audit](../../homelab-drafts/new-me-audit.md).

| Option | Consequences |
| --- | --- |
| Hugo and custom layouts | Lowest immediate risk to Markdown and routes. Theme and template behavior remain outside TypeScript checks and the framework dependency remains. |
| Astro with TypeScript | Content collections and components could reduce custom code. Its dependencies are unavailable offline here. Template and URL compatibility would still require migration tests. |
| Deno, strict TypeScript and Pandoc | Selected. Built-in checks and tests, portable Markdown and ordinary typed templates produce static files for existing hosting. We own metadata validation, routing, escaping, accessibility and search quality. |
| Dynamic application | Server state offers little for public reading and retrieval. Runtime maintenance, attack surface and potential hosting costs increase. |

Target Deno 2.9.8 with TypeScript 6.0.3, Pandoc 3.14 and Python 3.15.2. Only Deno is needed for inventory. Conditional PR validation checks these pins. Avoid remote imports and package resolution. Generation grants subprocess access only to Pandoc.

Retain the merged generator and share its metadata validation with inventory. A separate inventory parser had rejected versioned JSON and assumed every source was a post or Search. Freeze the original observations once and regenerate only the current projection. This duplicates historical evidence on disk but lets reviewers distinguish intentional growth from lost routes or body changes without maintaining a second editorial catalog.

Require versioned JSON at the live collection boundary. Keep the historical
parser for compatibility checks so the same inventory can compare both formats.
This separates the header conversion from any body edits. A later image change
requires its own review and fingerprint evidence against the frozen baseline.

Keep canonical HTML readable without scripts. Compare deterministic lexical search with title and summary weighting against the current substring implementation using the same corpus, queries, timings and payload measurements. Measure build time and page performance before setting budgets. Test Pandoc heading IDs, punctuation, tables, code and images against legacy evidence and supply compatibility anchors where needed. Additional types should extend the validated union and reusable layouts.

No external references were verified offline. Dated official documentation and comparison research remain [sign-off gaps](../migration.md).

## Portfolio generation decision, 2026-12-22

Use one clock and one public selection for editorial resources, media,
navigation and the existing four-field search index. Keep Search separate
as a utility. Derive conditional hubs from eligible entries so the Markdown
link checker and navigation agree on available destinations. Reserve hub
paths even when empty. Build in memory and reject duplicate writes before
creating a public tree.

The private manifest separates typed resources, generated routes, utilities,
presentation and search artifacts, and selected media. Python independently
reconstructs expected listings and verifies the emitted file set, public
links in both directions, dates, lifecycle labels and navigation. This
duplicates some routing rules but catches drift between templates and the
manifest. The migration map tracks source observations separately.

At the 2026-12-22 selection boundary, ten articles and undated About qualify.
Lab reuses the Docker article. No project qualifies. Synthetic records exercise
the other layouts without granting publication approval. Live redirects,
metadata, feeds, media, visual baselines, comparisons and current external
references remain [open evidence gaps](../content-gaps.md).

## Minimal project pages

Extend the project record so the owner can describe product maturity independently
of the page’s publication state. Keep stable lifecycle codes in both catalogs
and map them to readable labels in shared lists and project details. A product
can link to its website without implying a public repository or contribution path.

Keep `beta` and `private-beta` distinct. Adding a lifecycle code preserves v1
record shapes but requires consumers with exhaustive enums to accept `beta`.
Use the optional project field `websitePurpose` to label a verified HTTPS
`website` as “Join the waitlist” independently of maturity. A native link
keeps keyboard navigation and leaves registration to the destination site.
Keep this presentation choice out of both catalogs.

When only a summary is verified, use that field for the visible description
and search text. This avoids repeating copy or inventing details to fill a body.
The private build manifest marks these pages so Python can verify the exception
without weakening body checks for full pages. The public catalog shapes and
the separate Markdown approval decision stay unchanged.
