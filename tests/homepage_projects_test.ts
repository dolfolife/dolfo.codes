import { loadCollection } from "../src/content/collection.ts";
import { parseSource } from "../src/content/metadata.ts";
import { ensure } from "../src/content/validate.ts";
import { homepageInventory } from "../src/review/inventory.ts";

const clock = new Date("2026-12-23");
const entries = loadCollection().filter((entry) => entry.type === "project");

Deno.test("editorial groups and actions stay fixed across input orders", async () => {
  for (const input of [entries, entries.toReversed()]) {
    const { projects } = await homepageInventory(input, clock);
    ensure(
      projects.map((p) => p.id).join() === "workchoir,monara,ai-hub-house" &&
        projects.map((p) => p.group).join() ===
          "Open source,Products,Products" &&
        projects.every((p) => !p.needsClassification && p.proposedSummary),
      "Expected ordered, classified proposals",
    );
    const [workchoir, monara, hub] = projects;
    ensure(
      workchoir.lifecycle === "early pre-release" &&
        workchoir.actions.length === 2 &&
        workchoir.actions[0].url === "https://github.com/WorkChoir/workchoir" &&
        workchoir.actions[1].url === "https://workchoir.github.io/workchoir/",
      "Expected WorkChoir repository and documentation",
    );
    ensure(
      monara.lifecycle === "beta" && monara.actions.length === 1 &&
        monara.actions[0].label === "Join the waitlist" &&
        monara.actions[0].url === "https://dev.monara.live/" &&
        monara.reviewUrl === null,
      "Monara must only offer the approved waitlist",
    );
    ensure(
      hub.lifecycle === "in development" && hub.availability === "unverified" &&
        hub.reviewUrl === "https://www.aihub.house/" &&
        hub.actions.length === 0,
      "AI Hub House URL is for review only",
    );
  }
});

Deno.test("a fourth project remains visible without inferred classification or actions", async () => {
  const fourth = parseSource(
    "fourth.md",
    `---
{
  "version": 1, "id": "fourth", "slug": "fourth", "title": "Fourth",
  "type": "project", "language": "en", "author": "dolfo", "topics": [],
  "status": "draft", "visibility": "private", "markdownApproved": false,
  "lifecycle": "idea", "repository": "https://github.com/example/fourth"
}
---
`,
  );
  const { projects } = await homepageInventory([fourth, ...entries], clock);
  const last = projects[3];
  ensure(
    projects.length === 4 && last.id === "fourth" &&
      last.needsClassification && last.group === "Unclassified" &&
      last.proposedSummary === null && last.missingSummary &&
      last.actions.length === 0 && last.reviewUrl === null,
    "Flag unclassified projects and withhold unreviewed links",
  );
});
