# Website architecture

[ADR 1](adr/0001-typed-static-website.md) selects a repository-owned static site. Deno and Pandoc are now the development path. Both deployment workflows remain frozen.

## Public build

1. `src/build.ts` loads validated Markdown records and calls `selectPublic` once with the build clock. Selected articles, projects, experiments, playbooks and pages form the editorial collection. Search is a separate utility page. Only approved assets enter generation.
2. `src/render/markdown.ts` parses CommonMark with pipe tables and GitHub-style heading identifiers. It rejects raw nodes, checks parsed links and images, normalizes internal directory links and reserves heading level one for the article title. Pandoc writes HTML and plain search text from the same tree. Template values are escaped separately.
3. Search lists articles in publication order, then projects in the owner's order, then Lab entries. A checked browser module progressively enhances the list using the build-generated [lexical index](#search-index).
4. Generation produces a map of public files shared with loopback preview. Disk builds write a fresh `www/` and a sibling manifest containing resource IDs, types, languages, topics, routes, titles and asset paths. Independent Python checks compare the tree and search records with the manifest, inspect semantic HTML, resolve local references and check SVG structure. No saved HTML feeds the renderer.

## Knowledge generation

The [v1 interface](knowledge-interface.md) shares the editorial collection and populated topic groups with HTML. Catalogs explicitly select fields to prevent new internal metadata from becoming public automatically. The smaller project and topic catalogs refer to content IDs so readers can resolve details from one record. The curated discovery list omits unavailable sections. The generator reserves `/agents/` and `/knowledge/` and rejects duplicate output paths in memory.

Each editorial page includes a Schema.org graph with a Person byline and BreadcrumbList. Articles use Article. Other resources use WebPage, with Project as the main entity for project pages. This avoids inferring software releases or external identities. JSON serialization escapes angle brackets and ampersands before embedding in HTML. Executable modules retain their separate allowlist.

`deno task validate` compares two builds at one clock. The offline TypeScript checker evaluates the subset of JSON Schema used by the three catalogs and validates calendar dates and ID uniqueness. Python independently reconstructs catalog membership and metadata from the private manifest and registries, then checks rendered facts, links and scripts. Schema changes must keep both checks and their negative fixtures in sync.

### WorkChoir discovery

The origin article declares the project ID once. The project page and catalog
derive the reverse link from selected records. This keeps both directions in
sync and preserves the original article body and Docker relationship.
Markdown approval belongs to the article alone. The real discovery check
requires exactly its catalog row and file, while synthetic collections can
still exercise other approval combinations.

## Search index

The ordered `/index.json` array retains `title`, `summary`, plain `content` and absolute `permalink`. A missing summary uses the first 180 text units. Each row also carries `type`, `topics` (controlled IDs), `language` and a `terms` dictionary. Only articles, projects and Lab entries from `selectPublic` enter the array, in the order Search lists them. Pages have no rows. `type`, `topics` and `language` are labels for other readers. The search box does not use them. Python checks the full ordered route list, metadata and independently reconstructed term weights.

The generator and browser share a tokenizer in `assets/search.js`. It lowercases and extracts runs of Unicode letters and numbers. Every distinct query word must match a word or the beginning of one, so results appear while someone is still typing. Each contributes its strongest field weight once (title 8, summary 4, body 1), doubled for a whole word. This prevents repetition in long articles from outweighing a title match. Equal totals keep the list's order. This approach adds download bytes in exchange for predictable ranking without another service.

### Offline comparison on 2026-12-22

These timings predate matching word beginnings, which took 0.28 to 0.85 ms per query on 2026-12-23. The following baseline predates the WorkChoir project page. Deno 2.9.8 on aarch64-apple-darwin generated 11 records at `2026-12-22T00:00:00Z`. The uncompressed UTF-8 array grew from 71,506 bytes for the four legacy fields to 116,960 bytes. The baseline lowercases and scans joined fields in collection order. Both runs use the same in-memory records. Times are median microseconds per query over nine batches of 500 after 100 warmups. They exclude loading, parsing, excerpt generation and browser rendering.

| Query | Substring µs | Weighted µs | Hits in both | First result, baseline → weighted |
| --- | ---: | ---: | ---: | --- |
| leadership | 49.65 | 0.53 | 5 | delivery-modes → delivery-modes |
| TDD | 60.69 | 0.35 | 2 | delivery-modes → tdd |
| Docker | 52.00 | 0.39 | 2 | workchoir-origin → docker-sandboxes |
| WorkChoir | 55.51 | 0.33 | 1 | workchoir-origin → workchoir-origin |

The dedicated TDD and Docker articles moved to first place. Leadership retained all five hits in the same order. WorkChoir returned its origin article. This small sample gives no estimate of broader relevance or device latency.

### Search measurements by publication date

The benchmark generates the public index at the requested instant and uses
the matching manifest to identify results. The legacy payload is a projection
of those same rows. A later clock can include newly eligible resources while
private drafts stay excluded.

With WorkChoir published and both other products undated, Deno 2.9.8 on
aarch64-apple-darwin produced the following results. Each timing is the
median weighted query time in microseconds using the method above.

| UTC clock | Records | Legacy bytes | Index bytes | WorkChoir | Monara | AI Hub House |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-12-22T00:00:00Z | 12 | 72,129 | 118,281 | 0.39 | 0.29 | 0.37 |
| 2027-01-01T00:00:00Z | 12 | 72,129 | 118,281 | 0.39 | 0.28 | 0.38 |

At both clocks, both methods returned `workchoir` followed by
`workchoir-origin` for WorkChoir. Monara and AI Hub House had zero hits.
The later clock is a test input only.

## Migration inventory

`scripts/inventory.ts` reads the content and static trees and imports the frozen baseline and local registries. It uses the same `parseSource`, `routeFor` and `checkCollection` as generation. Legacy headers are limited to known sources. Version 1 JSON records derive their routes from type and slug independently of file location. Duplicate metadata keys, conflicting publication states, missing relationships and ID or route collisions fail before map replacement.

The [map](migration.md) includes private records and potential routes for all five types. It runs without a clock. Only the build applies time and asset eligibility. A route proposal provides no evidence of publication or rendering support.

## Remaining migration work

1. Test keyboard navigation, contrast, responsive reading, headings and reduced motion against WCAG 2.2 AA.
2. Derive feeds and sitemap from the public selection and validate XML. Keep Markdown redistribution and crawler policy gated on approval. See [AI readiness](ai-readiness.md).

## Offline release integrity

The release checker regenerates the expected file map in memory at the
same clock. This costs one extra render and catches changes shared by
both disk copies. It checks every regular file including the private
manifest, rejects symlinks inside the tree and compares exact bytes.
The fingerprint is SHA-256 of compact UTF-8 JSON rows sorted by path.
Each row holds the build-relative path starting with a slash, byte count
and lowercase hexadecimal SHA-256 of its contents. Directory names above
the build, file times and permissions do not affect the result.

Regeneration shares the generator's assumptions. Python separately
checks rendered project link destinations and labels against reviewed
values, restricts Markdown to the WorkChoir origin article and scans
public paths and bytes for known private markers. Product markers apply
while their respective project routes are absent. Review these rules and
fixtures with any new approval. A digest establishes byte identity only.
It cannot authenticate the source or detect all sensitive information.
