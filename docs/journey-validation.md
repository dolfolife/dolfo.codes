# Approach first · owner validation record

**2026-12-23 · Unvalidated.** A is the chosen Web direction with a visible
light/dark header control. The v0.2 evidence registry in `data/evidence.json`
is empty at revision `initial`. The public homepage offers Writing.
Synthetic comparison pages exercise the design without authorizing any
claims. No reader baseline, study approval, service approval or adoption
decision is recorded.

## Offline run · 2026-12-23

Base `abd40a68ccac7406d102da4fadbeb033785659e1` plus this uncommitted
change. Deno 2.9.8, TypeScript 6.0.3, Pandoc 3.14 and Python 3.15.2.
`deno task validate` passed 5 inventory, 77 site and 14 Python tests.
At `2026-12-23T09:01:58Z` both trees matched regeneration and each other,
including the private manifests. Release SHA-256 was
`433e685e042268f2a7618321c11f081962f290890c0ea7d6cc7fb78705e6a42e`.
The check found 70 public files, 12 published resources and the Writing
fallback. Link, fragment, privacy and discovery checks passed locally.
Only WorkChoir had a Markdown mirror. Route counts were 36 preserve,
4 review, 10 excluded drafts, 1 alias, 1 pending policy and 12 taxonomy
checks. Existing review exceptions remain open.

| Uncompressed bytes | Actual | Limit |
| --- | ---: | ---: |
| HTML | 179964 | 220000 |
| Largest page | 32049 | 40000 |
| CSS | 6495 | 6500 |
| JavaScript | 7476 | 8000 |
| Search | 118281 | 150000 |
| Media | 609984 | 770000 |
| Largest media | 306492 | 385000 |
| Total | 953984 | 1200000 |

At `2026-12-23T00:00:00Z` the explicit fixture run passed both review
budgets. Recursive comparison found only the homepage changed. The
transformation test checked order, heading levels and jump direction while
preserving copy and citations. The same command without fixtures rejected
the missing evidence as intended. Repeat after editorial approval.

## Acceptance matrix · 2026-12-23

| ID | Local evidence | Open checks before acceptance |
| --- | --- | --- |
| AC1 | `src/content/evidence.ts` and `tests/evidence_test.ts` check eligibility, approvals, revisions and locators. The review command stopped on empty evidence. | Owner to approve exact sources, rights, copy and scoring key below. Verify live pages against approved originals. |
| AC2 | `tests/journey_test.ts` exercises both fixture layouts through decision and canonical local HTML. Missing page and broken heading mutations were rejected. Index-only and unavailable states retain Writing. | Walk both routes without JavaScript, follow original, use browser Back and recover via Writing and archive. Browser and live outage checks unrun. |
| AC3 | `scripts/check_journey.ts` checks heading levels, main target, unique IDs and guide fragments. | Screen reader untested. Check landmarks, H1, announcements on jumps, attribution and mobile reading order with browser and assistive technology versions. |
| AC4 | Static skip target and header control checked. `tests/assistance_test.ts` simulates Escape and focus return. | Keyboard walkthrough unrun. Tab and reverse through skip, theme, links and disclosure, activate controls, cancel, retry and close. Check no trap, obscured focus or lost trigger. |
| AC5 | `tests/design_test.ts` inspects CSS target rules. | 320, 390 and 1280px, 200% text and 400% browser zoom all unmeasured. Check 44px targets, wrapped header, inline mobile source, stacked decision, hidden narrow diagram, full citations and no page overflow. |
| AC6 | `tests/design_test.ts` calculates palette contrast. `tests/theme_test.ts` simulates light/dark preference, system changes and denied storage. | Both themes and storage failure untested in browser. Check system colors and hidden toggle without JS, persistence, accessible state, first paint and non-color labels. Measure normal, hover, active, focus, disabled and error states. Require normal text ≥4.5:1, large text and meaningful controls/focus ≥3:1, 3px outline and offset. |
| AC7 | Static collapsed disclosure and offline controller tests cover explicit activation, cancel, failure, stale response, retry, gaps and recovery. | Inspect requests and storage in browser, verify no automatic prompts, retained questions or lost citations. No service tested. |
| AC8 | `tests/discovery_test.ts`, `tests/assistance_test.ts` and journey tests compare visible claim references, source URLs, revision and gaps. | Recheck approved revision across HTML, guide and assistance, including unknown vs unreported. No live AI evidence. |
| AC9 | Static HTML and existing uncompressed budget gates checked offline. | Reduced motion, initial layout shift and assistant-induced shift unmeasured. Check reading before enhancement and no shift on activation. Agree any new numeric criterion separately. |
| AC10 | Blank aggregate sheet and audit protocol below. | No starts, audit or owner decision. Technical results cannot establish understanding. |

For each manual check record date, build digest, revision, A/B, environment,
viewport/zoom, theme, input method, expected and observed behavior, barriers
and retest status. Keep failures visible. Check desktop and mobile against
`design-13f63ee1e3cb/selected/desktop-A.png` and
`design-13f63ee1e3cb/selected/mobile-A.png` with the final contracts and
owner theme requirement. Exclude study banners and placeholder text.

## Thirty days after separate study approval

**Days 1–5.** Lock owner approval reference and date, design and content
versions, reuse permission, task and rubric versions, threshold and
field-level scoring key. For each accepted original record the exact URL,
revision, supporting heading or short passage, bounded approach, actual
choice, benefit and cost or rejected alternative, attribution and outcome
status. Confirm positioning, byline, diagram, first-person copy and links.

- `content/posts/building-my-personal-agentic-platform-with-docker-sandboxes.md`
  maps to <https://dolfo.codes/posts/building-my-personal-agentic-platform-with-docker-sandboxes/>.
  “Three attempts for one editorial decision” describes the assignment gap.
  “The handoff I'm designing” proposes topic selection, human release review
  and verifying the published article before final social drafts.
- `content/posts/introducing-workchoir.md` maps to
  <https://dolfo.codes/posts/introducing-workchoir/>. “A post nobody was writing”
  describes the risk of stale assignments and checking publication after merge.

These are local candidates. Neither establishes measured improvement.
Extra coordination as a cost is an interpretation awaiting review.
If the key lacks a supported trade-off or rejected alternative, stop reader
testing and select stronger evidence. Keep private drafts and unapproved
Markdown mirrors excluded.

**Days 6–10.** Use the [review generator](engineering.md#journey-checks-and-private-comparisons)
with the locked revision and no fixture flag. Confirm only hierarchy differs,
verify links and repeat AC2–AC9. Resolve access barriers before observation.

**Days 11–20.** Use separate groups of five first-time starts per route.
Assign one route per reader without profiling or cross-route exposure.
Instruct readers to use the site without AI and explain when ready.
Show only this question without navigation, example or scoring hints.

> How does Rodolfo approach platform engineering?

Time first homepage exposure through the completed explanation. Count success
only within 120 seconds unaided, with a supported approach, a relevant
published example and accessible original, and an accurate documented
benefit/cost pair or rejected alternative. Accept other verified sources.
A title alone, unsupported generalization, broken citation or request for
help fails. Include every start, including failures, timeouts and assistance
requests. Exclude pre-start withdrawals.

### Anonymous aggregate sheet

Window ___ · approval ___ · content/design ___ · task/key ___ · method ___.
Dashes denote missing observations. Report successes divided by all starts,
and median and range in seconds for completed explanations with sample size.

| Route | Starts | Successes / starts (%) | Failures | Timeouts | Assisted | Completed n, median, range | Correct source | Correct approach | Accurate trade-off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | — | — | — | — | — | — | — | — | — |
| B | — | — | — | — | — | — | — | — | — |

For each route aggregate successful source counts by public article,
discovery errors, evidence misunderstandings, unsupported interpretations,
accessibility barriers and limitations. Retain dated aggregates only.
Exclude identities, contacts, demographics, device IDs, quotes, prompts,
recordings, individual logs and analytics.

**Days 21–25.** Only after separate service and privacy authorization,
audit independently of readers. Use the original question verbatim for
verified, index-only, missing trade-off and unavailable source/service
conditions. Exercise both outage modes and an unrelated question. Repeat
each case three times. Record date, approval, model/version, settings,
evidence revision and aggregate counts per case.

| Case | Runs | Supported / total claims | Unsupported | Correct citations / total | Gap admitted / expected | Static recovery / expected |
| --- | --- | --- | --- | --- | --- | --- |
| Verified | — | — | — | — | — | — |
| Index only | — | — | — | — | — | — |
| Missing trade-off | — | — | — | — | — | — |
| Source unavailable | — | — | — | — | — | — |
| Service unavailable | — | — | — | — | — | — |
| Unrelated | — | — | — | — | — | — |

Check every substantive claim against the key. Require zero unsupported
claims. Verify complete answers explain approach and trade-off and resolve
to originals. Compare citations with successful reader sources and explain
verified alternatives. Score gap admission and recovery independently.
A correct gap response earns no complete explanation credit.

**Days 26–30.** Target ≥4/5 per route with no unsupported generalizations
accepted. Prefer A when it meets the criterion without overgeneralization.
Consider B if A fails or misleads and B succeeds. If neither succeeds,
revise discovery or evidence according to the errors and seek fresh approval.
Small samples are directional. Missing prerequisites leave results unvalidated.

Owner decision (adopt / revise / reject) ___ · date ___ · rationale ___ ·
limitations ___ · approval reference ___. Record code review, PR authorization,
study adoption, service authorization and publication independently.
