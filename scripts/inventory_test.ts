import { inventory, serialize } from "./inventory.ts";

import edits from "../docs/migration-edits.json" with { type: "json" };
import baseline from "../docs/migration-baseline.json" with { type: "json" };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("map matches the local inventory byte for byte", async () => {
  assert(
    await serialize() === Deno.readTextFileSync("docs/migration-map.json"),
    "Review changes and regenerate the map",
  );
});

Deno.test("legacy corpus and snapshot discrepancies", async () => {
  const { sources, saved, assets, routes } = baseline;
  const bytes = Deno.readFileSync("docs/migration-baseline.json");
  assert(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex() ===
      "ceb541122af13cad5e61ff46f3a38862dca47acdc2494c41b3acba84767e7532",
    "Frozen evidence changed",
  );
  assert(routes.length === 60, "historical paths");
  const current = await inventory();
  assert(
    JSON.stringify(current.saved) === JSON.stringify(saved),
    "Snapshot changed",
  );
  const [edit] = edits;
  assert(
    edits.length === 1 && edit.id === "tdd" &&
      edit.beforeSha256 === sources.find((s) => s.id === "tdd")?.bodySha256 &&
      edit.afterSha256 ===
        "47cfc5c5593cc13d2718ed5e6203d4424f30b24a7c93eb10464f09579ae4f2e4" &&
      edit.reason.trim(),
    "Expected only the reviewed TDD image edit",
  );
  for (const old of sources) {
    const now = current.sources.find((s) => s.id === old.id);
    assert(
      now && now.slug === old.slug && now.route === old.route &&
        now.author === old.author &&
        now.title === old.title && now.date === old.date &&
        now.bodySha256 ===
          (old.id === "tdd" ? edit.afterSha256 : old.bodySha256) &&
        now.status === (old.draft ? "draft" : "published") &&
        now.kind === (old.kind === "search" ? "page" : old.kind),
      old.path,
    );
  }
  for (const old of assets) {
    assert(
      current.assets.some((a) =>
        a.path === old.path && a.draftAssociated === old.draftAssociated
      ),
      old.path,
    );
  }
  for (const row of routes) {
    assert(
      current.routes.some((r) =>
        r.from === row.from && r.to === row.to && r.decision === row.decision
      ),
      row.from,
    );
  }
  for (
    const entry of [...current.sources, ...current.assets, ...current.saved]
  ) {
    assert(
      current.routes.filter((r) => r.from === entry.route).length === 1,
      entry.path,
    );
  }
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

const path = "content/posts/hello-world.md";
const date = "2024-02-17T10:10:43-06:00";
const metadata = {
  version: 1,
  id: "hello",
  slug: "hello-world",
  type: "article",
  author: "dolfo",
  language: "en",
  title: "Sample",
  topics: [],
  tags: ["AI"],
  publishedAt: date,
  status: "published",
  visibility: "public",
  markdownApproved: false,
};
function input(header: string, file = path) {
  return { path: file, text: "---\n" + header + "\n---\nBody" };
}
function json(fields: Record<string, unknown> = {}, file = path) {
  return input(JSON.stringify({ ...metadata, ...fields }), file);
}
async function rejects(...inputs: ReturnType<typeof input>[]) {
  try {
    await inventory(inputs);
  } catch {
    return;
  }
  throw Error("Accepted invalid inventory " + JSON.stringify(inputs));
}
Deno.test("legacy and JSON metadata give identical observations", async () => {
  const header = 'title: "Sample"\ntags: [AI]\ndate: ' + date;
  const legacy = await inventory([input(header + "\ndraft: false")]);
  assert(
    JSON.stringify(legacy) === JSON.stringify(await inventory([json()])),
    "header drift",
  );
  const draft = await inventory([input(header + "\ndraft: true")]);
  assert(
    draft.sources[0].date === date && draft.sources[0].status === "draft" &&
      draft.routes.some((r) =>
        r.from === "/posts/hello-world/" && r.to === null
      ),
    "dated draft",
  );
  for (
    const field of [
      "draft: maybe",
      "draft: true\ndraft: false",
      "slug: override",
    ]
  ) {
    await rejects(input(header + "\n" + field));
  }
  await rejects(input(header.replace(date, "unknown")));
  await rejects(input('title: "Sample"\ndraft: false'));
  await rejects(input(header, "content/posts/new.md"));
});
Deno.test("typed routes, private records and collection failures", async () => {
  const cases = [
    ["article", "/posts/new/"],
    ["project", "/projects/new/"],
    ["page", "/new/"],
    ["experiment", "/lab/new/"],
    ["playbook", "/lab/playbooks/new/"],
  ];
  const inputs = cases.map(([type], i) =>
    json({
      id: type,
      slug: "new",
      type,
      ...(type === "project" ? { lifecycle: "idea" } : {}),
      ...(i < 2
        ? {}
        : { visibility: "private", status: i === 2 ? "archived" : "draft" }),
    }, "content/resources/" + type + ".md")
  );
  const result = await inventory(inputs);
  for (const [type, route] of cases) {
    const entry = result.sources.find((s) => s.kind === type);
    const row = result.routes.find((r) => r.from === route);
    assert(
      entry?.route === route && row &&
        row.to === (entry.visibility === "private" ? null : route),
      route,
    );
  }
  for (
    const fields of [
      { extra: true },
      { related: ["missing"] },
      { publishedAt: "2026-02-30" },
      { visibility: "private" },
      { type: "page", slug: "posts" },
      { type: "page", slug: "assets" },
      { slug: "../bad" },
    ]
  ) await rejects(json(fields));
  await rejects(input("{"));
  await rejects(
    input('{"status":"draft",' + JSON.stringify(metadata).slice(1)),
  );
  await rejects(json(), json({ id: "other" }, "content/other.md"));
  await rejects(json(), json({ slug: "other" }, "content/other.md"));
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
