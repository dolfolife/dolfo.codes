import { parseSource } from "../src/content/metadata.ts";
import { checkCollection, parseLiveSource } from "../src/content/collection.ts";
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
Deno.test("author and topic registries", () => {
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
});

Deno.test("legacy input remains readable only outside the live collection", () => {
  const path = "content/posts/hello-world.md";
  const legacy =
    '---\ntitle: "Hello World"\ndate: 2022-07-25T20:10:50-05:00\nweight: 1\n---\nBody';
  ensure(parseSource(path, legacy).id === "hello", "Lost legacy ID");
  rejects(() => parseLiveSource(path, legacy));
  const search = '---\ntitle: "Search"\nlayout: "search"\n---';
  ensure(
    parseSource("content/search.md", search).route === "/search/",
    "Lost Search",
  );
  rejects(() => parseLiveSource("content/search.md", search));
  rejects(() =>
    parseSource(
      "content/posts/hello-world.md",
      '---\ntitle: "X"\ndraft: false\ndraft: true\n---',
    )
  );
  rejects(() => parseSource("unknown.md", '---\ntitle: "X"\n---'));
});
Deno.test("only projects with a safe website can specify a waitlist", () => {
  const project = {
    type: "project",
    lifecycle: "beta",
    website: "https://example.org/",
    websitePurpose: "waitlist",
  };
  entry(project);
  for (const websitePurpose of ["signup", "", null, true]) {
    rejects(() => entry({ ...project, websitePurpose }));
  }
  for (
    const website of [
      undefined,
      "",
      "http://example.org/",
      "javascript:alert(1)",
      "https://user@example.org/",
    ]
  ) {
    rejects(() => entry({ ...project, website }));
  }
  for (const type of ["article", "page", "experiment", "playbook"]) {
    rejects(() => entry({ type, websitePurpose: "waitlist" }));
  }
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
      { website: "https://example.org/" },
      ...[
        "http://example.org",
        "javascript:alert(1)",
        "https://user@example.org",
        "/local/",
        "",
      ].map((website) => ({ type: "project", lifecycle: "active", website })),
      { type: "project", lifecycle: "private-beta", summary: " " },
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
