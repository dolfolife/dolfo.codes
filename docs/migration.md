# Migration baseline and release freeze

Source revision `7d7759fb89bc4a87cd479ab89969e27c8478e47f` pins PaperMod at `3bb0ca281fd17eff8e3489011a444f326d7c4c72`. The [earlier audit](../homelab-drafts/new-me-audit.md) records ten rendered posts with Hugo Extended 0.147.9. PR validation still downloads that version. The removed deployment steps used 0.101.0, below the recorded theme minimum of 0.146.0.

## Reading the [generated map](migration-map.json)

Run the [offline commands](../README.md#offline-migration-inventory) on a clean source tree. The map contains internal draft evidence and must stay outside public artifacts.

| Evidence | Finding |
| --- | --- |
| sources | 11 articles and one search layout. Ten dated non-drafts are candidates only. The retrospective has no date and is marked draft despite the brief describing it as public. |
| saved | 34 tracked files with eight article pages. WorkChoir and Docker Sandboxes are missing from both saved pages and sitemap. Canonicals use localhost and robots disallows all crawling. |
| assets | 19 files. The prior audit observed Hugo copying all seven SVG and Mermaid files under year-building-ai despite draft exclusion. Quarantine that entire directory. |
| routes | 60 unique paths including inferred and excluded entries. Snapshot presence and sitemap membership are independent. Compare 82 saved heading IDs within their pages. Fragments for missing articles remain unknown. |

Paths are relative to the configured origin `https://dolfo.codes`. A saved index.html maps to its directory. Each row gives the old path, proposed destination and decision.

- **preserve** keeps the path, subject to eligibility and asset review. Includes the root, posts, search, tags, categories, their existing feeds, JSON search, sitemap, robots and 404. Preserve the robots endpoint pending a policy decision.
- **alias** keeps the observed page-one behavior. Saved HTML refreshes from `/posts/page/1/` to `/posts/`. HTTP behavior is unknown. Use single-hop permanent redirects for confirmed URL changes and test for loops.
- **verify-taxonomy** projects six tag slugs and corresponding feeds from dated source tags. Verify spellings, case, pagination and additional terms externally.
- **review** leaves the four fingerprinted theme bundles unresolved. Check inbound dependencies before retiring them.
- **exclude-draft** withholds the article and associated files. A null destination never authorizes deletion.

## Evidence required before sign-off

Obtain an authorized dated crawl with statuses, redirect chains, canonical URLs, dates, metadata, anchors, links, media, taxonomies, search, feeds, sitemap and robots. Reconcile differences against the map. Capture mobile and desktop screenshots, keyboard and accessibility results and performance baselines with device and network conditions. Compare relevant engineering portfolios, project docs and knowledge gardens. Record dated official sources on framework maintenance, rendering, search, accessibility, SEO, hosting and discovery formats in the ADR. All remain unavailable offline. No live parity is established.

## Release and recovery

Both manual workflows intentionally fail on dispatch without checkout, credentials or release actions. Independently verify Vercel Git integration and other host triggers before relying on the freeze. Keep the domain and provider unchanged.

Before cutover, retain a verified known-good deployment or immutable artifact externally and record its ID and restoration test. None is verified here. Require separate owner approvals for preview and production of the reviewed public artifact. Check redirects, content types, cache headers, critical paths and draft exclusions in preview and again after release.

If checks regress, halt promotion or restore the verified prior deployment under authorization and repeat those checks. For source recovery use the recorded content, configuration and theme pin with the historical validator. Keep the freeze in place and avoid restoring old push workflows. The localhost snapshot is unsuitable for rollback.
