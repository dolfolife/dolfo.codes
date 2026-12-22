# Content model v1

Keep each body in one Markdown file under `content/`. For the TypeScript
pipeline, put a JSON object between two lines containing three hyphens. This
synthetic draft shows all required article fields.

```markdown
---
{
  "version": 1,
  "type": "article",
  "id": "sample-note",
  "slug": "a-working-example",
  "author": "dolfo",
  "language": "en",
  "title": "A working example",
  "topics": ["quality"],
  "status": "draft",
  "visibility": "private",
  "markdownApproved": false,
}
---

Draft text.
```

[Types](../src/content/types.ts) and
[runtime checks](../src/content/validate.ts) define the contract. Unknown fields
fail. Use unique keys. Keep the ID unchanged through title, filename and slug
changes. IDs and slugs use lowercase ASCII letters and digits separated by
single hyphens. IDs and final routes are unique across the collection, including
drafts. Review route changes for redirects before merging.

| Type       | Path under https://dolfo.codes | Additional fields                                              |
| ---------- | ------------------------------ | -------------------------------------------------------------- |
| article    | /posts/{slug}/                 |                                                                |
| project    | /projects/{slug}/              | Required lifecycle, optional repository and documentation URLs |
| experiment | /lab/{slug}/                   | Optional limitations text                                      |
| playbook   | /lab/playbooks/{slug}/         |                                                                |
| page       | /{slug}/                       | Supporting pages may omit publication dates                    |

Project lifecycle values are `idea`, `exploring`, `prototype`, `active`,
`maintained` and `archived`. A public project may describe an archived codebase.
Editorial archive status withdraws the page itself.

## Attribution and links

- Author ID, display name and profiles come from
  [authors](../data/authors.json). Dolfo and the two profile URLs match the
  repository's Hugo profile and social links. No live verification was
  performed.
- Use [controlled topics](../data/topics.json) and optional free-form `tags`.
  Empty topics are allowed. Add a faithful `summary` when available.
- Use arrays of IDs for `related` and `projects`. The latter must reference
  projects. Self-links in these fields and duplicate list items fail.
- Use a two- or three-letter lowercase language code with optional uppercase
  region, such as `es` or `en-US`. A translation has its own ID and route. Set
  `translationOf` to the original ID of the same type. Each language can occur
  once per original. Translation chains fail.
- Use absolute HTTPS URLs without credentials for external `references`,
  repository and documentation. In Markdown use root-relative links for site
  paths. A trailing slash may be omitted. Fragment existence needs rendered-page
  checks.
- Optional `cover` requires `image` and `alt` and accepts `caption`. See
  [publishing](publishing.md) for asset review.

## Legacy transition

The [adapter](../src/content/metadata.ts) recognizes the eleven known post paths
and Search. Its explicit IDs and initial topic classifications are migration
decisions for review. Retain the IDs when moving to JSON. It handles only the
observed header syntax, maps descriptions to summaries, ignores the old Hello
World weight and keeps the original bodies. Dates and summaries stay absent when
unknown. Existing legacy articles default to published unless marked draft and
require a date to publish. The undated retrospective remains a private draft. No
legacy record grants Markdown redistribution.
