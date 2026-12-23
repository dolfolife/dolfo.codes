import { generate } from "../src/build.ts";
import { preview } from "../src/preview.ts";
import { loadCollection, parseLiveSource } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import { smoke, smokeReal } from "../scripts/smoke_discovery.ts";

const clock = new Date("2026-12-22");
const base = loadCollection().filter((e) =>
  e.id === "search" || e.id === "weakness"
);
function fixture(
  id: string,
  fields: Record<string, unknown> = {},
  body = "Example.",
) {
  return parseLiveSource(
    id + ".md",
    "---\n" + JSON.stringify({
      id,
      slug: id,
      title: id,
      version: 1,
      language: "en",
      type: "article",
      author: "dolfo",
      topics: ["ai"],
      status: "published",
      visibility: "public",
      publishedAt: "2026-01-01T10:00:00+02:00",
      markdownApproved: true,
      group: (fields.type ?? "article") === "article" ? "building" : undefined,
      ...fields,
    }) + "\n---\n" + body,
  );
}

Deno.test("topic, approved article, Markdown and linked project through preview", async () => {
  const article = fixture(
    "example",
    {
      projects: ["tool"],
      updatedAt: "2026-02-01",
      references: ["https://example.org/source"],
    },
    "## Findings\n\n[Project][p] and [source](https://example.org/source) and [here](#findings).\n\n[p]: /projects/tool\n\n`[literal](/posts/)`",
  );
  const { files, manifest } = await generate(clock, [
    ...base,
    article,
    fixture("tool", {
      type: "project",
      lifecycle: "prototype",
      website: "https://example.org/",
      summary: "A compact tool.",
    }, ""),
    fixture("trial", { type: "experiment", limitations: "Small sample" }),
    fixture("guide", { type: "playbook" }),
    fixture("info", { type: "page" }),
    fixture("denied", { markdownApproved: false }),
    fixture("scheduled", { publishedAt: "2027-01-01" }),
    fixture("stale", { expiresAt: "2026-12-22" }),
    fixture("pending", { updatedAt: "2027-01-01" }),
    fixture("hidden-note", {
      status: "draft",
      visibility: "private",
      markdownApproved: false,
    }, "HIDDEN_BODY"),
  ]);
  const result = await smoke(files, "ai", "example");
  ensure(
    result.markdown && result.projects.join() === "tool",
    "Incomplete journey",
  );
  const get = (path: string) =>
    preview(files, new Request("https://dolfo.codes" + path));
  const approved = ["example", "guide", "tool", "trial"];
  const paths = approved.map((id) => "/knowledge/content/" + id + ".md");
  const catalog = await get("/knowledge/markdown.json").json();
  ensure(
    JSON.stringify(catalog.mirrors) ===
      JSON.stringify(
        approved.map((id, i) => ({
          id,
          markdownUrl: "https://dolfo.codes" + paths[i],
        })),
      ),
    "Wrong advertisements",
  );
  for (const list of [Array.from(files.keys()), manifest.artifacts]) {
    ensure(
      list.filter((p) => p.endsWith(".md")).sort().join() === paths.join(),
      "Wrong files",
    );
  }
  for (
    const id of [
      "search",
      "info",
      "denied",
      "scheduled",
      "pending",
      "stale",
      "hidden-note",
      "weakness",
    ]
  ) {
    ensure(get("/knowledge/content/" + id + ".md").status === 404, id);
  }
  const tool = await get("/knowledge/content/tool.md").text();
  ensure(
    JSON.parse(tool.split("\n")[1]).website === "https://example.org/" &&
      tool.trimEnd().endsWith("\nA compact tool."),
    "Project mirror",
  );
  const raw = await get(paths[0]).text();
  const header = JSON.parse(raw.split("\n")[1]);
  ensure(
    header.references[0] === "https://example.org/source" &&
      !("markdownApproved" in header) &&
      raw.includes("## Findings") &&
      raw.includes("https://dolfo.codes/projects/tool/") &&
      raw.includes("https://example.org/source)") &&
      raw.includes(article.canonical + "#findings") &&
      raw.includes("`[literal](/posts/)`"),
    "Lost heading, code or destinations: " + raw,
  );
  for (const [path, bytes] of files) {
    if (!/\.(md|html|json|txt|xml)$/.test(path)) continue;
    const text = new TextDecoder().decode(bytes);
    ensure(!/hidden-note|HIDDEN_BODY|scheduled|stale|pending/.test(text), path);
    if (path.endsWith(".html")) {
      const row = manifest.resources.find((e) =>
        e.route + "index.html" === path
      );
      const links = Array.from(
        text.matchAll(/href="(\/knowledge\/content\/[^"]+)"/g),
        (m) => m[1],
      );
      ensure(
        links.join() ===
          (row && approved.includes(row.id)
            ? "/knowledge/content/" + row.id + ".md"
            : ""),
        path,
      );
    }
  }
});

Deno.test("approval cannot bypass link validation", async () => {
  for (
    const body of [
      "[bad](javascript:alert)",
      "[bad][ref]\n\n[ref]: /posts/private/",
      "![bad](/private.svg)",
    ]
  ) {
    try {
      await generate(clock, [...base, fixture("unsafe", {}, body)]);
    } catch (error) {
      ensure(
        /Unknown internal link|Unapproved image/.test(String(error)),
        String(error),
      );
      continue;
    }
    throw Error("Published unsafe Markdown");
  }
});

Deno.test("real discovery requires the sole origin mirror and reciprocal WorkChoir relationship", async () => {
  const { files } = await generate(clock);
  await smokeReal(files);
  const path = "/knowledge/content/workchoir-origin.md";
  const bytes = files.get(path)!;
  const encode = (text: string) => new TextEncoder().encode(text);
  const decode = (path: string) => new TextDecoder().decode(files.get(path));
  const index = "/knowledge/index.json";
  const catalog = JSON.parse(decode(index));
  catalog.resources.find((r: { id: string }) => r.id === "workchoir-origin")
    .projects = [];
  const mutations: [string, Uint8Array | undefined][] = [
    [path, undefined],
    ["/knowledge/markdown.json", undefined],
    ["/knowledge/content/workchoir.md", bytes],
    [path, encode(decode(path).replace('"name":"Dolfo"', '"name":"Other"'))],
    [index, encode(JSON.stringify(catalog))],
    [
      "/knowledge/projects.json",
      encode(
        decode("/knowledge/projects.json").replace(
          '["workchoir-origin","docker-sandboxes"]',
          "[]",
        ),
      ),
    ],
  ];
  for (const [key, value] of mutations) {
    const changed = new Map(files);
    if (value) changed.set(key, value);
    else changed.delete(key);
    try {
      await smokeReal(changed);
    } catch {
      continue;
    }
    throw Error("Accepted inconsistent discovery at " + key);
  }
});
