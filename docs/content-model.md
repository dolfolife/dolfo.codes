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
  "markdownApproved": false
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
| project    | /projects/{slug}/              | Required lifecycle, optional repository, documentation and website URLs |
| experiment | /lab/{slug}/                   | Optional limitations text                                      |
| playbook   | /lab/playbooks/{slug}/         |                                                                |
| page       | /{slug}/                       | Supporting pages may omit publication dates                    |

Project lifecycle values are `idea`, `exploring`, `prototype`, `beta`, `active`,
`maintained`, `archived`, `early-pre-release`, `private-beta` and `in-development`.
The last three appear as “early pre-release”, “private beta” and “in development”.
A public project may describe an archived codebase.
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
  repository, documentation and website links. In Markdown use root-relative links for site
  paths. A trailing slash may be omitted. Fragment existence needs rendered-page
  checks.
- Optional `cover` requires `image` and `alt` and accepts `caption`. See
  [publishing](publishing.md) for asset review.

## Live sources and historical imports

The [collection loader](../src/content/collection.ts) requires versioned JSON
front matter for every Markdown source, including drafts and Search. The
[legacy adapter](../src/content/metadata.ts) remains available for inventory
comparisons. Renaming a file to a historical path cannot enable legacy authoring.

The migrated articles carry their own IDs and topics. Search is an undated
public page. Search and Hello World have no topical classification. The
retrospective remains an undated private draft with its original cover.
No migrated entry grants Markdown redistribution.

## Portfolio authoring

Use the draft example above with a unique ID and slug, change `type` to
`project` and add a verified `lifecycle`. Describe the problem, audience,
motivation, decisions and lessons in Markdown as evidence allows. Add
`repository`, `documentation` and `website` independently. Include contribution steps in
the body only when verified. Supply a project-specific publication date after
owner approval and use `updatedAt` only for substantial revisions.

On projects only, set `"websitePurpose": "waitlist"` alongside a verified
external HTTPS `website` to label the link “Join the waitlist”. This is the
only supported purpose. Omit it for “Website”, even for a beta project with
an ordinary homepage. Joining a waitlist does not imply immediate access.

When the verified description fits in a project’s `summary`, leave the Markdown
body blank. The renderer requires a nonempty summary in that case, shows it
once above the project status and uses it for search. It omits the prose
section and reading time. Articles and other substantive resources still
require a body.

For an `experiment`, separate hypothesis, setup, procedure and observations
in the body. Put a short caveat in `limitations` when useful. Choose
`playbook` for repeatable guidance with established scope and guardrails.
No custom template or hub entry is needed.

Set `projects` on an article or Lab entry to connect it to a project.
Both ends display the connection. The same applies to `related`. A public
reference to a private, future or expired destination fails validation.
Search is a utility page without topics or editorial relationships.
Other pages, including About, participate in search and topic listings.
Undated pages omit publication dates and sort last by stable ID.

## Rehearsing an edit

- For the example above, save `content/sample-note.md` and run
  `deno task preview:draft sample-note`. Check `/posts/a-working-example/`.
  Omit unknown dates. The draft is shown first for local review.
- For a project revision, edit the existing record in a private local working
  copy. Preserve the ID, slug and original publication date. Set the three
  private draft fields from the example. Review lifecycle evidence separately
  from the proposed wording and meaningful update date.
- For a Lab draft, give the example a fresh ID and slug, set `type` to
  `experiment` and record observed results separately from expectations.
  Verify the entry at `/lab/{slug}/` and the limitations on its detail page.

There is one source per ID. Changing a published record to draft removes it
from the local public selection. Incoming public links and relationships
must still resolve. If they would break, rehearse proposed text in a separate
private example with a distinct ID and slug and leave the published record
intact. Apply approved revisions to the original and discard the example
before sharing. See [local review](publishing.md#local-draft-review).

## Public evidence v0.2.0

`data/evidence.json` is a separate editorial registry. The empty state has a
null profile and approval reference and empty article and source arrays.
Keep it empty until the [field review](content-gaps.md#approach-first-evidence-review)
is complete. The typed records live in `src/content/types.ts`. Synthetic
examples in `tests/evidence_test.ts` exercise the accepted JSON shapes.

- Use one content `revision` across profile, articles, sources and claims.
  Keep IDs stable across edits and unique across those records. Claim IDs
  double as visible fragment targets. Use lowercase letters, digits and
  single hyphens between segments.
- Record the owner's approval reference in `approvalRef`. Match the profile
  ID to `data/authors.json`. Include approved display name, role, nullable
  bio and review date, and cite the homepage snapshot in `evidenceIds`.
  Include every source of an approach claim there too. An empty
  `approachClaims` list withholds unsupported positioning.
- Give each source a title, exact URL, observation date, support scope
  and verification level. Use the existing calendar date or offset timestamp
  format. Review must cover the observation. Homepage snapshots use null
  `entryId` and `fingerprint`. Index snapshots cover one article summary
  each at `https://dolfo.codes/posts/`. Original sources match the public
  entry's canonical and title exactly. Use `evidenceFingerprint(entry, false)`
  for an index and `evidenceFingerprint(entry, true)` for an original.
  Recheck changed material before renewing the fingerprint and revision.
- Join by article ID and primary `sourceId`. The resolver takes title, author,
  publication and modification dates, topics and summary from the selected
  entry. Missing modification dates stay null. Observation dates never fill
  source dates. Related evidence IDs must identify other checked originals.

| Article verification | Primary source | Resolved use |
| --- | --- | --- |
| `index-only` | Index, `snapshot-only` | Title and bounded summary with index citation. Canonical stays null. |
| `unavailable` | Original, `unavailable` | Retain the source record for provenance. Summary and actionable canonical stay null. Recover through Writing. |
| `article-verified` | Original, `article-text-checked` | Exact canonical and summary. Permit claims with matching support. |

Use null for an unknown situation, decision, benefit or cost and an empty
list for missing alternatives. Each present claim has `verified-from-source`
status, text up to 500 characters, attribution as `author-assertion` or
`editorial-interpretation`, and one or more checked original source IDs.
Article claims must cite their primary original. Use a Pandoc heading
fragment including `#` or a short plain-text excerpt (up to 240 characters,
whitespace collapsed) matching every cited original. The outcome carries
`unknown` with a null claim until established. Use `not-reported` with a
null claim only after reading the original. A `reported` outcome requires
a supported claim. Source correspondence alone cannot prove a result.
