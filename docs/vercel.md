# Publishing to dolfo.codes

Merging a pull request into `main` publishes the site. The owner decided this on
2026-12-23, so approving a merge also approves publishing it.

## What happens after a merge

The [Publish site](../.github/workflows/publish-site.yaml) workflow has two jobs.

1. **candidate** builds the site twice in an offline container, runs every check
   and saves the package. It has no credentials.
2. **publish** runs [`scripts/publish.ts`](../scripts/publish.ts) on that package:
   - It stops if a newer merge exists, because that one will be published.
   - It compares every page, file, redirect and header with the live site. If only
     the revision differs, as after an edit to the docs, it publishes nothing.
   - It uploads the package to Vercel without assigning the domain and runs the
     hosting checks there.
   - It switches dolfo.codes to the new version and runs the same checks again.
   - If the live checks keep failing for about a minute, it switches back to the
     previous version and the run fails.

`https://dolfo.codes/revision.json` shows the last commit that was published. It
stays behind `main` after merges that didn't change the site.

A failed run shows a red mark on the commit. To try again, select **Re-run failed
jobs** on the run, or **Run workflow** on `main`.

The checks can't judge how a page looks or reads. Look at a visual change in a
[local preview](publishing.md) before merging it.

## Go back to the previous version

1. In Vercel, open the dolfo-codes project and use **Instant Rollback** on the
   production deployment. The current plan only goes back one version.
2. Revert the change on `main`. Until then, the next merge publishes it again.

## Settings this depends on

| Where | Setting | Value |
| --- | --- | --- |
| GitHub variable | `PRODUCTION_BRANCH` | `main` |
| GitHub variable | `OFFLINE_SITE_RUNNER_READY` | `true` |
| GitHub environment `production` | Branches | `main` only, no required reviewer |
| GitHub environment `production` | Secrets | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` |
| Vercel project | Framework preset | Other |
| Vercel project | Build, install, development and output settings | No override |
| Vercel project | Root directory | `./` |

`VERCEL_TOKEN` should reach the dolfo-codes project only. When it expires, the
publish job fails with "Vercel answered 403" or "Vercel refused the upload".
Create a new one in Vercel under **Account Settings → Tokens** and replace the
secret.

`vercel.json` turns off Vercel's own Git deployments. Keep it: the repository has
no built site for Vercel to serve. GitHub Pages is off too.

## Crawlers

The site has no `robots.txt`, so it is open to search engines and AI crawlers. The
owner decided this on 2026-12-23. The checks fail if one appears.

## What browsers keep

The packaged release and the local preview share these rules, set in
`src/content/routes.ts`.

| Files | `Cache-Control` | What it means |
| --- | --- | --- |
| Stylesheet and scripts | `public, max-age=31536000, immutable` | Kept for a year |
| Fonts and images | `public, max-age=86400` | Kept for a day, then checked |
| Pages, feeds, catalogs, search index, redirects and missing files | `no-cache` | Checked on every visit |

The stylesheet and scripts are named after their contents, such as
`/assets/site.0123456789abcdef.css`. Any change gives the file a new name, and
pages always ask for the current one. A new page can't load an old stylesheet
or script, including after a rollback. The old names return 404.

Fonts and images keep their names. After replacing one, some visitors see the
old version for up to a day. Give the new file a new name if that matters.

Packaging stops if a stylesheet or script doesn't match its name. Private
draft previews use `no-store`, so browsers keep nothing from them.

The hosting checks compare these headers exactly.

## Security headers

Every response carries the headers set by `responseHeaders` in
`src/content/routes.ts`. The content policy lets pages load only the site's own
scripts, styles, fonts and images, and stops other sites from framing them.
Inline scripts and `style` attributes are blocked. Vercel adds
`Strict-Transport-Security` itself.

## Check a deployment by hand

Download the `site-<sha>-<run>-<attempt>` artifact of a Publish site run and
extract it into `.build/candidate/`, including hidden files. Then compare the live
site with it:

```sh
deno task deployment:verify https://dolfo.codes <full-sha>
```

The command only reads. It checks the package's fingerprints, the revision, exact
bytes, content types, headers, redirects and that private paths return 404. It
also accepts a deployment's own `https://<name>.vercel.app` address.
