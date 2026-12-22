import { loadCollection } from "../src/content/collection.ts";
import { selectPublic } from "../src/content/eligibility.ts";
import { generate } from "../src/build.ts";
import { preview } from "../src/preview.ts";
import { ensure } from "../src/content/validate.ts";
import assets from "../data/assets.json" with { type: "json" };

Deno.test("public snapshot, search contract and isolated preview", async () => {
  const clock = new Date("2026-12-22T00:00:00Z");
  const { files, manifest } = await generate(clock);
  const expected = (await selectPublic(loadCollection(), clock)).records.filter(
    (e) => e.type === "article",
  );
  const get = (path: string) =>
    preview(files, new Request("http://127.0.0.1:8000" + path));
  ensure(
    manifest.articles.length === expected.length &&
      expected.every((e, i) =>
        manifest.articles[i].id === e.id &&
        manifest.articles[i].route === e.route
      ),
    "migration baseline",
  );
  for (
    const path of [
      "/",
      "/posts/",
      "/posts/archive/",
      "/topics/",
      ...new Set(expected.flatMap((e) => e.topics.map((t) => `/topics/${t}/`))),
      "/search/",
      ...manifest.articles.map((a) => a.route),
    ]
  ) {
    const response = get(path);
    ensure(
      response.ok &&
        response.headers.get("content-type")?.startsWith("text/html") &&
        (await response.text()).includes('<main id="site:main"'),
      path,
    );
  }
  for (
    const [path, type] of [["/assets/site.css", "text/css"], [
      "/assets/reading.js",
      "text/javascript",
    ]]
  ) {
    const response = get(path);
    ensure(
      response.headers.get("content-type")?.startsWith(type) &&
        response.headers.get("x-content-type-options") === "nosniff",
      path,
    );
  }
  const archive = await get("/posts/archive/").text();
  const links = [...archive.matchAll(/href="(\/posts\/[a-z0-9-]+\/)"/g)].map(
    (m) => m[1],
  ).filter((h) => h !== "/posts/archive/");
  ensure(links.join() === expected.map((e) => e.route).join(), "Archive order");
  ensure(
    (await get("/search/").text()).includes('<script type="module">'),
    "Search module missing",
  );
  const index = await get("/index.json").text();
  const hits = JSON.parse(index);
  ensure(
    Array.isArray(hits) && hits.length === expected.length &&
      expected.every((e, i) => hits[i].permalink === e.canonical) &&
      index.includes("WorkChoir"),
    "search",
  );
  const html = Array.from(files.keys()).filter((p) => p.endsWith(".html")).map(
    (p) => new TextDecoder().decode(files.get(p)),
  ).join("");
  ensure(
    !/a-year-of-building-with-ai|year-building-ai|A Year of Building With AI/i
      .test(index + html + [...files.keys()].join("")),
    "draft leak",
  );
  for (const asset of assets.content) {
    ensure(html.includes('src="' + asset + '"') && files.has(asset), asset);
  }
  for (
    const path of [
      "/manifest.json",
      "/content/search.md",
      "/posts/a-year-of-building-with-ai/",
      "/public/index.html",
    ]
  ) ensure(get(path).status === 404, path);
  ensure(get("/posts").status === 308, "directory redirect");
});
