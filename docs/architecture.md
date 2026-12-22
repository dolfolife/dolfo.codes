# Website architecture

[ADR 1](adr/0001-typed-static-website.md) selects a repository-owned static site. Deno and Pandoc are now the development path. Legacy Hugo files remain for [rollback](migration.md). Both deployment workflows remain frozen.

## Public build

1. `src/build.ts` loads validated Markdown records and calls `selectPublic` once with the build clock. Only selected articles, the Search page and approved assets enter generation. Unsupported public record types fail the build so new types require an explicit rendering decision.
2. `src/render/markdown.ts` adapts the exact legacy TDD image in memory and parses CommonMark with pipe tables and GitHub-style heading identifiers. It rejects raw nodes, checks parsed links and images, normalizes internal directory links and reserves heading level one for the article title. Pandoc writes HTML and plain search text from the same tree. Template values are escaped separately.
3. Search lists every selected editorial resource in publication order. A checked browser module progressively enhances the list using the build-generated [lexical index](#search-index).
4. Generation produces a map of public files shared with loopback preview. Disk builds write a fresh `www/` and a sibling manifest containing resource IDs, types, languages, topics, routes, titles and asset paths. Independent Python checks compare the tree and search records with the manifest, inspect semantic HTML, resolve local references and check SVG structure. The historical inventory reads tracked output separately. No saved HTML feeds the renderer.

## Search index

The ordered `/index.json` array retains `title`, `summary`, plain `content` and absolute `permalink`. A missing summary uses the first 180 text units. Each row also carries `type`, `topics` (controlled IDs), `language` and a `terms` dictionary. Only editorial resources from `selectPublic` enter the array, including undated pages. Search itself and generated navigation have no rows. Python checks the full ordered route list, metadata and independently reconstructed term weights.

The generator and browser share a tokenizer in `assets/search.js`. It lowercases and extracts runs of Unicode letters and numbers. Every distinct query word must match exactly. Each contributes its strongest field weight once (title 8, summary 4, body 1). This prevents repetition in long articles from outweighing a title match. Equal totals retain collection order. Filters intersect and work without a query. This approach gives up partial-word matches and adds download bytes in exchange for predictable ranking and simple lookups without another service.

### Offline comparison on 2026-12-22

Run `deno task search:measure`. Deno 2.9.8 on aarch64-apple-darwin generated 11 records at `2026-12-22T00:00:00Z`. The uncompressed UTF-8 array grew from 71,506 bytes for the four legacy fields to 116,960 bytes. The baseline lowercases and scans joined fields in collection order. Both runs use the same in-memory records. Times are median microseconds per query over nine batches of 500 after 100 warmups. They exclude loading, parsing, excerpt generation and browser rendering.

| Query | Substring µs | Weighted µs | Hits in both | First result, baseline → weighted |
| --- | ---: | ---: | ---: | --- |
| leadership | 49.65 | 0.53 | 5 | delivery-modes → delivery-modes |
| TDD | 60.69 | 0.35 | 2 | delivery-modes → tdd |
| Docker | 52.00 | 0.39 | 2 | workchoir-origin → docker-sandboxes |
| WorkChoir | 55.51 | 0.33 | 1 | workchoir-origin → workchoir-origin |

The dedicated TDD and Docker articles moved to first place. Leadership retained all five hits in the same order. WorkChoir returned its origin article. This small sample gives no estimate of broader relevance or device latency.

## Migration inventory

`scripts/inventory.ts` reads the content, static and saved public trees and imports the frozen baseline and local registries. It uses the same `parseSource`, `routeFor` and `checkCollection` as generation. Legacy headers are limited to known sources. Version 1 JSON records derive their routes from type and slug independently of file location. Duplicate metadata keys, conflicting publication states, missing relationships and ID or route collisions fail before map replacement.

The [map](migration.md) includes private records and potential routes for all five types. It runs without a clock. Only the build applies time and asset eligibility. A route proposal provides no evidence of publication or rendering support.

## Remaining migration work

1. Compose Home from selected work, recent writing and experiments. Preserve Writing at `/posts/` with a date-sorted archive and curated paths. Connect Projects, Lab, About, Search, Topics and For Agents. Prefer explicit relationships, then shared topics with stable tie-breaking. Test keyboard navigation, contrast, responsive reading, headings and reduced motion against WCAG 2.2 AA.
2. Derive feeds, sitemap, structured data and public knowledge exports from the same selection. See [AI readiness](ai-readiness.md). Independently inspect generated pages and XML with Python, retaining link, fragment, image and SVG checks.
