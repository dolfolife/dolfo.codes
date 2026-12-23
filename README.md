# dolfo.codes

Dolfo’s personal website is generated offline from Markdown by strict TypeScript and Pandoc. The same sources drive reading pages, Projects, Lab, Search and the public knowledge catalogs. The historical Hugo configuration, pinned PaperMod revision and tracked `public/` snapshot remain available for rollback.

## Local development

Use preinstalled Deno 2.9.8 with TypeScript 6.0.3, Pandoc 3.14 and Python 3.15.2 on a POSIX system. No packages, theme checkout or credentials are required. Run from the repository root.

```sh
deno task validate
deno task build
deno task preview
```

Build prints a new directory under `.build/`. Open its `www/` tree for inspection. Keep the adjacent validation manifest private. Preview builds in memory and serves only public content at http://127.0.0.1:8000/. Restart after edits. Stop with Ctrl+C.

### Review one private draft

After creating the [sample draft](docs/content-model.md), run
`deno task preview:draft sample-note`. Open http://127.0.0.1:8001/ directly and
choose **View draft**. Substitute the stable ID for other drafts. This separate
in-memory server includes eligible public entries. Use a trusted machine,
never forward the port and stop with Ctrl+C. See the [review checklist](docs/publishing.md#local-draft-review).

## Validation

`sh scripts/validate-site.sh` is the same offline check as `deno task validate`. It verifies versions, formatting, lint, types, inventory and tests, then compares two fresh builds at a shared UTC instant and inspects HTML, links, fragments, search and assets. It retains both directories for local review. Pull request validation requires an enabled isolated runner with preinstalled tools. A skipped job provides no evidence. See the [engineering guide](docs/engineering.md) for permissions and CI prerequisites.

See [journey validation](docs/journey-validation.md) for the acceptance matrix and owner study gates. For a synthetic offline comparison, run `deno task journey:review 2026-12-23T00:00:00Z --fixture`. Keep both review trees private.

## Writing

Edit Markdown under `content/`. Follow the [content model](docs/content-model.md) and [publishing guide](docs/publishing.md). Keep drafts private and review public media separately. See the [architecture](docs/architecture.md) for current limits.

## Offline migration inventory

The [typed website migration](docs/architecture.md) starts with a release freeze and a repository inventory. From the repository root with preinstalled Deno 2.9.8 run

```sh
deno task inventory:check
deno task inventory
```

Keep the [historical baseline](docs/migration-baseline.json) unchanged. The inventory reads it alongside local registries and the content, static and public trees. Both inventory files contain private evidence and must stay outside the site.

The check runs strict type checking, lint and read-only tests including map freshness. The second command regenerates only [the migration map](docs/migration-map.json). Review the diff and repeat the check after regeneration. No theme, package installation or network access is needed for either task. See [migration evidence and rollback](docs/migration.md) and [editorial gaps](docs/content-gaps.md).

## Deployment

If Vercel still shows Hugo, see [Switch from Hugo on Vercel](docs/vercel.md#switch-from-hugo-on-vercel) for the dashboard settings and how to view the new site.

A [protected Vercel preview](docs/vercel.md#approve-a-preview) requires a manual dispatch with a reviewed candidate ID and archive digest, then separate environment approval. The [manual production workflow](docs/vercel.md#promote-or-restore) requires fresh owner approval, an explicit crawler decision and a verified recovery deployment. Host-side automation remains unverified. Each release needs separate owner approval. See [release and recovery](docs/migration.md#release-and-recovery).

## License

Content is © Rodolfo Sanchez. Code is available under the MIT license.

