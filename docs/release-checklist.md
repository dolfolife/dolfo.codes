# Release evidence checklist

- [ ] Record the source revision, local changes, pinned tool versions and
      UTC clock. Run `deno task inventory:check` and `deno task validate`.
- [ ] Confirm both builds match the regenerated tree and each other.
      Retain the [fingerprint](engineering.md#reproducing-release-checks)
      and compare the payload report with the [budgets](design-system.md#static-payload-budgets).
- [ ] Review public files for private information, unpublished routes,
      executable changes and third-party material. Verify only
      `workchoir-origin` has a Markdown mirror. Inspect external links
      and labels against owner approvals. Monara's beta waitlist and AI
      Hub House's website do not establish page publication dates.
- [ ] Before any separately authorized release, confirm browser and
      accessibility evidence, external destinations, hosting headers,
      redirects, crawler policy and a tested rollback artifact. Only
      `www/` belongs in the serving root. Keep the manifest private.

Offline validation leaves deployment approval and external checks open.

## Journey gates

- [ ] Record the [AC1–AC10 evidence and gaps](journey-validation.md).
      Check owner approval of identity, copy, reuse, exact source revision,
      destinations and any interpretation before enabling claims.
- [ ] Verify the expected public A state or empty Writing fallback.
      Inspect both manifests, guide links, disclosure recovery, theme behavior
      and all budgets. Exclude fixture text, review roots and comparison B
      from every public path, search record, feed and catalog.
- [ ] Record study authorization and adoption separately. Require distinct
      decisions for AI/privacy, code acceptance, opening a PR and publishing.
      Preserve the deployment freeze until separately authorized.
