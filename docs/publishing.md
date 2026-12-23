# Reviewing a publication

The local TypeScript build enforces publication and redistribution decisions.
Never commit secrets or confidential drafts to a shared repository.

1. Prepare a [versioned record](content-model.md) locally with draft status,
   private visibility and Markdown approval false. Check claims, project
   lifecycle, source rights, personal details, links and media with the owner.
   AI-assisted changes need the same review. For an article, choose its
   [group](content-model.md#groups-and-featured-articles) with the owner.
2. After human approval set status to `published`, visibility to `public` and
   supply `publishedAt` for dated material. An article also needs `group`, or
   the build fails. It is featured only if the owner adds its ID to
   [the featured list](../data/featured.json). Only set `markdownApproved` to true
   with separate owner approval and redistribution rights. For withdrawal set
   status to `archived`, visibility to `private` and Markdown approval to false.
   Remove incoming public relationships and links before withdrawal.
3. Preserve dates as YYYY-MM-DD or timestamps such as
   `2024-02-17T12:21:54-06:00` with seconds, optional milliseconds and a Z or
   numeric offset. Date-only comparisons use midnight UTC. Set `updatedAt` only
   for substantive edits on or after publication. Optional `expiresAt` must
   follow publication and any update. Publication and updates are inclusive,
   expiry exclusive. A future update withholds the whole record because only one
   body exists.
4. Review [the manifest](../data/assets.json). Site files are always selected.
   Content files must also be referenced by an eligible body or cover. Use exact
   root-relative paths under `static/`. Review provenance and file contents
   before adding paths. Symlinks and missing selected files fail. Keep the
   retrospective directory quarantined. No directory copy is authorized.
5. Run the offline checks below from the repository root. Review the diff and
   selection before any release decision.

## Consumer contract

Call `await selectPublic(loadCollection(), clock)` with one explicit valid Date.
Consume only its records and assets for public outputs. Records sort newest
publication first, undated last, then by ID. Relationships must resolve both in
the source collection and in the selected subset.

Only selected articles, projects, experiments and playbooks with explicit
`markdownApproved: true` receive a [Markdown mirror](knowledge-interface.md#optional-markdown).
Pages and Search are excluded. Review text, code, references and asset rights
before approval. The mirror links to existing public images. To withdraw only
the mirror, clear approval and verify the next clean build removes its file,
catalog row and HTML link. Review host removal separately before release.
The owner approved only `content/posts/introducing-workchoir.md`. Keep
`markdownApproved` false on the WorkChoir project and every other record.
Any change to this permission requires updating the expected mirror set in
the discovery smoke test and the eligibility and migration tests.

The article’s `projects` array points to `workchoir`. The project page derives
the return link automatically. The Docker Sandboxes article links
to the project the same way. Keep the project description, lifecycle and
public links in `content/projects/workchoir.md`. Both records use 2026-12-19
as their publication date and omit `updatedAt`.

Pandoc reads eligible bodies from stdin using sandboxed CommonMark and emits
JSON for destination checks. Asset selection and rendering reject raw HTML,
including HTML image blocks. Use Markdown images with meaningful
alternative text and an approved asset path. The [article edits](migration.md#reviewed-article-edits)
documents the review and preservation checks for that historical body.

## Product review

Use the [local review procedure](#local-draft-review) with one command at a time.
Stop the first preview before starting the second.

| Command | Preview path | Product status | External project links |
| --- | --- | --- | --- |
| `deno task preview:draft monara` | `/projects/monara/` | Private beta | [Join the waitlist](https://dev.monara.live/) |
| `deno task preview:draft ai-hub-house` | `/projects/ai-hub-house/` | In development | Website at https://www.aihub.house/ |

Monara’s waitlist is open. Joining it does not guarantee immediate access.
Keep commercial plans, implementation details and other unapproved claims
out of the preview. The beta does not establish a page publication date.

The approved copy comes from the
[redesign spec](https://github.com/dolfolife/dolfo.codes/issues/66). Omit
update dates and Markdown mirrors. If the AI Hub House website does not work on
launch day, remove its `website` field and the page shows no link. Both public paths must return 404 while
the records remain private drafts. Review each separately on Home, About,
Projects, Search and in the local catalogs.

For each activation, obtain that page’s confirmed go-live date from the owner.
Set only that record to published and public with the confirmed calendar date
as `publishedAt`. Never derive it from a build or merge. Regenerate the
inventory and rerun validation. If the schedule moves, correct the source date
and rebuild before promotion. Deployment requires separate authorization.

## Local draft review

1. Start with the [article example or portfolio fields](content-model.md).
   Save the file locally under `content/`. Keep unapproved material out of
   shared branches, generated inventories, screenshots and review logs.
2. Run `deno task preview:draft sample-note` with the exact ID. Open
   http://127.0.0.1:8001/ directly. Every page includes **View draft**.
   The server accepts one private draft. Public, archived and unknown IDs
   fail. Only eligible public targets can satisfy its editorial relationships.
3. Review the page, image descriptions, code, sources, dates and related
   links. Check Dolfo Writes, Dolfo Codes or Lab as appropriate. Search for
   a distinctive phrase at `/search/` and inspect `/index.json`. Follow
   `/agents/` to the local resource, topic and project catalogs. Verify the
   ID and connected records. Use the draft's `previewPath` on this server.
   Canonical URLs represent proposed destinations and provide no evidence
   of publication. No draft Markdown mirror, RSS item or sitemap entry is made.
4. Restart after edits. Stop with Ctrl+C. Run `deno task preview` on
   port 8000 and confirm the draft route and media are absent and search
   and catalogs contain only eligible records. Loopback has no user
   authentication. Use a trusted machine without port sharing or tunneling.
5. Review the diff with the owner before changing publication fields.
   After approved changes to source inventory, run `deno task inventory`
   locally, inspect the private map for sensitive observations and run the
   checks below. Keep frozen migration evidence unchanged. Release needs
   a separate decision even when all checks pass.

For private illustrations use `static/drafts/<id>/figure.svg` and reference
`/drafts/<id>/figure.svg`. Use lowercase letters, digits and hyphens in the
filename with a single extension of svg, png or jpg. Only referenced files
for that ID are included. The retrospective has a separate fixed list of
historical diagrams and plain-text sources. Never add private paths to
the public asset registry. For publication, review rights and contents,
choose an approved public path, register it and update references.

## Offline evidence

Use the [pinned tools](../README.md#local-development). The content tests run
trusted Pandoc and Python binaries and exercise HTTP handlers in memory.

```sh
deno task content:test
deno task inventory:check
deno task validate
```

The regression test uses 2026-12-22 at 00:00 UTC. It checks ten historical articles,
Search and twelve historical assets in identical order across reversed inputs. It also
checks exclusions using a synthetic private article. Review these baseline
counts when the corpus intentionally changes.
