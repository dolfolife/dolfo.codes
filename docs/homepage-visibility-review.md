# Missing projects · Private Developer handoff

Production visibility is **unresolved**. The owner reported missing projects.
The exact page and observation time are unknown. A Developer investigation
requires separate owner approval.

## Owner observation

Complete this record in a private review copy. Keep the original names and
confirm whether “AI Hub” refers to AI Hub House.

| Field                                       | Owner report                 |
| ------------------------------------------- | ---------------------------- |
| Viewed page (full URL and section)          | Project section, URL pending |
| Observation time (date, time and time zone) | Pending                      |
| Missing names                               | Monara, AI Hub               |
| Owner confirmation and date                 | Pending                      |
| Separate Developer Case approval and date   | Pending                      |

## Local evidence

Run `deno task homepage:review 2026-12-23` from the repository root. Read
`visibility.localEligibility` alongside the matching IDs in `projects`. At
midnight UTC on December 23, 2026, WorkChoir qualifies locally. Monara and AI
Hub House are undated private drafts and are excluded. The review clock does not
supply the observation time.

The public homepage selects up to three projects in `src/render/pages.ts`. The
project index has a separate route. Neither the cap nor a count of zero eligible
projects establishes what visitors saw. Historical site output, private previews
and accepted Cases cannot establish publication.

## Developer comparison after separate approval

Use the confirmed observation above. Record evidence references for each missing
name in a private copy of `visibility.developerReview.comparison`. The command
prints a fresh template and does not read back annotations.

1. Record the source revision, selection clock and eligibility evidence for each
   project. Include status, visibility, dates and any exclusion reason.
2. Record the generated revision and inspect its public output. List generated
   routes and record presence or absence on the viewed page, homepage (`/`),
   project index (`/projects/`) and each project detail route. Check homepage
   ordering and the three-project limit separately from route generation.
3. Identify the deployed revision serving the observed URL at the reported time.
   Cite deployment evidence and compare the visible content with the generated
   output for that revision.
4. Use full revision IDs. Flag different IDs as conflicting and trace the
   differences before drawing conclusions. Missing evidence leaves the
   comparison incomplete. Matching IDs alone cannot explain an omission.

Return the per-project findings, supporting references, remaining gaps and dated
reviewer decision to the owner. Keep production unresolved until the separate
Case supports an explanation for the observed page and time.
