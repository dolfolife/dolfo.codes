import { redirects } from "../src/content/routes.ts";
import { rank } from "../assets/search.js";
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
      '<p class="status">Archived</p>',
      '"dateModified":"2026-02-02"',
      ">Repository</a>",
      "<h2>Related work</h2>",
      "a=1&amp;b=2",
      experiment.route,
    ]
  ) {
    ensure(html(work.route).includes(label), label);
  }
  ensure(
    !/Repository|Documentation|Related|class="primary"/.test(
      html(minimal.route),
    ),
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
      !html("/").includes(experiment.route),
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
    manifest.resources.length === 6 &&
      index.map((row: { type: string }) => row.type).join() ===
        "article,project,project,playbook,experiment" &&
      [...html("/search/").matchAll(/<h2><a href="([^"]+)"/g)].map((m) =>
          "https://dolfo.codes" + m[1]
        ).join() ===
        index.map((row: { permalink: string }) => row.permalink).join(),
    "index lists articles, projects and Lab entries, without pages",
  );
  for (const entry of [work, experiment, guide]) {
    const hits = rank(index, entry.title);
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
        `<p><a class="primary" href="https://example.org/?a=1&amp;b=2">${label}</a></p>`,
      ) &&
        html("/projects/").includes(
          `<p><a class="action" href="https://example.org/?a=1&amp;b=2">${label}</a></p>`,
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
  const detail = html(work.route).split('<article class="project">')[1].split(
    "</article>",
  )[0];
  ensure(
    detail.split("Unicycle &amp; &lt;sample&gt;").length === 2 &&
      !/min(ute)? read|<section|Repository|Documentation/.test(detail),
    detail,
  );
  ensure(
    detail.includes(
      '<a class="primary" href="https://example.org/?a=1&amp;b=2">Website</a>',
    ),
    "Website link",
  );
  const index = JSON.parse(read("/index.json"));
  const hits = rank(index, "unicycle");
  ensure(
    hits.length === 1 && index[hits[0].index].permalink === work.canonical &&
      index[hits[0].index].content === summary,
    "Missing summary in search",
  );
});

Deno.test("Home shows featured articles and up to three projects, and About lists neither", async () => {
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
          home.indexOf(mentoring.route) &&
        home.indexOf("/posts/workchoir-origin/") <
          home.indexOf(mentoring.route) &&
        !home.includes("/posts/weakness/") &&
        !/<time|>Featured</.test(home),
      "Featured articles in order, without dates",
    );
    const about = html("/about/");
    ensure(
      home.split('<h2 class="name"><span>Dolfo </span><b>').length ===
          (count ? 3 : 2) &&
        home.includes(">All of Dolfo Codes</a>") === (count > 0) &&
        home.split('<p class="status">').length - 1 === Math.min(count, 3) &&
        !about.includes(mentoring.route) &&
        about.includes(">Explore Dolfo Codes</a>") === (count > 0),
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
        const occurrences =
          index < count && path !== "/about/" && (path !== "/" || index < 3)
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

// The approved copy, status, main link and related articles for each project.
const approved = [
  {
    id: "workchoir",
    title: "WorkChoir",
    status: "Early pre-release",
    summary:
      "WorkChoir keeps a record of what people and agents are trying to finish, who gets to decide and what evidence they have so far.",
    link: ["https://github.com/WorkChoir/workchoir", "GitHub repository"],
    text: [
      "I used to work on integrations that took ten stages, and engineering owned three of them. The board said <em>Doing</em> while a contract waited for a signature. Then I gave some of the work to AI agents, and it got even harder to see who had the next decision.",
      'WorkChoir runs on your own computer, for one person. You define what it takes to finish a piece of work, and it keeps the decisions and the evidence together. You can finish <a href="https://workchoir.github.io/workchoir/">the tutorial</a> without an account or an AI model.',
      'It’s experimental, and parts of it will still change. If you try it, <a href="https://github.com/WorkChoir/workchoir/issues/new/choose">open an issue</a> and tell me what happens after engineering says it’s done.',
    ],
    related: [
      "/posts/introducing-workchoir/",
      "/posts/building-my-personal-agentic-platform-with-docker-sandboxes/",
    ],
  },
  {
    id: "monara",
    title: "Monara",
    status: "Private beta",
    summary:
      "Monara helps a group plan a trip together. Everyone sees the same day-by-day plan and can vote on changes.",
    link: ["https://dev.monara.live/", "Join the waitlist"],
    text: [
      "Planning a trip with other people gets messy. The plan ends up spread across chats and links, one person does most of the work, and changes get missed.",
      "Monara is a web app where a group shares one day-by-day plan, in the destination’s local time. When a change is up for discussion, everyone can vote. The trip’s owner decides and says why. It’s free during the beta.",
      "Adding bookings by email, local weather and tips, and a live review that checks your plan against what’s happening and suggests changes. Nothing changes without your approval.",
    ],
    related: [],
  },
  {
    id: "ai-hub-house",
    title: "AI Hub House",
    status: "In development",
    summary:
      "AI Hub House is a team of AI experts that helps a household run its home and its life.",
    link: ["https://www.aihub.house/", "Website"],
    text: [
      "Running a home is work, and a lot of it falls on one busy person. I want something that takes work off them instead of giving them another list to manage.",
      "It isn’t open to the public yet. The first expert looks after the kitchen. It suggests dinners from the household’s own recipes and keeps the shopping list and pantry up to date. The expert proposes, an adult decides, and every change can be undone.",
      "Experts for home upkeep, school and life skills.",
    ],
    related: [],
  },
];

// All three projects public, with and without the AI Hub House website. Its link
// was left out at launch because the website did not work.
function launched(website = true) {
  return loadCollection().map((e) => {
    if (e.type !== "project") return e;
    const project: Entry = { ...e, publishedAt: "2026-12-19" };
    if (e.id === "ai-hub-house") {
      if (website) project.website = "https://www.aihub.house/";
      else delete project.website;
    }
    return project;
  });
}

Deno.test("Dolfo Codes and the project pages show the approved copy, order and links", async () => {
  for (const website of [true, false]) {
    const { files } = await generate(clock, launched(website));
    const html = (route: string) =>
      new TextDecoder().decode(files.get(route + "index.html"));
    const home = html("/");
    const codes = html("/projects/");
    ensure(
      codes.includes("<title>Dolfo Codes</title>") &&
        codes.includes('<h1 class="name">Dolfo <b>Codes</b></h1>') &&
        codes.includes(
          '<meta name="description" content="What I’m building: WorkChoir, Monara and AI Hub House, and where each one stands.">',
        ),
      "Dolfo Codes title and description",
    );
    let from = 0;
    for (
      const { id, title, status, summary, link, text, related } of approved
    ) {
      const route = `/projects/${id}/`;
      const linked = website || id !== "ai-hub-house";
      const action = (style: string) =>
        linked
          ? `<p><a class="${style}" href="${link[0]}">${link[1]}</a></p>`
          : "";
      const row =
        `<section class="row"><div><h2><a href="${route}">${title}</a></h2><p class="status">${status}</p></div><div><p>${summary}</p>${
          action("action")
        }</div></section>`;
      const at = codes.indexOf(row, from);
      ensure(at >= from, title + " is missing or out of order");
      from = at + row.length;

      const page = html(route);
      ensure(
        page.includes(`<title>${title} · Dolfo</title>`) &&
          page.includes(`<meta name="description" content="${summary}">`) &&
          page.includes(
            `<h1>${title}</h1><p class="status">${status}</p><p class="lead">${summary}</p>`,
          ) &&
          page.includes(action("primary")) &&
          page.split('class="primary"').length - 1 === (linked ? 1 : 0),
        title + " header",
      );
      const rows = [
        ...page.matchAll(
          /<section class="row"><h2 id="[^"]+">(.*?)<\/h2><div class="prose">\s*<p>([\s\S]*?)<\/p>\s*<\/div><\/section>/g,
        ),
      ];
      ensure(
        rows.map((m) => m[1]).join() ===
            "Why I’m building it,What it does today,What’s next" &&
          rows.every((m, i) => m[2] === text[i]),
        title + " copy",
      );
      ensure(
        home.includes(
          `<li><h3><a href="${route}">${title}</a></h3><p class="status">${status}</p><p>${summary}</p>${
            action("action")
          }</li>`,
        ),
        title + " on the homepage",
      );
      const end = page.split('<aside class="more"><h2>Related articles</h2>');
      ensure(
        end.length === (related.length ? 2 : 1) &&
          (!related.length ||
            [...end[1].split("</aside>")[0].matchAll(/href="([^"]+)"/g)]
                .map((m) => m[1]).join() === related.join()),
        title + " related articles",
      );
      ensure(
        !/On this page|Related work|Read Markdown|>Documentation</.test(page),
        title + " leftovers",
      );
    }
  }
});

Deno.test("Dolfo Codes never names a private project", async () => {
  const { files } = await generate(clock);
  const codes = new TextDecoder().decode(files.get("/projects/index.html"));
  const hidden = loadCollection().filter((e) =>
    e.type === "project" && e.status !== "published"
  );
  ensure(hidden.every((e) => !codes.includes(e.title)), "Private project");
  if (hidden.length === 2) {
    ensure(
      codes.includes(
        'content="What I’m building: WorkChoir, and where it stands."',
      ),
      "Description with one project",
    );
  }
});

Deno.test("approved product records hold only the approved fields", () => {
  const entries = loadCollection();
  for (
    const [id, lifecycle, website, purpose] of [
      ["monara", "private-beta", "https://dev.monara.live/", "waitlist"],
      ["ai-hub-house", "in-development", "https://www.aihub.house/", undefined],
    ] as const
  ) {
    const entry = entries.find((e) => e.id === id);
    ensure(
      entry?.type === "project" && entry.slug === id &&
        entry.lifecycle === lifecycle &&
        (entry.website === website ||
          id === "ai-hub-house" && !entry.website) &&
        entry.websitePurpose === purpose &&
        !entry.repository && !entry.documentation &&
        !entry.topics.length && !entry.related && !entry.references &&
        !entry.projects && !entry.tags && !entry.cover &&
        !entry.markdownApproved,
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
