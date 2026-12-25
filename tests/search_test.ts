import { generate } from "../src/build.ts";
import {
  excerpt,
  loadIndex,
  queryOf,
  rank,
  withQuery,
  words,
} from "../assets/search.js";
import { searchRecord } from "../src/render/search_index.ts";
import { loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";

const base = loadCollection().find((e) => e.id === "weakness")!;
const rows = [
  searchRecord({
    ...base,
    title: "Intro",
    summary: "Practice",
    topics: ["quality"],
  }, "a ".repeat(120) + "Docker docker docker"),
  searchRecord({
    ...base,
    title: "Intro",
    summary: "Docker practice",
    topics: ["quality"],
    language: "es",
  }, "Body"),
  searchRecord({
    ...base,
    title: "Docker",
    summary: "Practice",
    topics: ["platform"],
  }, "Body"),
  searchRecord({
    ...base,
    title: "Docker",
    summary: "Practice",
    topics: ["quality"],
    type: "page",
  }, "Body"),
];
function order(q: string) {
  return rank(rows, q).map((hit) => hit.index).join();
}

Deno.test("strongest field wins, ties retain input order and all terms are required", () => {
  ensure(order("DOCKER docker") === "2,3,1,0", "field weights");
  ensure(order("practice Docker body") === "2,3,1", "all terms");
  ensure(
    order("constructor") === "" && order("ocker") === "" &&
      order("!!!") === "",
    "empty results",
  );
  ensure(
    order("dock") === "2,3,1,0" && order("prac dock") === "2,3,1,0" &&
      rank([{ terms: { teams: 8 } }, { terms: { team: 8 } }], "team")[0]
          .index === 1,
    "word beginnings match, and whole words come first",
  );
  ensure(order("") === "0,1,2,3", "browse all");
  ensure(
    excerpt(rows[0], "docker").startsWith("…") &&
      excerpt(rows[0], "dock").includes("Docker"),
    "context",
  );
  ensure(words("Práctica-de-TDD").has("práctica"), "Unicode words");
});

Deno.test("the address keeps the search after # where servers can't see it", () => {
  const page = "https://dolfo.codes/search/";
  const q = "Docker & 100% práctica + #1";
  const url = withQuery(new URL(page + "?from=home"), q);
  ensure(url.search === "?from=home", "nothing is sent");
  ensure(queryOf(new URL(url.href)) === q, "round trip");
  withQuery(url, "");
  ensure(url.href === page + "?from=home", "clear");
  const old = new URL(page + "?q=Docker+practice");
  ensure(queryOf(old) === "Docker practice", "older links still work");
  ensure(
    withQuery(old, queryOf(old)).href === page + "#q=Docker%20practice",
    "older links are rewritten",
  );
  const skipped = new URL(page + "#site:main");
  ensure(queryOf(skipped) === "", "other fragments aren't searches");
  ensure(withQuery(skipped, "").hash === "#site:main", "and are kept");
});

Deno.test("only a compatible successful index can replace the static listing", async () => {
  const routes = [base.route];
  ensure(
    (await loadIndex(Response.json([rows[0]]), routes)).length === 1,
    "valid",
  );
  for (
    const response of [
      new Response("", { status: 503 }),
      new Response("{"),
      Response.json([]),
      Response.json([{ ...rows[0], terms: null }]),
      Response.json([{ ...rows[0], permalink: "https://example.org/" }]),
    ]
  ) {
    let rejected = false;
    try {
      await loadIndex(response, routes);
    } catch {
      rejected = true;
    }
    ensure(rejected, "should keep fallback");
  }
});

Deno.test("WorkChoir search finds the project and its origin article", async () => {
  const { files } = await generate(new Date("2026-12-22"));
  const index = JSON.parse(new TextDecoder().decode(files.get("/index.json")));
  const hits = rank(index, "WorkChoir").map((hit) =>
    index[hit.index].permalink
  );
  ensure(
    hits.includes("https://dolfo.codes/projects/workchoir/") &&
      hits[0] === "https://dolfo.codes/posts/introducing-workchoir/",
    "WorkChoir results: " + hits,
  );
});

Deno.test("every article and project is found by words from its full text", async () => {
  const { files } = await generate(new Date("2026-12-22"));
  const index = JSON.parse(new TextDecoder().decode(files.get("/index.json")));
  ensure(index.length === 10, "Nine articles and WorkChoir");
  index.forEach((row: { title: string; content: string }, i: number) => {
    const last = [...words(row.content)].slice(-12).join(" ");
    ensure(rank(index, last).some((hit) => hit.index === i), row.title);
  });
});

Deno.test("Monara and AI Hub House queries follow their independent page dates", async () => {
  const entries = loadCollection();
  const projects = entries.filter((e) =>
    e.id === "monara" || e.id === "ai-hub-house"
  );
  ensure(projects.length === 2, "Missing product records");
  const times = new Set([Date.parse("2026-12-22T00:00:00Z")]);
  for (const project of projects) {
    if (project.publishedAt) {
      const start = Date.parse(project.publishedAt);
      times.add(start - 1);
      times.add(start);
    }
  }
  for (const time of times) {
    const { files } = await generate(new Date(time), entries);
    const index = JSON.parse(
      new TextDecoder().decode(files.get("/index.json")),
    );
    for (const project of projects) {
      const visible = project.status === "published" &&
        project.visibility === "public" &&
        !!project.publishedAt && Date.parse(project.publishedAt) <= time &&
        (!project.updatedAt || Date.parse(project.updatedAt) <= time) &&
        (!project.expiresAt || time < Date.parse(project.expiresAt));
      const hits = rank(index, project.title);
      ensure(
        hits.some(({ index: i }) =>
          index[i].permalink === project.canonical
        ) === visible,
        project.id + " at " + new Date(time).toISOString(),
      );
    }
  }
});

Deno.test("the search page is a full list until its script works", async () => {
  const { files } = await generate(new Date("2026-12-22"));
  const html = new TextDecoder().decode(files.get("/search/index.html"));
  ensure(
    html.includes('<form role="search" hidden>') &&
      html.split("</form>")[1].trim().startsWith(
        '<p role="status">Showing everything</p>\n<ul class="list" id="results"><li><h2>',
      ) &&
      html.split("<li><h2>").length - 1 === 10,
    "Full list without scripts",
  );
  ensure(
    order("missing") === "" && order("") === "0,1,2,3",
    "Empty then clear",
  );
});
