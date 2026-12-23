# Website architecture

[ADR 1](adr/0001-typed-static-website.md) selects a repository-owned static site. Deno and Pandoc build it. Releases go through the [manual Vercel workflows](vercel.md) with owner approval.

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

### Search measurements

`deno task search:measure` compares this ranking with a plain text match over
the same records. On 2026-12-23, Deno 2.9.8 on aarch64-apple-darwin built 10
records. The index is 111,102 bytes, against 67,790 without the word lists.
Times are median microseconds per query over nine batches of 500, after 100
warmups. They leave out loading, excerpts and drawing the page.

| Query | Plain match µs | Ranked µs | Results | First result |
| --- | ---: | ---: | ---: | --- |
| leadership | 46.82 | 279.57 | 5 | Team Modes |
| TDD | 60.91 | 285.21 | 2 | Test-Driven Development |
| Docker | 53.66 | 281.98 | 2 | Docker Sandboxes |
| WorkChoir | 59.87 | 280.81 | 2 | Why I built WorkChoir |
| Monara, AI Hub House | 47.22, 55.20 | 280.24, 850.20 | 0 | None, both are private drafts |

Ranking puts the TDD and Docker articles first, where the plain match lists
another article. This small sample gives no estimate of speed on a phone.

## Migration inventory

`scripts/inventory.ts` reads the content and static trees and imports the frozen baseline and local registries. It uses the same `parseSource`, `routeFor` and `checkCollection` as generation. Legacy headers are limited to known sources. Version 1 JSON records derive their routes from type and slug independently of file location. Duplicate metadata keys, conflicting publication states, missing relationships and ID or route collisions fail before map replacement.

The [map](migration.md) includes private records and potential routes for all five types. It runs without a clock. Only the build applies time and asset eligibility. A route proposal provides no evidence of publication or rendering support.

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
