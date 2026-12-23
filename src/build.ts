import { mirror, mirrorPath } from "./knowledge/markdown.ts";
import { catalogs } from "./knowledge/catalog.ts";
import { agents, discovery } from "./knowledge/discovery.ts";
import { loadCollection } from "./content/collection.ts";
import { resolveEvidence } from "./content/evidence.ts";
import { selectPreview, selectPublic } from "./content/eligibility.ts";
import {
  type EvidenceRegistry,
  isSummaryOnlyProject,
} from "./content/types.ts";
import { ensure } from "./content/validate.ts";
import { markdown } from "./render/markdown.ts";
import { hubs, topicIndex, topicPage } from "./render/topics.ts";
import { archive, home, resource, writing } from "./render/pages.ts";
import { search } from "./render/search.ts";
import { searchRecord } from "./render/search_index.ts";
import { generatedRoutes, inLab } from "./content/routes.ts";
import { connections } from "./render/reading.ts";
import { createLayout } from "./render/layout.ts";
import { projects } from "./render/projects.ts";
import { lab } from "./render/lab.ts";
import { compatibility, type RobotsPolicy } from "./render/compatibility.ts";
import { sitemap } from "./render/feeds.ts";

export async function generate(
  clock: Date,
  entries = loadCollection(),
  robots?: RobotsPolicy,
  registry?: EvidenceRegistry,
) {
  return render(
    await selectPublic(entries, clock),
    robots,
    undefined,
    registry,
  );
}

export async function draftPreview(
  clock: Date,
  id: string,
  entries = loadCollection(),
) {
  const selection = await selectPreview(entries, clock, id);
  return (await render(selection.published, undefined, selection)).files;
}

async function render(
  published: Awaited<ReturnType<typeof selectPublic>>,
  robots?: RobotsPolicy,
  local?: Awaited<ReturnType<typeof selectPreview>>,
  registry?: EvidenceRegistry,
) {
  const evidence = await resolveEvidence(published, registry);
  const records = local?.records ?? published.records;
  const assets = local ? [...local.media.keys()] : published.assets;
  const page = records.find((e) => e.route === "/search/");
  const editorial = records.filter((e) => e !== page);
  const posts = editorial.filter((e) => e.type === "article");
  ensure(
    page?.type === "page" && page.id === "search" && posts.length,
    "Missing search or articles",
  );
  ensure(
    !page.translationOf && !page.topics.length && !connections(page).length &&
      editorial.every((e) =>
        e.translationOf !== page.id && !connections(e).includes(page.id)
      ),
    "Search is a utility page",
  );
  const work = editorial.filter((e) => e.type === "project");
  const practical = editorial.filter(inLab);
  const generated = [...generatedRoutes(editorial)];
  const routes = new Set([...generated, ...records.map((e) => e.route)]);
  const base = createLayout(routes);
  const layout: typeof base = (...args) => {
    const html = base(...args);
    return local
      ? html.replace(
        '<main id="site:main" tabindex="-1">',
        `$&<p><strong>Private local preview</strong> · <a href="${local.draft.route}">View draft</a></p>`,
      )
      : html;
  };
  const files = new Map<string, Uint8Array>();
  function write(path: string, value: string | Uint8Array) {
    ensure(!files.has(path), "Duplicate output " + path);
    files.set(
      path,
      typeof value === "string" ? new TextEncoder().encode(value) : value,
    );
  }
  const publicEditorial = local
    ? published.records.filter((e) => e !== page)
    : editorial;
  const publicRoutes = local
    ? new Set([
      ...generatedRoutes(publicEditorial),
      ...published.records.map((e) => e.route),
    ])
    : routes;
  const legacy = compatibility(
    layout,
    publicEditorial.filter((e) => e.type === "article"),
    robots,
  );
  legacy.set(
    "/sitemap.xml",
    sitemap(publicRoutes, publicEditorial),
  );
  for (const [path, value] of legacy) write(path, value);
  const presentation = [
    "/assets/site.css",
    "/assets/reading.js",
    "/assets/search.js",
    "/assets/theme.js",
  ];
  for (const path of presentation) {
    ensure(Deno.lstatSync(path.slice(1)).isFile, "Invalid presentation asset");
    write(path, Deno.readFileSync(path.slice(1)));
  }
  write("/posts/archive/index.html", archive(layout, posts));
  const groups = hubs(editorial);
  const mirrors = editorial.flatMap((e) => mirrorPath(e) ?? []);
  const knowledge = catalogs(editorial, groups);
  for (const [path, data] of Object.entries(knowledge)) {
    write(path, JSON.stringify(data) + "\n");
  }
  write("/llms.txt", discovery(publicRoutes, mirrors.length > 0));
  write("/agents/index.html", agents(layout, mirrors.length > 0, evidence));
  write("/topics/index.html", topicIndex(layout, groups));
  for (const group of groups) {
    write(group.route + "index.html", topicPage(layout, group));
  }
  if (work.length) write("/projects/index.html", projects(layout, work));
  if (practical.length) write("/lab/index.html", lab(layout, practical));
  write("/index.html", home(layout, posts, work, practical, evidence));
  write("/posts/index.html", writing(layout, posts));
  write("/search/index.html", search(layout, page, editorial));
  const index = [];
  for (const entry of editorial) {
    let rendered;
    if (isSummaryOnlyProject(entry)) {
      ensure(
        entry.summary && entry.summary.trim(),
        "Empty project " + entry.id,
      );
      rendered = {
        html: "",
        content: entry.summary,
        headings: [],
        hasCode: false,
      };
    } else {
      rendered = await markdown(entry.id, entry.body, assets);
    }
    write(
      entry.route + "index.html",
      resource(layout, entry, rendered, editorial),
    );
    const path = mirrorPath(entry);
    if (path) write(path, await mirror(entry));
    index.push(searchRecord(entry, rendered.content));
  }
  write("/index.json", JSON.stringify(index) + "\n");
  for (const asset of assets) {
    write(
      asset,
      local?.media.get(asset) ?? Deno.readFileSync("static" + asset),
    );
  }
  const resources = editorial.map((e) => ({
    id: e.id,
    markdownApproved: e.markdownApproved,
    references: e.references,
    type: e.type,
    title: e.title,
    language: e.language,
    route: e.route,
    topics: e.topics,
    tags: e.tags ?? [],
    publishedAt: e.publishedAt,
    updatedAt: e.updatedAt,
    author: e.author,
    summary: e.summary,
    translationOf: e.translationOf,
    projects: e.projects ?? [],
    related: e.related ?? [],
    summaryOnly: isSummaryOnlyProject(e) || undefined,
    lifecycle: e.type === "project" ? e.lifecycle : undefined,
  }));
  return {
    files,
    evidence,
    manifest: {
      evidence,
      resources,
      generated,
      utilities: [page.route],
      artifacts: [
        ...presentation,
        ...[...legacy.keys()].filter((path) => !path.endsWith("/index.html")),
        ...mirrors,
        "/index.json",
        "/llms.txt",
        ...Object.keys(knowledge),
      ],
      assets,
    },
  };
}

if (import.meta.main) {
  const clock = Deno.args.length ? new Date(Deno.args[0]) : new Date();
  const { files, manifest } = await generate(clock);
  Deno.mkdirSync(".build", { recursive: true });
  ensure(Deno.lstatSync(".build").isDirectory, "Invalid build directory");
  const dir = Deno.makeTempDirSync({ dir: ".build", prefix: "site-" });
  for (const [path, data] of files) {
    const file = dir + "/www" + path;
    Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
    Deno.writeFileSync(file, data, { createNew: true });
  }
  Deno.writeTextFileSync(
    dir + "/manifest.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(dir);
}
