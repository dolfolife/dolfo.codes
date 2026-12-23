import { homepageReviewFiles } from "../src/review/homepage.ts";
import { homepageInventory } from "../src/review/inventory.ts";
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
      "/agents/",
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
    const [path, type] of [["/assets/theme.js", "text/javascript"], [
      "/assets/search.js",
      "text/javascript",
    ], [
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
  ensure(manifest.artifacts.includes("/assets/theme.js"), "theme manifest");
  for (const [path, bytes] of files) {
    if (!path.endsWith(".html")) continue;
    const html = new TextDecoder().decode(bytes);
    const scripts = [...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) =>
      m[1]
    );
    const expectedScripts = ["/assets/theme.js"];
    if (path === "/search/index.html") {
      expectedScripts.push("/assets/search.js");
    } else if (html.includes("<pre")) {
      expectedScripts.push("/assets/reading.js");
    }
    ensure(
      scripts.join() === expectedScripts.join() &&
        html.split('<link rel="stylesheet"')[0].includes(
          '<script src="/assets/theme.js"></script>',
        ),
      path + " early theme",
    );
    const primary = html.split("<body>")[1].split("</nav>")[0]
      .replace(/ aria-current="(page|location)"/g, "").replace(/\s+/g, " ");
    ensure(
      primary === [
        '<a class="skip" href="#site:main">Skip to content</a>',
        '<header><nav aria-label="Primary"><a class="brand" href="/"><span aria-hidden="true">R.</span>Rodolfo / Dolfo</a>',
        '<a href="/#approach">Approach</a> <a href="/posts/">Writing</a>',
        '<button id="theme" type="button" aria-label="Dark mode">Dark mode <span aria-hidden="true">Off</span></button>',
      ].join(" "),
      path + " primary order",
    );
  }
  ensure(
    (await get("/").text()).includes('<h1 id="approach" tabindex="-1">'),
    "focusable approach heading",
  );
  const docker = expected.find((e) => e.id === "docker-sandboxes")!;
  const homepage = await get("/").text();
  ensure(
    homepage.match(/<h1\b/g)?.length === 1 &&
      homepage.includes('href="/posts/">Browse writing') &&
      homepage.includes('href="/lab/">Explore the Lab') &&
      homepage.includes(docker.route) &&
      !/a-year-of-building-with-ai|A Year of Building With AI|private design study|recommendation|prototype|engineering leader|Featured example|Decision record|How I approach platform engineering/i
        .test(homepage),
    "Empty public registry keeps discovery and withholds unapproved content",
  );
  const discovery = get("/llms.txt");
  ensure(
    discovery.headers.get("content-type") === "text/plain; charset=utf-8",
    "manifest MIME",
  );
  const raw = await discovery.text();
  const agents = await get("/agents/").text();
  const catalogs = [];
  for (const name of ["index", "topics", "projects"]) {
    const path = "/knowledge/" + name + ".json";
    ensure(
      raw.includes("https://dolfo.codes" + path) &&
        agents.includes('href="' + path + '"'),
      "missing catalog link",
    );
    const response = get(path);
    ensure(
      response.ok &&
        response.headers.get("content-type") === "application/json" &&
        response.headers.get("cache-control") === "no-store",
      path,
    );
    const doc = await response.json();
    ensure(doc.version === 1, path);
    catalogs.push(doc);
  }
  const [content, topics, projects] = catalogs;
  const topic = topics.topics.find((t: { id: string }) => t.id === "ai");
  const article = content.resources.find((r: { id: string }) =>
    topic.resourceIds.includes(r.id) && r.id === docker.id
  );
  ensure(
    article.canonical === docker.canonical &&
      article.author.id === docker.author &&
      article.publishedAt === docker.publishedAt,
    "topic lookup",
  );
  const source = await get(new URL(article.canonical).pathname).text();
  ensure(
    source.includes('rel="canonical" href="' + article.canonical + '"') &&
      source.includes("By " + article.author.name) &&
      source.includes('datetime="' + article.publishedAt + '"'),
    "citation",
  );
  ensure(
    content.resources.length === resources.length &&
      projects.projects.length ===
        resources.filter((e) => e.type === "project").length &&
      !/ai-retrospective|year-building-ai/i.test(
        raw + agents + JSON.stringify(catalogs),
      ) &&
      !/markdownUrl|knowledge\/content\//.test(JSON.stringify(catalogs)),
    "catalog disclosure",
  );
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
      about.includes("<h2>Selected writing</h2>") &&
      !/Published|Updated|datePublished|dateModified|min read/.test(about) &&
      about.includes('href="/projects/"') === hasProjects &&
      get("/projects/").status === (hasProjects ? 200 : 404),
    "About and conditional projects",
  );
  ensure(
    about.includes(
      '<p class="lead">I’m Rodolfo (Dolfo) Sanchez, a Software Engineering Manager.</p>',
    ) &&
      about.includes('<a href="https://github.com/dolfolife">GitHub</a>') &&
      about.includes(
        '<a href="https://www.linkedin.com/in/dolfolife">LinkedIn</a>',
      ) &&
      about.includes("<p>Email me at me@dolfo.codes.</p>") &&
      !about.includes("mailto:"),
    "Approved About identity and contact",
  );
  for (const article of expected) {
    ensure(
      (await get(article.route).text()).includes(
        '<p class="meta">By Dolfo · Published ',
      ),
      article.route,
    );
  }
  const writing = await get("/posts/").text();
  const starts = writing.split("<h2>Start here</h2>")[1].split("</ol>")[0];
  ensure(
    [...starts.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).join() ===
        [
          "delivery-modes",
          "workchoir-origin",
          "docker-sandboxes",
          "mentoring",
          "tdd",
        ].map((id) => expected.find((e) => e.id === id)!.route).join() &&
      starts.includes(docker.title) &&
      writing.includes('href="/posts/archive/"'),
    "Writing preserves curated starts and includes the featured title once",
  );
  ensure(
    source.includes('id="three-attempts-for-one-editorial-decision"') &&
      source.includes('id="the-handoff-im-designing"') &&
      source.includes("I want to make choosing a topic a separate action.") &&
      source.includes('datetime="2026-12-18"'),
    "Local decision locators and publication date",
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
      "/knowledge/content/docker-sandboxes.md",
      "/knowledge/content/workchoir.md",
      "/knowledge/content/ai-retrospective.md",
      "/knowledge/unknown.json",
      "/content/search.md",
      "/posts/a-year-of-building-with-ai/",
      "/public/index.html",
    ]
  ) ensure(get(path).status === 404, path);
  ensure(get("/posts").status === 308, "directory redirect");
});

Deno.test("private homepage replaces only the local index and leaves public artifacts clean", async () => {
  const entries = loadCollection();
  const clock = new Date("2026-12-23");
  const { files, manifest } = await generate(clock, entries);
  const original = files.get("/index.html");
  const report = await homepageInventory(entries, clock);
  const review = homepageReviewFiles(files, report, entries);
  const html = new TextDecoder().decode(review.get("/index.html"));
  ensure(
    html.includes("Private homepage proposal") && html.includes("Monara") &&
      html.includes("AI Hub House") && files.get("/index.html") === original &&
      review.size === files.size,
    "Separate review homepage",
  );
  for (const [, route] of html.matchAll(/href="(\/[^"]*)"/g)) {
    ensure(
      review.has(route.endsWith("/") ? route + "index.html" : route),
      route,
    );
  }
  for (
    const path of [
      "/index.xml",
      "/posts/index.xml",
      "/index.json",
      "/search/index.html",
    ]
  ) {
    ensure(files.has(path), path);
  }
  const privateCopy =
    /Private homepage proposal|I’m Dolfo, a software engineering manager|Monara|AI Hub House|aihub\.house|ai-hub-house/i;
  ensure(!privateCopy.test(JSON.stringify(manifest)), "Public manifest");
  for (const [path, bytes] of files) {
    if (path !== "/index.html") ensure(review.get(path) === bytes, path);
    if (/\.(html|xml|json|txt|md|js|css|svg)$/.test(path)) {
      ensure(!privateCopy.test(path + new TextDecoder().decode(bytes)), path);
    }
  }
});
