import { generate } from "../src/build.ts";
import {
  excerpt,
  loadIndex,
  rank,
  readState,
  words,
  writeState,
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
function order(params: string) {
  return rank(rows, readState(new URLSearchParams(params))).map((hit) =>
    hit.index
  ).join();
}

Deno.test("strongest field wins, ties retain input order and all terms are required", () => {
  ensure(order("q=DOCKER+docker") === "2,3,1,0", "field weights");
  ensure(order("q=practice+Docker+body") === "2,3,1", "all terms");
  ensure(
    order("q=constructor") === "" && order("q=dock") === "" &&
      order("q=!!!") === "",
    "empty results",
  );
  ensure(order("") === "0,1,2,3", "browse all");
  ensure(
    excerpt(rows[0], words("docker")).startsWith("…") &&
      excerpt(rows[0], words("docker")).includes("Docker"),
    "context",
  );
  ensure(words("Práctica-de-TDD").has("práctica"), "Unicode words");
});

Deno.test("shared URL restores combined filters and clear preserves unrelated URL parts", () => {
  const state = {
    q: "Docker & practice",
    topic: "quality",
    type: "article",
    language: "es",
  };
  const url = writeState(
    new URL("https://dolfo.codes/search/?from=home#top"),
    state,
  );
  const restored = readState(url.searchParams);
  ensure(
    restored.q === state.q && restored.type === state.type &&
      restored.topic === state.topic && restored.language === state.language &&
      order(url.search) === "1",
    "round trip",
  );
  ensure(
    order("topic=quality&type=page") === "3" &&
      order("type=page&language=es") === "",
    "filters",
  );
  writeState(url, readState(new URLSearchParams()));
  ensure(url.search === "?from=home" && url.hash === "#top", "clear");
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

Deno.test("WorkChoir search separates the project from its origin article", async () => {
  const { files } = await generate(new Date("2026-12-22"));
  const index = JSON.parse(new TextDecoder().decode(files.get("/index.json")));
  for (
    const [type, route] of [["project", "/projects/workchoir/"], [
      "article",
      "/posts/introducing-workchoir/",
    ]]
  ) {
    const hits = rank(
      index,
      readState(new URLSearchParams({ q: "WorkChoir", type })),
    );
    ensure(
      hits.length === 1 &&
        index[hits[0].index].permalink === "https://dolfo.codes" + route,
      type,
    );
  }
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
      const hits = rank(
        index,
        readState(new URLSearchParams({ q: project.title, type: "project" })),
      );
      ensure(
        hits.some(({ index: i }) =>
          index[i].permalink === project.canonical
        ) === visible,
        project.id + " at " + new Date(time).toISOString(),
      );
    }
  }
});

Deno.test("Writing remains outside the replaceable search results and hidden form", async () => {
  const { files } = await generate(new Date("2026-12-22"));
  const html = new TextDecoder().decode(files.get("/search/index.html"));
  const recovery = html.split("</form>")[1].split("<ol")[0];
  ensure(
    recovery.includes('role="status"') &&
      recovery.includes(
        '<a id="search-writing" href="/posts/">Browse writing</a>',
      ) && !recovery.includes("hidden"),
    "Visible through load failure, empty results and reset",
  );
  ensure(
    order("q=missing") === "" && order("") === "0,1,2,3",
    "Empty then clear",
  );
});
