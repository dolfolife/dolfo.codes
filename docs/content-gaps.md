# Editorial review during migration

Keep these questions outside public output. The [frozen inventory](migration-baseline.json) records local evidence only.

- [ ] Obtain live URLs, dates and heading fragments for the WorkChoir and Docker Sandboxes articles. Both sources exist locally and both are absent from the saved pages and sitemap.

- [ ] Reconcile the retrospective with live evidence and obtain owner confirmation of publication intent, date and media rights. Withhold the draft and its seven associated files.
- [x] The owner approved the About name, role, profiles and email. Omit employer details and retain the Dolfo byline.
- [x] Added the approved WorkChoir project dated 2026-12-19. Only its origin article has Markdown approval. The project has no update date or tagged release.
- [x] Staged both approved product descriptions as undated private drafts for [individual preview](publishing.md#product-review).
- [x] The owner confirmed Monara is in beta and approved [Join the waitlist](https://dev.monara.live/) as its only external project link.
- [ ] Confirm the Monara page go-live date before publication on dolfo.codes.
- [ ] Confirm the AI Hub House page go-live date independently. Keep only the approved website link.
- [ ] Review the nine new summaries, including Search. Confirm substantive update dates, translation links and redistribution rights individually.
- [x] Converted the TDD image to Markdown with owner-approved reuse and alternative text. The [edit record](migration-edits.json) and migration tests preserve both fingerprints.
- [ ] Review asset licenses and SVG safety across the collection. Automated SVG inspection alone cannot establish usage rights.
- [ ] Review the Teamwork series links among cohesion, mentoring and delegation. Each article names the other two. WorkChoir links back to the Docker Sandboxes handoff, so the pair now carries reciprocal links and shares the orchestration topic. Lab links directly to the Docker article under From Writing.
- [ ] Obtain the dated crawl, mobile and desktop baselines, comparison research and current official references listed in the [external audit checklist](migration.md). The saved localhost pages cannot establish live parity.
- [ ] Confirm public crawler policy and reconcile missing routes and fragments using the [migration checklist](migration.md).

## Approach first evidence review

**AC1 remains open.** No approval reference for this copy or live revision
check was supplied. The direction decision in
`design-13f63ee1e3cb/decision.json` covers the hierarchy and header theme
requirement. Existing About approval applies to that page. Keep
`data/evidence.json` empty pending the following field review.

| Fields | Local source and locator | Owner review needed |
| --- | --- | --- |
| Profile ID, display name, role, bio | `data/authors.json` key `dolfo` and `content/about.md` summary. The E1 homepage snapshot in `design-13f63ee1e3cb/step-3/design-brief.md` supports the role label. | Confirm display identity, engineering-leader positioning and bio for this use. |
| Approach claims | `content/posts/building-my-personal-agentic-platform-with-docker-sandboxes.md` under “What did I just approve?” discusses permissions, traceability and handoff. | Approve a bounded interpretation and first-person wording. One case cannot establish a general philosophy. |
| Article ID, title, author, dates, topics, summary | Same Docker article front matter, `docker-sandboxes`, published 2026-12-18. E2 in the final brief supports the title and index summary. | Check the live revision and permission for reuse. Leave modification date null. Docker Markdown redistribution remains unapproved. |
| Situation and diagram | Docker article under “Three attempts for one editorial decision” and “What did I just approve?” | Confirm the labels for separate isolated attempts and the unassigned article. |
| Decision | Docker article under “The handoff I'm designing” | Keep topic selection, a Developer case, human release approval and public article verification before final social drafts framed as proposed. |
| Related evidence, benefit and alternatives | `content/posts/introducing-workchoir.md`, `workchoir-origin`, published 2026-12-19, under “A post nobody was writing” | Confirm the intended benefit of avoiding stale assignments by opening one case for the chosen idea. Check any rejected alternative against the passage. |
| Cost and outcome | Both handoff passages above | Extra waiting or coordination is an interpretation requiring review. Neither passage demonstrates measured improvement. Keep outcome unknown pending original review. |

`src/content/routes.ts` and `docs/migration-map.json` give the candidate destinations
`https://dolfo.codes/posts/building-my-personal-agentic-platform-with-docker-sandboxes/`
and `https://dolfo.codes/posts/introducing-workchoir/`. Verify each live URL,
heading, approved text and rights before recording observation times, scopes,
fingerprints, attribution, review date and a dated owner approval reference
for the shared revision. Select stronger evidence if no meaningful trade-off
or rejected alternative is supported. Exclude the private retrospective at
`content/posts/a-year-of-building-with-ai.md` even during preview.

### Decision rendering review, 2026-12-23

The local build retained the Docker publication date of 2026-12-18 and
the fragments `#three-attempts-for-one-editorial-decision` and
`#the-handoff-im-designing`. The latter contains “I want to make choosing
a topic a separate action.” This supports a proposal. It does not show
that the change shipped. The Docker title is now in Writing’s Start here
list independently of evidence approval. If another example is selected,
check that its eligible ID also appears there.

The decision fixtures in `tests/approach_test.ts` exercise attribution,
alternatives, benefit, cost and outcomes. Their wording and observation
dates are test data. Keep missing fields unknown. Use “Not reported in
the original article” only after checking the original for an outcome.
An index-only or unavailable source cannot establish that distinction.
