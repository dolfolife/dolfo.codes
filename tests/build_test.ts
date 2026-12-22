import { loadCollection } from "../src/content/collection.ts";
import { selectPublic } from "../src/content/eligibility.ts";
import { generate } from "../src/build.ts";
import { preview } from "../src/preview.ts";
import { ensure } from "../src/content/validate.ts";
import assets from "../data/assets.json" with { type: "json" };

Deno.test("public snapshot, search contract and isolated preview", async () => {
  const clock = new Date("2026-12-22T00:00:00Z");
  const { files, manifest } = await generate(clock);
  const resources = (await selectPublic(loadCollection(), clock)).records
    .filter(
      (e) => e.route !== "/search/",
    );
  const expected = resources.filter((e) => e.type === "article");
  const get = (path: string) =>
    preview(files, new Request("http://127.0.0.1:8000" + path));
  ensure(
    manifest.resources.length === resources.length &&
      resources.every((e, i) =>
        manifest.resources[i].id === e.id &&
        manifest.resources[i].route === e.route
      ),
    "migration baseline",
  );
  for (
    const path of [
      "/",
      "/posts/",
      "/posts/archive/",
      "/topics/",
      "/lab/",
      ...new Set(
        resources.flatMap((e) => e.topics.map((t) => `/topics/${t}/`)),
      ),
      "/search/",
      ...manifest.resources.map((a) => a.route),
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
    const [path, type] of [["/assets/search.js", "text/javascript"], [
      "/assets/site.css",
      "text/css",
    ], [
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
  const docker = expected.find((e) => e.id === "docker-sandboxes")!;
  const lab = await get("/lab/").text();
  const hasProjects = resources.some((e) => e.type === "project");
  const about = await get("/about/").text();
  ensure(
    lab.includes(docker.route) && !lab.includes('class="prose"') &&
      manifest.resources.filter((e) => e.title === docker.title).length === 1,
    "Docker must use its article URL",
  );
  ensure(
    about.includes('href="/about/" aria-current="page"') &&
      about.includes(docker.route) &&
      !about.includes("Published") &&
      about.includes('href="/projects/"') === hasProjects &&
      get("/projects/").status === (hasProjects ? 200 : 404),
    "About and conditional projects",
  );
  const archive = await get("/posts/archive/").text();
  const links = [...archive.matchAll(/href="(\/posts\/[a-z0-9-]+\/)"/g)].map(
    (m) => m[1],
  ).filter((h) => h !== "/posts/archive/");
  ensure(links.join() === expected.map((e) => e.route).join(), "Archive order");
  const search = await get("/search/").text();
  ensure(
    search.includes(
      '<script type="module" src="/assets/search.js"></script>',
    ) &&
      search.includes('<form role="search" hidden>') &&
      search.includes('role="status"') &&
      ["q", "type", "topic", "language"].every((name) =>
        search.includes('name="' + name + '"')
      ) &&
      resources.every((e) => search.includes('href="' + e.route + '"')),
    "Search module missing",
  );
  const index = await get("/index.json").text();
  const hits = JSON.parse(index);
  ensure(
    Array.isArray(hits) && hits.length === resources.length &&
      resources.every((e, i) =>
        hits[i].permalink === e.canonical && hits[i].title === e.title &&
        hits[i].summary === (e.summary || hits[i].content.slice(0, 180)) &&
        hits[i].language === e.language && hits[i].type === e.type &&
        JSON.stringify(hits[i].topics) === JSON.stringify(e.topics)
      ) &&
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
