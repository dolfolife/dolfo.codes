import { redirects } from "../src/content/routes.ts";
import { rank, readState } from "../assets/search.js";
import { generate } from "../src/build.ts";
import { loadCollection, parseLiveSource } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import type { Entry } from "../src/content/types.ts";

const clock = new Date("2026-12-22");
const base = loadCollection().filter((e) =>
  ["search", "weakness"].includes(e.id)
);
function example(
  type: Entry["type"],
  id: string,
  fields: Record<string, unknown> = {},
  body = "Example body",
) {
  const metadata = {
    version: 1,
    type,
    id,
    slug: id,
    title: id,
    author: "dolfo",
    language: "en",
    topics: ["quality"],
    status: "published",
    visibility: "public",
    markdownApproved: false,
    publishedAt: type === "page" ? undefined : "2026-01-01",
    lifecycle: type === "project" ? "archived" : undefined,
    group: type === "article" ? "building" : undefined,
    ...fields,
  };
  return parseLiveSource(
    "example.md",
    "---\n" + JSON.stringify(metadata) + "\n---\n" + body,
  );
}

async function render(entries: Entry[]) {
  const { files, manifest } = await generate(clock, [...base, ...entries]);
  const read = (path: string) => new TextDecoder().decode(files.get(path));
  const html = (route: string) => {
    const value = read(route + "index.html");
    ensure(value, "Missing " + route);
    return value;
  };
  return { files, manifest, html, read };
}

const drafts = (["project", "experiment", "playbook", "page"] as const).map(
  (type) =>
    example(type, "hidden-" + type, {
      status: "draft",
      visibility: "private",
      topics: ["ai"],
    }, "PRIVATE_BODY"),
);

Deno.test("private portfolio entries create no hubs, links, search hits or manifest data", async () => {
  const { files, manifest, html, read } = await render(drafts);
  ensure(
    !files.has("/projects/index.html") && !files.has("/lab/index.html") &&
      redirects(files).get("/lab/") === "/posts/",
    "empty hub",
  );
  ensure(
    html("/").includes(
      '<a href="/posts/" aria-label="Dolfo Writes">Writes</a><button',
    ),
    "eligible section links",
  );
  ensure(!/href="\/(projects|lab|about)\//.test(html("/")), "empty navigation");
  ensure(
    !/PRIVATE_BODY|hidden-(project|experiment|playbook|page)/.test(
      JSON.stringify(manifest) +
        [...files.keys()].map((p) => p + read(p)).join(""),
    ),
    "private leak",
  );
});

Deno.test("mixed resources use shared topics, optional metadata and reciprocal links", async () => {
  const work = example("project", "sample", {
    repository: "https://example.org/code?a=1&b=2",
    documentation: "https://example.org/docs",
    updatedAt: "2026-02-02",
    cover: { image: "/images/workchoir/library.png", alt: "Sample cover" },
  });
  const experiment = example("experiment", "trial", {
    projects: [work.id],
    limitations: "Small <sample>",
    topics: [],
  });
  const guide = example(
    "playbook",
    "guide",
    { related: [experiment.id] },
    "[More](/posts/) and [projects](/projects/)",
  );
  const page = example("page", "about", {}, "[Lab](/lab/)");
  const minimal = example("project", "second", { lifecycle: "idea" });
  const { files, html, manifest, read } = await render([
    ...drafts,
    work,
    experiment,
    guide,
    page,
    minimal,
  ]);
  ensure(
    files.has("/images/workchoir/library.png") &&
      html(work.route).includes('alt="Sample cover"'),
    "cover",
  );
  for (
    const label of [
      "Project status · archived",
      "2026-02-02",
      "Repository",
      "Documentation",
      "a=1&amp;b=2",
      experiment.route,
    ]
  ) {
    ensure(html(work.route).includes(label), label);
  }
  ensure(
    !/Repository|Documentation|Updated|Contribute/.test(html(minimal.route)),
    "invented project fields",
  );
  ensure(
    html(experiment.route).includes("Small &lt;sample&gt;") &&
      html(experiment.route).includes(work.route) &&
      html(experiment.route).includes(guide.route),
    "relationships and limitations",
  );
  ensure(
    html(guide.route).includes("Playbook") &&
      html(guide.route).includes(experiment.route),
    "playbook",
  );
  ensure(!/Published|Updated|Invalid Date/.test(html(page.route)), "undated");
  ensure(
    html("/").includes(
      'Writes</a><a href="/projects/" aria-label="Dolfo Codes">Codes</a><a href="/about/" aria-label="Dolfo About">About</a><button',
    ) &&
      html("/projects/").includes(work.route) &&
      html("/").includes(work.route) &&
      html("/").includes(experiment.route),
    "selections",
  );
  ensure(
    !redirects(files).has("/lab/") && html("/lab/").includes(guide.route) &&
      html("/lab/").includes(experiment.route) &&
      html(guide.route).includes('<a href="/lab/">Lab</a>') &&
      html(work.route).includes(
        'aria-label="Dolfo Codes" aria-current="location"',
      ),
    "lab sections",
  );
  const { topics } = JSON.parse(read("/knowledge/topics.json"));
  const quality = topics.find((t: { id: string }) => t.id === "quality");
  ensure(
    quality.resourceIds.includes(work.id) &&
      quality.resourceIds.includes(guide.id) &&
      !quality.resourceIds.includes(experiment.id),
    "topics",
  );
  const index = JSON.parse(read("/index.json"));
  ensure(
    manifest.resources.length === 6 && index.length === 6 &&
      manifest.resources.every((e, i) =>
        index[i].type === e.type && index[i].language === e.language &&
        index[i].permalink === "https://dolfo.codes" + e.route
      ),
    "index",
  );
  for (const entry of [work, experiment, guide, page]) {
    const hits = rank(
      index,
      readState(new URLSearchParams({ q: entry.title, type: entry.type })),
    );
    ensure(
      hits.length && index[hits[0].index].permalink === entry.canonical,
      entry.title,
    );
  }
  ensure(!html("/posts/").includes(work.route), "articles only");
});

Deno.test("reject private destinations and conflicting output routes", async () => {
  for (
    const [entry, message] of [
      [() => example("project", "empty", {}, "  "), "Empty project"],
      [
        () => example("article", "empty", { summary: "Intro" }, ""),
        "Empty article",
      ],
      [() => example("page", "projects"), "Reserved route"],
      [() => example("experiment", "playbooks"), "Reserved route"],
      [() => example("page", "other", { slug: "search" }), "Duplicate route"],
      [
        () => example("playbook", "bad", { projects: ["hidden-project"] }),
        "Invalid project",
      ],
      [
        () =>
          example("project", "bad", {}, "[private](/lab/hidden-experiment/)"),
        "Unknown internal link",
      ],
      [
        () => example("page", "bad", {}, "[empty](/projects/)"),
        "Unknown internal link",
      ],
    ] as const
  ) {
    try {
      await render([...drafts, entry()]);
    } catch (error) {
      ensure(String(error).includes(message), String(error));
      continue;
    }
    throw Error("Expected " + message);
  }
});

Deno.test("website purpose alone selects the native project link label", async () => {
  const website = "https://example.org/?a=1&b=2";
  const ordinary = example("project", "ordinary", {
    lifecycle: "beta",
    website,
  });
  const waitlist = example("project", "waiting", {
    lifecycle: "in-development",
    website,
    websitePurpose: "waitlist",
  });
  const { html } = await render([ordinary, waitlist]);
  for (
    const [project, label] of [[ordinary, "Website"], [
      waitlist,
      "Join the waitlist",
    ]] as const
  ) {
    ensure(
      html(project.route).includes(
        `<p class="artifacts"><a href="https://example.org/?a=1&amp;b=2">${label}</a></p>`,
      ),
      project.id,
    );
  }
});

Deno.test("summary-only projects have one visible description and searchable text", async () => {
  const summary = "Unicycle & <sample>";
  const work = example("project", "minimal", {
    lifecycle: "private-beta",
    summary,
    website: "https://example.org/?a=1&b=2",
  }, "  ");
  const { html, read } = await render([work]);
  const detail = html(work.route).split("<article>")[1].split("</article>")[0];
  ensure(
    detail.split("Unicycle &amp; &lt;sample&gt;").length === 2 &&
      !/min read|class="prose"|Repository|Documentation/.test(detail),
    detail,
  );
  ensure(
    detail.includes('<a href="https://example.org/?a=1&amp;b=2">Website</a>'),
    "Website link",
  );
  const index = JSON.parse(read("/index.json"));
  const hits = rank(index, readState(new URLSearchParams({ q: "unicycle" })));
  ensure(
    hits.length === 1 && index[hits[0].index].permalink === work.canonical &&
      index[hits[0].index].content === summary,
    "Missing summary in search",
  );
});

Deno.test("Home selects three projects and About lists every eligible project alongside writing", async () => {
  const mentoring = example("article", "mentoring");
  const pages = [
    example("page", "about", { topics: [] }),
    mentoring,
    example("article", "workchoir-origin"),
  ];
  const projects = ["a", "b", "c", "d"].map((id) =>
    example("project", "sample-" + id, { summary: "Description for " + id }, "")
  );
  const withheld = example("project", "scheduled", {
    publishedAt: "2027-01-01",
    summary: "Future description",
  });
  for (const count of [0, 1, 3, 4]) {
    const { html, files } = await render([
      ...pages,
      ...drafts,
      withheld,
      ...projects.slice(0, count),
    ]);
    ensure(files.has("/projects/index.html") === (count > 0), "Projects route");
    const home = html("/");
    ensure(
      home.indexOf("Read Dolfo Writes") > 0 &&
        home.indexOf("Read Dolfo Writes") <
          home.indexOf(count ? "Selected projects" : "Building in public") &&
        home.includes("<h2>Recent writing</h2>"),
      "Lists follow the introduction",
    );
    const about = html("/about/");
    ensure(
      home.includes("<h2>Building in public</h2>") === !count &&
        home.includes("<h2>Selected projects</h2>") === (count > 0) &&
        about.includes("<h2>Projects</h2>") === (count > 0) &&
        about.includes("<h2>Selected writing</h2>") &&
        about.includes(mentoring.route),
      "Portfolio sections",
    );
    for (
      const path of count ? ["/", "/about/", "/projects/"] : ["/", "/about/"]
    ) {
      const page = html(path);
      ensure(
        page.includes('href="/projects/"') === (count > 0) &&
          !/hidden-project|scheduled|Future description|PRIVATE_BODY/.test(
            page,
          ),
        path,
      );
      projects.forEach((project, index) => {
        const occurrences = index < count && (path !== "/" || index < 3)
          ? 1
          : 0;
        ensure(
          page.split(project.summary!).length - 1 === occurrences &&
            page.split('href="' + project.route + '"').length - 1 ===
              occurrences,
          path + project.id,
        );
      });
    }
  }
});

Deno.test("WorkChoir presents approved facts, links and contribution routes", async () => {
  const { files } = await generate(clock);
  const html = (route: string) =>
    new TextDecoder().decode(files.get(route + "index.html"));
  const summary =
    "WorkChoir keeps a record of what people and agents are trying to finish, who gets to decide and what evidence they have so far.";
  const route = "/projects/workchoir/";
  for (const path of ["/", "/about/", "/projects/"]) {
    ensure(
      html(path).includes(summary) &&
        html(path).includes('href="' + route + '"'),
      path,
    );
  }
  const page = html(route);
  for (
    const fact of [
      '<p class="lead">' + summary + "</p>",
      "Project status · early pre-release",
      'Published <time datetime="2026-12-19">',
      "WorkChoir 0.1.0 is intended for local use by a single owner",
      "There is no tagged release",
      "public repository uses the Apache-2.0 license",
      'href="https://github.com/WorkChoir/workchoir">Repository',
      'href="https://workchoir.github.io/workchoir/">Documentation',
      'href="https://github.com/WorkChoir/workchoir/issues/new/choose"',
      "follow CONTRIBUTING.md and target <code>main</code>",
      "For security reports, follow SECURITY.md",
      'href="/posts/introducing-workchoir/">Why I built WorkChoir',
    ]
  ) ensure(page.includes(fact), fact);
  ensure(
    !/Updated|dateModified|Read Markdown/.test(page),
    "Unapproved project metadata",
  );
});

Deno.test("approved product records contain only the supplied descriptions and website", () => {
  const entries = loadCollection();
  for (
    const [id, title, summary, lifecycle, website, purpose] of [
      [
        "monara",
        "Monara",
        "Monara is a travel companion that helps people plan a trip and then adapts the plan live to weather, closures and delays, proposing better options and letting the traveler decide. Monara is in beta. You can join the waitlist.",
        "beta",
        "https://dev.monara.live/",
        "waitlist",
      ],
      [
        "ai-hub-house",
        "AI Hub House",
        "AI Hub House is a team of AI experts that helps a household run its home and its life. It is in development.",
        "in-development",
        "https://www.aihub.house/",
        undefined,
      ],
    ] as const
  ) {
    const entry = entries.find((e) => e.id === id);
    ensure(
      entry?.type === "project" && entry.slug === id && entry.title === title &&
        entry.summary === summary && !entry.body.trim() &&
        entry.lifecycle === lifecycle &&
        entry.website === website && entry.websitePurpose === purpose &&
        !entry.repository &&
        !entry.documentation &&
        !entry.topics.length && !entry.related && !entry.references &&
        !entry.projects &&
        !entry.tags && !entry.cover && !entry.markdownApproved,
      id,
    );
  }
});

Deno.test("independent publication boundaries gate all project outputs", async () => {
  const first = example("project", "first-sample", {
    publishedAt: "2027-01-01",
  });
  const second = example("project", "second-sample", {
    publishedAt: "2027-01-03T08:30:00Z",
  });
  const hidden = example("project", "private-sample", {
    status: "draft",
    visibility: "private",
    publishedAt: "2026-01-01",
  });
  const products = [first, second, hidden];
  for (
    const [timestamp, count] of [
      ["2026-12-31T23:59:59.999Z", 0],
      ["2027-01-01T00:00:00Z", 1],
      ["2027-01-03T08:29:59.999Z", 1],
      ["2027-01-03T08:30:00Z", 2],
    ] as const
  ) {
    const { files, manifest } = await generate(new Date(timestamp), [
      ...base,
      ...products,
    ]);
    const read = (path: string) => {
      const bytes = files.get(path);
      ensure(bytes, path);
      return new TextDecoder().decode(bytes);
    };
    const catalog = JSON.parse(read("/knowledge/index.json")).resources;
    const projects = JSON.parse(read("/knowledge/projects.json")).projects;
    const index = JSON.parse(read("/index.json"));
    const sitemap = read("/sitemap.xml");
    products.forEach((product, i) => {
      const visible = i < count;
      const matches = (item: { id: string }) => item.id === product.id;
      ensure(
        files.has(product.route + "index.html") === visible &&
          manifest.resources.some(matches) === visible &&
          catalog.some(matches) === visible &&
          projects.some(matches) === visible &&
          index.some((row: { permalink: string }) =>
              row.permalink === product.canonical
            ) === visible &&
          read("/search/index.html").includes(product.route) === visible &&
          sitemap.includes("<loc>" + product.canonical + "</loc>") === visible,
        product.id + " at " + timestamp,
      );
    });
  }
});
