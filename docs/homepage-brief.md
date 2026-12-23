# Private homepage inventory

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
