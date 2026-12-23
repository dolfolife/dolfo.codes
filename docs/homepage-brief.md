# Private homepage proposal

## Local owner review

Run the preview from the repository root with the preinstalled tools. Use the
same review instant for the preview and the inventory.

```sh
deno task homepage:preview 2026-12-23
```

Open `http://127.0.0.1:8002/` directly. Stop with Ctrl+C and restart to change
the review instant. The preview replaces only the homepage in an in-memory copy
of the public site. Article and About links open the existing local pages.
Project actions lead to external sites. Keep the preview private and do not
forward its port. Responses disable caching and indexing.

The proposed introduction is “I’m Dolfo, a software engineering manager. I write
about leading teams, delivering software and building with AI.”

Review **Dolfo Codes** first, then **Recent writing** with the Dolfo byline and
Lab label where applicable, then **Dolfo About**. Check the draft labels and
proposed actions against the inventory below. Empty sections show a short
message. Older articles stay out of the selection.

Owner approval is pending. The preview leaves publication metadata, public
output, feeds and search unchanged. It cannot establish live visibility.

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
