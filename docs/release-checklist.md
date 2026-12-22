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
