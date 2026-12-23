# Private homepage proposal

## Local owner review

Run the preview from the repository root with the preinstalled tools. Use the
same review instant for the preview and the inventory.

```sh
deno task homepage:preview 2026-12-23
```

Open `http://127.0.0.1:8002/` directly. Stop with Ctrl+C and restart to change
the review instant. The preview replaces the homepage and adds
`/assets/homepage-review.css` in an in-memory copy of the public site. Article
and About links open the existing local pages. Project actions lead to external
sites. Keep the preview private and do not forward its port. Responses disable
caching and indexing.

The proposed introduction is “I’m Dolfo, a software engineering manager. I write
about leading teams, delivering software and building with AI.”

Review **Dolfo Codes** first, then **Recent writing** with the Dolfo byline and
Lab label where applicable, then **Dolfo About**. Check the draft labels and
proposed actions against the inventory below. Empty sections show a short
message. Older articles stay out of the selection.

Owner approval is pending. The preview leaves publication metadata, public
output, feeds and search unchanged. It cannot establish live visibility.

## Senior Web Designer review

Use the December 23 baseline at 320, 768 and 1440 CSS pixels in both themes.
Record the browser, viewport, theme, review instant and any issues for the
owner. Design approval is pending.

- Check that the private notice and clock are readable but the introduction
  leads visually. Follow the headings through Codes, writing and About. Check
  that summaries stay easy to scan and each status sits with its project.
- At 320 pixels, expect one column. At 768 and 1440 pixels with default text
  size, expect WorkChoir first and the two products side by side below it.
  Increase text size to 200% and check for wrapping without clipping, overlap or
  horizontal scrolling. Check the longer article title and draft labels.
- Tab to the icon and look for a clear focus outline. Verify the accessible name
  stays “Dark mode”. Enter and Space should each toggle once and retain focus.
  The icon shows the current theme, with a sun for light (unpressed) and a moon
  for dark (pressed). Check link focus in both themes.
- With no saved choice, change the system theme while the page is open. After
  choosing a theme, reload and follow About. Its text control should read “Dark
  mode On” in dark mode and “Dark mode Off” in light mode. Change it there and
  reopen the proposal to verify the shared preference.
- With storage blocked, check that a choice lasts for the current page and that
  a reload follows the system again.

## Content manager handoff

Run the following command from the repository root with the preinstalled Deno
and Pandoc tools.

```sh
deno task homepage:review 2026-12-23
```

Replace the example with the actual review instant before owner approval. A date
means midnight UTC. Use a timestamp such as `2026-12-23T16:30:00Z` to include
entries eligible later that day. Keep the JSON output private. It includes draft
metadata and goes only to standard output.

Review all projects in the proposed order, with open source first. Assign an
editorial group to any project marked `needsClassification`. Check `missingDate`
and `missingSummary` across projects and articles. The description comes from
the summary field. Leave gaps flagged until confirmed.

Use `articles.recent` for the proposed writing selection, including Lab
articles. The proposed window includes both UTC calendar dates, starting six
months back and clamping to the last day of a shorter month. The existing public
selector checks eligibility at the exact review instant. Older eligible articles
and ineligible entries remain separate for review.

Return the review timestamp, ordered project list, selected writing and
unresolved gaps to the owner. Ask the owner to confirm the window convention and
selection. Local eligibility alone cannot establish what visitors saw.

## December 23, 2026 baseline

The window spans June 23 through December 23. All three projects and eleven
articles have summaries.

| Project      | Publication date  | Local eligibility |
| ------------ | ----------------- | ----------------- |
| WorkChoir    | December 19, 2026 | Eligible          |
| Monara       | Missing           | Private draft     |
| AI Hub House | Missing           | Private draft     |

AI Hub House availability remains unverified. The two recent eligible articles
are **Why I built WorkChoir** (December 19) and **How I use Docker Sandboxes to
build my personal agentic platform** (December 18). Eight eligible articles
predate the window. **A Year of Building With AI: How My Approach to Software Is
Changing** is an undated private draft.

## Dolfo Codes proposals for owner review

The ordered `projects` list keeps the source `summary` and publication checks
alongside each `proposedSummary` and lifecycle label. Only `actions` lists
proposed visitor links. A `reviewUrl` is for the reviewer alone. Inclusion here
does not change publication eligibility.

### Open source

**WorkChoir** (early pre-release) — Open-source coordination for people and
agents, tracking ownership, decisions and evidence.
[Repository](https://github.com/WorkChoir/workchoir) and
[Documentation](https://workchoir.github.io/workchoir/).

### Products

**Monara** (beta) — A beta travel companion that adapts trip plans to weather,
closures and delays while leaving decisions to travelers.
[Join the waitlist](https://dev.monara.live/) is the sole external action.

**AI Hub House** (in development) — A team of AI experts helping households
manage their homes and lives. Availability is unverified. Keep
`https://www.aihub.house/` for review only and offer no visitor action.

New projects appear last under `Unclassified`. The command also warns on
standard error for each affected ID. Confirm the group, copy and destinations
with the owner before adding a proposal.

## Missing projects

Production visibility remains unresolved. The owner reported “Monara” and “AI
Hub” missing from the project section. Confirm the page, observation time and
names in the [Developer review handoff](homepage-visibility-review.md). The
private report’s `visibility` section separates that report from local
eligibility. The Developer comparison requires separate owner approval.

## Owner sign-off

**Pending.** Keep a private copy of the dated report and record each owner
decision with a date (`YYYY-MM-DD`) and reference. The command prints a fresh
checklist each time and does not import annotations. The preview always
identifies the proposal as pending.

| Owner review | Evidence to attach | Decision and date |
| --- | --- | --- |
| Leadership | Exact introduction and Dolfo byline | Pending |
| Ordered projects | Complete classified list, descriptions, status and actions | Pending |
| Recent writing | Confirmed window convention, exact report `reviewedAt`, selected titles and dates | Pending |
| Visual design | Responsive layout, focus, keyboard and theme checks above | Pending |
| Visibility explanation | Reviewed explanation for each missing name with [comparison evidence](homepage-visibility-review.md) | Pending |
| Evidence interaction | [Separate authorization, findings and reviewed repair or removal](homepage-evidence-review.md) | Pending |

Use `approval.checks` to track the six requirements. Record approval dates
only for affirmative decisions. Recalculate the writing selection before
sign-off and repeat any affected review if the proposal changes. Keep the
brief pending while any row lacks approval or supporting evidence. Approval
of the brief grants no publication or deployment authority.
