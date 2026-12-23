import { loadCollection } from "../src/content/collection.ts";
import { parseSource } from "../src/content/metadata.ts";
import { ensure } from "../src/content/validate.ts";
import { homepageInventory, writingWindow } from "../src/review/inventory.ts";

Deno.test("December 23 inventory includes private projects and all writing", async () => {
  const { projects, articles, window } = await homepageInventory(
    loadCollection(),
    new Date("2026-12-23"),
  );
  ensure(
    window.start === "2026-06-23" && window.end === "2026-12-23",
    "Wrong window",
  );
  ensure(
    projects.map((p) => p.id).join() === "workchoir,monara,ai-hub-house",
    "Wrong project list",
  );
  ensure(
    projects[0].eligible && !projects[0].missingDate &&
      projects.slice(1).every((p) =>
        !p.eligible && p.missingDate && p.status === "draft" &&
        p.visibility === "private"
      ),
    "Wrong project eligibility",
  );
  ensure(
    articles.recent.map((a) => a.id).join() ===
      "workchoir-origin,docker-sandboxes",
    "Wrong recent writing",
  );
  ensure(
    articles.older.length === 8 && articles.older.every((a) => a.eligible),
    "Wrong older writing",
  );
  const [draft] = articles.ineligible;
  ensure(
    articles.ineligible.length === 1 && draft.id === "ai-retrospective" &&
      draft.missingDate &&
      draft.status === "draft" && draft.visibility === "private" &&
      !draft.eligible,
    "Wrong undated draft",
  );
  ensure(
    [...projects, ...articles.recent, ...articles.older, draft].every((item) =>
      !item.missingSummary
    ),
    "Missing baseline description",
  );
});

Deno.test("calendar subtraction clamps to the last UTC day in February", () => {
  ensure(
    writingWindow(new Date("2024-08-31")).start === "2024-02-29",
    "Leap year",
  );
  ensure(
    writingWindow(new Date("2025-08-31")).start === "2025-02-28",
    "Common year",
  );
  ensure(
    writingWindow(new Date("2027-03-31")).start === "2026-09-30",
    "Previous year",
  );
});

function example(id: string, publishedAt: string, fields = {}) {
  const meta = {
    version: 1,
    id,
    slug: id,
    title: id,
    type: "article",
    language: "en",
    author: "dolfo",
    topics: [],
    status: "published",
    visibility: "public",
    markdownApproved: false,
    publishedAt,
    ...fields,
  };
  return parseSource(
    id + ".md",
    "---\n" + JSON.stringify(meta) + "\n---\nBody",
  );
}

Deno.test("inclusive UTC dates respect the exact public clock and move with review", async () => {
  const entries = [
    example("before", "2026-06-23T00:59:59+01:00"),
    example("first", "2026-06-22T22:00:00-02:00"),
    example("last", "2026-12-23T12:00:00Z"),
    example("future", "2026-12-23T12:00:01Z"),
    example("expired", "2026-12-01", { expiresAt: "2026-12-23" }),
    example("new-project", "2026-12-24", {
      type: "project",
      lifecycle: "idea",
    }),
  ];
  const { projects, articles } = await homepageInventory(
    entries,
    new Date("2026-12-23T12:00:00Z"),
  );
  ensure(
    articles.recent.map((a) => a.id).join() === "last,first" &&
      articles.older[0].id === "before",
    "Wrong boundaries",
  );
  ensure(
    articles.ineligible.map((a) => a.id).join() === "future,expired",
    "Wrong exclusions",
  );
  ensure(
    projects[0].needsClassification && !projects[0].eligible &&
      projects[0].missingSummary &&
      articles.recent.every((a) => a.missingSummary),
    "Missing review flags",
  );
  const later = await homepageInventory(entries, new Date("2027-06-24"));
  ensure(
    later.articles.recent.length === 0 && later.articles.older.length === 4 &&
      later.projects[0].eligible,
    "Stale selection",
  );
});
