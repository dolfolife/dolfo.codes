import { inventory, serialize, source } from "./inventory.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("map matches the local inventory byte for byte", () => {
  assert(
    serialize() === Deno.readTextFileSync("docs/migration-map.json"),
    "Review changes and regenerate the map",
  );
});

Deno.test("legacy corpus and snapshot discrepancies", () => {
  const { sources, saved, assets, routes } = inventory();
  const articles = sources.filter((s) => s.kind === "article");
  assert(
    articles.length === 11 && sources.length === 12 &&
      sources.some((s) => s.route === "/search/" && s.status === "support"),
    "source count",
  );
  const candidates = articles.filter((s) => s.status === "dated-candidate");
  assert(candidates.length === 10, "dated count");
  assert(
    saved.length === 34 &&
      saved.filter((s) => /^\/posts\/[^/]+\/$/.test(s.route)).length === 8,
    "snapshot counts",
  );
  assert(
    assets.length === 19 &&
      assets.filter((a) => a.draftAssociated).length === 7,
    "asset counts",
  );
  assert(
    saved.reduce((n, s) => n + (s.headingIds?.length ?? 0), 0) === 82,
    "heading fragments",
  );
  for (const entry of [...sources, ...assets, ...saved]) {
    assert(
      routes.filter((r) => r.from === entry.route).length === 1,
      entry.path,
    );
  }
  for (const article of candidates) {
    const row = routes.find((r) => r.from === article.route);
    const missing = [
      "/posts/introducing-workchoir/",
      "/posts/building-my-personal-agentic-platform-with-docker-sandboxes/",
    ].includes(article.route);
    assert(
      row?.to === article.route && row.inSnapshot === !missing &&
        row.inSavedSitemap === !missing,
      article.path,
    );
  }
  const draft = articles.find((s) => s.draft);
  assert(
    draft?.date === null &&
      draft.route === "/posts/a-year-of-building-with-ai/",
    "draft",
  );
  for (const entry of [draft, ...assets.filter((a) => a.draftAssociated)]) {
    assert(
      routes.some((r) =>
        r.from === entry.route && r.to === null &&
        r.decision === "exclude-draft"
      ),
      entry.path,
    );
  }
  assert(
    routes.some((r) => r.from === "/posts/page/1/" && r.to === "/posts/"),
    "alias",
  );
  assert(
    routes.filter((r) => r.decision === "verify-taxonomy").length === 12,
    "tag projections",
  );
});

Deno.test("dated drafts stay excluded and ambiguous headers fail", () => {
  const parse = (fields: string) =>
    source(
      "content/posts/sample.md",
      '---\ntitle: "Sample"\n' + fields + "\n---\n",
    );
  const draft = parse("date: 2024-02-17T10:10:43-06:00\ndraft: true");
  assert(
    draft.status === "draft" && draft.date === "2024-02-17T10:10:43-06:00",
    "preserve offsets",
  );
  assert(parse("draft: false").status === "undated", "missing date");
  for (
    const fields of [
      "draft: maybe",
      "draft: true\ndraft: false",
      "slug: override",
      "date: unknown",
    ]
  ) {
    let rejected = false;
    try {
      parse(fields);
    } catch {
      rejected = true;
    }
    assert(rejected, fields);
  }
});

Deno.test("both release gates only accept dispatch and fail closed", () => {
  for (const target of ["preview", "production"]) {
    const yaml = Deno.readTextFileSync(
      ".github/workflows/deploy-" + target + ".yaml",
    );
    assert(
      /^on:\n {2}workflow_dispatch:\n\npermissions: \{\}\n\njobs:/m.test(yaml),
      target,
    );
    assert(!/push:|uses:|secrets\.|vercel|hugo/i.test(yaml), target);
    assert(
      yaml.split("run:").length === 2 &&
        /run: \|\n {10}echo "::error::[\w .\/-]+"\n {10}exit 1\n$/
          .test(yaml),
      target,
    );
  }
});
