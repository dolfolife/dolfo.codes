# Reviewing a publication

The local TypeScript build enforces publication and redistribution decisions.

**This repository is public.** Anyone can read everything in it, including drafts,
their images, these notes and all past versions. `draft` and `private` only keep
an entry off the website. Deleting a file later doesn't remove it from the
history or from copies. Never commit secrets, confidential drafts or other
people's personal details here.

The owner decided on 2026-12-25 to leave the retrospective draft in place and
treat it as public.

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
   selection before merging, because merging [publishes the site](vercel.md).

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

## Project pages

Monara and AI Hub House share the publication date 2026-12-23. Before that
date in UTC, builds leave both out and packaging stops, so the release can't
be made early by mistake. If the launch moves, change `publishedAt` in both
files, run `deno task inventory` and build again.

| Project | Status | Link |
| --- | --- | --- |
| WorkChoir | Early pre-release | [GitHub repository](https://github.com/WorkChoir/workchoir) |
| Monara | Private beta | [Join the waitlist](https://dev.monara.live/) |
| AI Hub House | In development | [Website](https://dev.aihub.house/) |

If the AI Hub House website goes down, remove `website` from its file and the
link disappears. No other link is approved. The approved copy comes from the
[redesign spec](https://github.com/dolfolife/dolfo.codes/issues/66). Keep
commercial plans and implementation details out of it. Joining Monara's
waitlist does not guarantee access.

## Privacy page

`content/privacy.md` tells visitors what happens to their data. Update it, and
its "Last changed" date, in the same change as anything that affects it: a new
host, mailbox, form, embed, analytics or stored item. The security policy in
`src/content/routes.ts` blocks files from other sites, so adding one needs a
change there too. The full name appears only on Dolfo About and Privacy, and
the checks enforce this.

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

The regression test uses 2026-12-22 at 00:00 UTC. It checks the nine original
articles, Search and eleven original files in the same order across reversed inputs. It also
checks exclusions using a synthetic private article. Review these baseline
counts when the corpus intentionally changes.
