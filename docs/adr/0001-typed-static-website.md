# ADR 1 — A typed static website

Accepted for incremental implementation at the [migration baseline](../migration.md). The owner wants a personalized, statically checked site independent of a blog framework. This supersedes the retention proposal in the [historical audit](../../homelab-drafts/new-me-audit.md).

| Option | Consequences |
| --- | --- |
| Hugo and custom layouts | Lowest immediate risk to Markdown and routes. Theme and template behavior remain outside TypeScript checks and the framework dependency remains. |
| Astro with TypeScript | Content collections and components could reduce custom code. Its dependencies are unavailable offline here. Template and URL compatibility would still require migration tests. |
| Deno, strict TypeScript and Pandoc | Selected. Built-in checks and tests, portable Markdown and ordinary typed templates produce static files for existing hosting. We own metadata validation, routing, escaping, accessibility and search quality. |
| Dynamic application | Server state offers little for public reading and retrieval. Runtime maintenance, attack surface and potential hosting costs increase. |

Target Deno 2.9.8 with TypeScript 6.0.3, Pandoc 3.14 and Python 3.15.2. Only Deno is needed for inventory. Verify pins before activating replacement CI. Avoid remote imports and package resolution. Restrict subprocess access to the renderer when introduced.

Keep canonical HTML readable without scripts. Compare deterministic lexical search with title and summary weighting against saved Fuse.js fields, query results and payload size. Measure build time and page performance before setting budgets. Test Pandoc heading IDs, punctuation, tables, code and images against legacy evidence and supply compatibility anchors where needed. Additional types should extend the validated union and reusable layouts.

No external references were verified offline. Dated official documentation and comparison research remain [sign-off gaps](../migration.md).
