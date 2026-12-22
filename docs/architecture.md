# Website architecture

[ADR 1](adr/0001-typed-static-website.md) selects a repository-owned static site. Deno and Pandoc are now the development path. Legacy Hugo files remain for [rollback](migration.md). Both deployment workflows remain frozen.

## Public build

1. `src/build.ts` loads validated Markdown records and calls `selectPublic` once with the build clock. Only selected articles, the Search page and approved assets enter generation. Unsupported public record types fail the build so new types require an explicit rendering decision.
2. `src/render/markdown.ts` adapts the exact legacy TDD image in memory and parses CommonMark with pipe tables and GitHub-style heading identifiers. It rejects raw nodes, checks parsed links and images, normalizes internal directory links and reserves heading level one for the article title. Pandoc writes HTML and plain search text from the same tree. Template values are escaped separately.
3. Home shows three recent articles. Writing lists all articles by publication time. Search retains a browsable list and progressively filters it with a case-insensitive substring match against title, summary and text. The ordered `/index.json` array retains `title`, `summary`, `content` and absolute `permalink`. Missing summaries use a plain text excerpt.
4. Generation produces a map of public files shared with loopback preview. Disk builds write a fresh `www/` and a sibling manifest containing article IDs, routes, titles and asset paths. Independent Python checks compare the tree and search records with the manifest, inspect semantic HTML, resolve local references and check SVG structure. The historical inventory reads tracked output separately. No saved HTML feeds the renderer.

## Migration inventory

`scripts/inventory.ts` reads the content, static and saved public trees and imports the frozen baseline and local registries. It uses the same `parseSource`, `routeFor` and `checkCollection` as generation. Legacy headers are limited to known sources. Version 1 JSON records derive their routes from type and slug independently of file location. Duplicate metadata keys, conflicting publication states, missing relationships and ID or route collisions fail before map replacement.

The [map](migration.md) includes private records and potential routes for all five types. It runs without a clock. Only the build applies time and asset eligibility. A route proposal provides no evidence of publication or rendering support.

## Remaining migration work

1. Compose Home from selected work, recent writing and experiments. Preserve Writing at `/posts/` with a date-sorted archive and curated paths. Connect Projects, Lab, About, Search, Topics and For Agents. Prefer explicit relationships, then shared topics with stable tie-breaking. Test keyboard navigation, contrast, responsive reading, headings and reduced motion against WCAG 2.2 AA.
2. Derive feeds, sitemap, structured data and public knowledge exports from the same selection. See [AI readiness](ai-readiness.md). Independently inspect generated pages and XML with Python, retaining link, fragment, image and SVG checks.
