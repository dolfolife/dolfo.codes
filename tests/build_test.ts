import { featured } from "../src/content/types.ts";
import { escape } from "../src/render/html.ts";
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
    const shell = html.replace(/ aria-current="(page|location)"/g, "")
      .replace(/<svg.*?<\/svg>/, "<svg>");
    ensure(
      shell.includes(
        '<header><nav aria-label="Main"><a class="brand" href="/">Dolfo</a><a href="/posts/" aria-label="Dolfo Writes">Writes</a><a href="/projects/" aria-label="Dolfo Codes">Codes</a><a href="/about/" aria-label="Dolfo About">About</a><button id="theme" type="button" aria-label="Dark mode"><svg></button></nav></header>',
      ) &&
        shell.includes(
          '<footer><a href="mailto:me@dolfo.codes">Email</a><a href="https://github.com/dolfolife">GitHub</a><a href="https://www.linkedin.com/in/dolfolife">LinkedIn</a><a href="/search/">Search</a><a href="/posts/index.xml">RSS</a><a href="/agents/">For Agents</a></footer>',
        ),
      path + " header and footer",
    );
  }
  for (const [path, bytes] of files) {
    if (!path.endsWith(".html")) continue;
    ensure(
      !/Ask about this evidence|#approach|Approach and evidence|Decision record|data-revision=/
        .test(new TextDecoder().decode(bytes)),
      "Evidence feature in " + path,
    );
  }
  for (const [path, bytes] of files) {
    if (!/\.(html|xml|txt)$/.test(path)) continue;
    const text = new TextDecoder().decode(bytes);
    ensure(
      !/Rodolfo \/ Dolfo|>R\.<|· dolfo\.codes|on dolfo\.codes</.test(text),
      "Old name in " + path,
    );
  }
  for (
    const [path, title] of [
      ["/posts/", "Dolfo Writes"],
      ["/projects/", "Dolfo Codes"],
      ["/about/", "Dolfo About"],
      ["/search/", "Search · Dolfo"],
      ["/posts/introducing-workchoir/", "Why I built WorkChoir · Dolfo"],
      ["/index.xml", "Dolfo Writes"],
      ["/posts/index.xml", "Dolfo Writes"],
      ["/tags/docker/index.xml", "Docker · Dolfo"],
    ]
  ) {
    ensure(
      (await get(path).text()).includes(`<title>${title}</title>`),
      "Title of " + path,
    );
  }
  const directory = await get("/llms.txt").text();
  ensure(
    directory.startsWith("# Dolfo\n") &&
      ["[Dolfo Writes](", "[Dolfo Codes](", "[Dolfo About]("].every((name) =>
        directory.includes(name)
      ),
    "Names for agents",
  );
  const homepage = await get("/").text();
  const words = homepage.split("<main")[1].split("</main>")[0]
    .replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
  const intro =
    "I’m Dolfo, a software engineering manager. I write about leading teams and building with AI, including the parts that don’t go to plan.";
  ensure(
    words.includes(
      "I lead software teams, and I still build. " + intro +
        " Read Dolfo Writes Explore Dolfo Codes Get in touch",
    ) &&
      words.trim().endsWith(
        "Get in touch Email me at me@dolfo.codes, or find me on GitHub and LinkedIn. More about me in Dolfo About.",
      ),
    "Approved homepage copy",
  );
  for (
    const markup of [
      "<title>Dolfo · Software engineering manager who still builds</title>",
      `<meta name="description" content="${intro}">`,
      '<a class="primary" href="/posts/">Read Dolfo Writes</a>',
      '<a href="/projects/">Explore Dolfo Codes</a>',
      '<a href="#contact">Get in touch</a>',
      '<a href="mailto:me@dolfo.codes">me@dolfo.codes</a>',
      '<a href="https://github.com/dolfolife">GitHub</a>',
      '<a href="https://www.linkedin.com/in/dolfolife">LinkedIn</a>',
      '<a href="/about/">Dolfo About</a>',
      'href="/lab/">Explore the Lab',
    ]
  ) ensure(homepage.includes(markup), "Homepage " + markup);
  const docker = expected.find((e) => e.id === "docker-sandboxes")!;
  ensure(homepage.includes(docker.route), "Homepage writing");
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
    about.includes('aria-label="Dolfo About" aria-current="page"') &&
      about.includes(docker.route) &&
      about.includes("<h2>Selected writing</h2>") &&
      !/Published|Updated|datePublished|dateModified|min read/.test(about) &&
      about.includes('href="/projects/"') === hasProjects &&
      get("/projects/").status === (hasProjects ? 200 : 404),
    "About and conditional projects",
  );
  const profile = about.split("<main")[1].split("</main>")[0];
  ensure(
    profile.includes(
      '<p class="lead">I’m Rodolfo (Dolfo) Sanchez, a Software Engineering Manager.</p>',
    ) &&
      profile.includes('<a href="https://github.com/dolfolife">GitHub</a>') &&
      profile.includes(
        '<a href="https://www.linkedin.com/in/dolfolife">LinkedIn</a>',
      ) &&
      profile.includes("<p>Email me at me@dolfo.codes.</p>") &&
      !profile.includes("mailto:"),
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
  const groups = writing.split("<section>").slice(1).map((section) => ({
    title: section.match(/<h2>(.*?)<\/h2>/)![1],
    ids: [...section.matchAll(/<h3><a href="([^"]+)"/g)].map((m) =>
      expected.find((e) => e.route === m[1])!.id
    ),
    featured: [
      ...section.matchAll(
        /<h3><a href="([^"]+)"(?:(?!<h3>).)*<strong>Featured/g,
      ),
    ]
      .map((m) => expected.find((e) => e.route === m[1])!.id),
  }));
  ensure(
    JSON.stringify(groups) === JSON.stringify([
      {
        title: "Leading teams",
        ids: [
          "delivery-modes",
          "hiring",
          "delegation",
          "mentoring",
          "weakness",
          "cohesion",
        ],
        featured: ["delivery-modes", "mentoring"],
      },
      {
        title: "Building",
        ids: ["workchoir-origin", "docker-sandboxes", "tdd"],
        featured: ["workchoir-origin", "docker-sandboxes"],
      },
    ]),
    "Groups " + JSON.stringify(groups),
  );
  ensure(
    featured.join() ===
      "delivery-modes,workchoir-origin,mentoring,docker-sandboxes",
    "Featured order",
  );
  ensure(
    writing.includes(
      '<meta name="description" content="Articles about leading teams and making software, including with AI.">',
    ) &&
      writing.includes('<h1 class="name">Dolfo <b>Writes</b></h1>') &&
      writing.includes(
        '<time datetime="2026-01-29T16:19:43+01:00">January 29, 2026</time>',
      ) &&
      expected.every((e) => writing.includes(`<p>${escape(e.summary!)}</p>`)),
    "Dolfo Writes title, description, dates and summaries",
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

Deno.test("private projects stay out of every public artifact", async () => {
  const { files, manifest } = await generate(new Date("2026-12-23"));
  const privateCopy = /Monara|AI Hub House|aihub\.house|ai-hub-house/i;
  ensure(!privateCopy.test(JSON.stringify(manifest)), "Public manifest");
  for (const [path, bytes] of files) {
    if (/\.(html|xml|json|txt|md|js|css|svg)$/.test(path)) {
      ensure(!privateCopy.test(path + new TextDecoder().decode(bytes)), path);
    }
  }
});
