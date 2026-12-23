# Private evidence interaction review

**Pending owner observation and separate Developer authorization.** The owner
reported seeing nothing after using “Ask about this evidence” under Platform
engineering. The exact page, interaction and cause remain unverified.

## What the repository shows

On the public homepage, `src/render/approach.ts` includes the native
`<details>` disclosure from `src/render/evidence_question.ts`. Its
`<summary id="question">` toggles a labelled region in place. `/#question`
identifies the control. It does not specify a navigation destination.
The private proposal replaces the homepage, so use the report to inspect
the existing markup.

Run `deno task homepage:review 2026-12-23` and inspect
`evidence.localDisclosure`. At this baseline the empty registry yields
“There is no cited decision here to support an answer.” and a **Browse
writing** link to `/posts/`. A verified article may still lack sufficient
claims. Complete evidence can support a cited response. Neither local markup,
an empty registry nor an accepted Case establishes what happened on the
owner’s page, authorizes investigation or approves an outcome.

## Owner record

Complete a private copy. Keep the local example separate from the observation.

| Field | Owner record |
| --- | --- |
| Viewed URL, time with zone, device and browser | Pending |
| Activation method and actual destination, including unchanged URL or fragment | Pending |
| Expected behavior and content | Pending |
| Visible result, including expansion, message, links and focus | Pending |
| Separate Developer Case reference and owner authorization date | Pending |

## Developer review after authorization

1. Compare the observed page and revision with its generated disclosure.
   Check pointer, Enter and Space activation, expansion and collapse, focus,
   the labelled region, fallback text and recovery link. Record any difference
   between the intended interaction and the reproduced result.
2. Record findings with supporting references, uncertainty and repair
   feasibility. Leave feasibility open if the evidence is inconclusive.
   Recommend repair when feasible. Propose removal only when repair is
   infeasible and explain why.
3. Identify affected assertions before changing the journey. In
   `scripts/check_journey.ts` review the rendered approach match, closed
   disclosure, absence of forms and writing recovery. Check the summary,
   labelled region and fallback cases in `tests/approach_test.ts` and static
   answers in `tests/assistance_test.ts`. Preserve recovery and accessibility
   in any later implementation.

| Decision record | Result |
| --- | --- |
| Findings and supporting references | Pending |
| Feasibility and rationale | Pending |
| Proposed repair or removal and affected assertions | Pending |
| Owner decision and review date | Pending |

Carry the outcome to the [brief](homepage-brief.md) only after the owner
reviews the recommendation. A conflicting decision needs further review.
This checklist does not authorize implementation.
