# Reviewing a publication

The local TypeScript build enforces publication and redistribution decisions.
Never commit secrets or confidential drafts to a shared repository.

1. Prepare a [versioned record](content-model.md) locally with draft status,
   private visibility and Markdown approval false. Check claims, project
   lifecycle, source rights, personal details, links and media with the owner.
   AI-assisted changes need the same review.
2. After human approval set status to `published`, visibility to `public` and
   supply `publishedAt` for dated material. Only set `markdownApproved` to true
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
All real mirrors remain pending separate owner approval in PR 7.

Pandoc reads eligible bodies from stdin using sandboxed CommonMark and emits
JSON for destination checks. Asset selection and rendering reject raw HTML,
including the former TDD image block. Use Markdown images with meaningful
alternative text and an approved asset path. The [TDD image edit](migration.md#reviewed-tdd-image-edit)
documents the review and preservation checks for that historical body.

For local review `selectDraft(entries, id)` returns one private draft in a
separate result without a public manifest. The loopback preview currently
serves the public build only.

## Offline evidence

Use preinstalled Deno 2.9.8 and Pandoc 3.14. The content task grants read access
to content, static files and fixtures and subprocess permission for Pandoc. Run
only with a trusted Pandoc binary on PATH.

```sh
deno task content:test
deno task inventory:check
deno task validate
```

The regression test uses 2026-12-22 at 00:00 UTC. It checks ten historical articles,
Search and twelve historical assets in identical order across reversed inputs. It also
checks exclusions using a synthetic private article. Review these baseline
counts when the corpus intentionally changes.
