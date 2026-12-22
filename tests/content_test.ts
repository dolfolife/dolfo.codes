import baseline from "../docs/migration-baseline.json" with { type: "json" };
import { parseSource } from "../src/content/metadata.ts";
import { checkCollection, loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import { authors, topics } from "../src/content/types.ts";
import { external, identifier } from "../src/content/routes.ts";
const base = {
  version: 1,
  id: "example",
  slug: "example-slug",
  language: "en",
  author: "dolfo",
  topics: ["delivery"],
  type: "article",
  title: "Example",
  publishedAt: "2026-01-01",
  status: "published",
  visibility: "public",
  markdownApproved: false,
};
function entry(fields: Record<string, unknown> = {}) {
  return parseSource(
    "example.md",
    "---\n" + JSON.stringify({ ...base, ...fields }) + "\n---\nBody",
  );
}
function rejects(fn: () => unknown) {
  try {
    fn();
  } catch {
    return;
  }
  throw Error("Expected validation failure");
}
Deno.test("registry and legacy contract", () => {
  for (const [id, author] of Object.entries(authors)) {
    identifier(id);
    ensure(
      author.name.trim() && author.profiles.length,
      "Missing author details",
    );
    author.profiles.forEach(external);
  }
  for (const [id, label] of Object.entries(topics)) {
    identifier(id);
    ensure(label.trim(), "Empty topic");
  }
  const entries = loadCollection();
  ensure(
    baseline.sources.every((s) =>
      entries.some((e) => e.id === s.id && e.route === s.route)
    ) &&
      entries.some((e) => e.route === "/search/" && !e.publishedAt),
    "Missing sources",
  );
  ensure(
    entries.find((e) => e.id === "delegation")?.publishedAt ===
      "2024-02-17T12:21:54-06:00",
    "Lost offset",
  );
  ensure(
    entries.find((e) => e.id === "workchoir-origin")?.publishedAt ===
      "2026-12-19",
    "Lost precision",
  );
  ensure(
    entries.find((e) => e.id === "ai-retrospective")?.cover?.alt,
    "Missing cover",
  );
  rejects(() =>
    parseSource(
      "content/posts/hello-world.md",
      '---\ntitle: "X"\ndraft: false\ndraft: true\n---',
    )
  );
  rejects(() => parseSource("unknown.md", '---\ntitle: "X"\n---'));
});
Deno.test("strict metadata and calendar validation", () => {
  for (
    const fields of [
      { version: 2 },
      { type: "unknown" },
      { author: "constructor" },
      { topics: ["toString"] },
      { tags: ["x", "x"] },
      { title: " " },
      { language: "../" },
      { slug: "../x" },
      { id: "%2e" },
      { slug: "x/y" },
      { type: "page", slug: "posts" },
      { type: "project" },
      { lifecycle: "active" },
      { type: "project", lifecycle: "released" },
      { visibility: "private" },
      { status: "draft" },
      { status: "archived" },
      { draft: false },
      { publishedAt: null },
      { publishedAt: undefined },
      { updatedAt: "2025-01-01" },
      { expiresAt: "2026-01-01" },
      { references: ["javascript:alert(1)"] },
      { references: ["https://user@example.com"] },
      { markdownApproved: 1 },
      { status: "draft", visibility: "private", markdownApproved: true },
    ]
  ) {
    rejects(() => entry(fields));
  }
  for (
    const publishedAt of [
      "2025-02-29",
      "2026-04-31",
      "2026-13-01",
      "2026-01-01T24:00:00Z",
      "2026-01-01T01:00:00",
      "2026-01-01T00:00:00+12:99",
    ]
  ) rejects(() => entry({ publishedAt }));
  ensure(
    entry({ slug: "renamed" }).canonical ===
      "https://dolfo.codes/posts/renamed/",
    "Wrong route",
  );
});
Deno.test("unique routes, typed relationships and translation roots", () => {
  const original = entry();
  const translated = {
    id: "spanish",
    slug: "nuevo",
    language: "es",
    translationOf: "example",
  };
  const project = entry({ id: "tool", type: "project", lifecycle: "archived" });
  checkCollection([
    entry({ projects: ["tool"], related: ["spanish"] }),
    entry(translated),
    project,
    entry({ id: "lab", type: "experiment", limitations: "Small sample" }),
    entry({ id: "guide", type: "playbook" }),
  ]);
  for (
    const fields of [
      { id: "other" },
      { slug: "other" },
      { ...translated, language: "en" },
      { ...translated, translationOf: "missing" },
      { ...translated, type: "page" },
      { ...translated, projects: ["example"] },
      { ...translated, related: ["missing"] },
    ]
  ) {
    rejects(() => checkCollection([original, entry(fields)]));
  }
  rejects(() =>
    checkCollection([
      original,
      entry(translated),
      entry({ ...translated, id: "another", slug: "otro" }),
    ])
  );
});
