import { type Entry, lifecycleLabel } from "../content/types.ts";

type Project = Extract<Entry, { type: "project" }>;

interface Proposal {
  id: string;
  group: "Open source" | "Products";
  proposedSummary: string;
  actions: { label: string; url: string }[];
  reviewUrl?: string;
  availability?: "unverified";
}

// Editorial order and allowed actions are independent of source links and dates.
const proposals: Proposal[] = [
  {
    id: "workchoir",
    group: "Open source",
    proposedSummary:
      "Open-source coordination for people and agents, tracking ownership, decisions and evidence.",
    actions: [
      { label: "Repository", url: "https://github.com/WorkChoir/workchoir" },
      { label: "Documentation", url: "https://workchoir.github.io/workchoir/" },
    ],
  },
  {
    id: "monara",
    group: "Products",
    proposedSummary:
      "A beta travel companion that adapts trip plans to weather, closures and delays while leaving decisions to travelers.",
    actions: [{ label: "Join the waitlist", url: "https://dev.monara.live/" }],
  },
  {
    id: "ai-hub-house",
    group: "Products",
    proposedSummary:
      "A team of AI experts helping households manage their homes and lives.",
    actions: [],
    reviewUrl: "https://www.aihub.house/",
    availability: "unverified",
  },
];

export function reviewProjects<T>(
  entries: readonly Entry[],
  describe: (entry: Project) => T,
) {
  const remaining = new Map(
    entries.filter((entry): entry is Project => entry.type === "project")
      .map((entry) => [entry.id, entry]),
  );

  function review(entry: Project, proposal?: Proposal) {
    return {
      ...describe(entry),
      lifecycle: lifecycleLabel(entry.lifecycle),
      needsClassification: !proposal,
      group: proposal?.group ?? "Unclassified",
      proposedSummary: proposal?.proposedSummary ?? null,
      actions: proposal?.actions ?? [],
      reviewUrl: proposal?.reviewUrl ?? null,
      availability: proposal?.availability ?? null,
    };
  }

  const projects = [];
  for (const proposal of proposals) {
    const entry = remaining.get(proposal.id);
    if (!entry) continue;
    projects.push(review(entry, proposal));
    remaining.delete(entry.id);
  }
  for (const entry of remaining.values()) projects.push(review(entry));
  return projects;
}
