import { mirror, mirrorPath } from "./knowledge/markdown.ts";
import { catalogs } from "./knowledge/catalog.ts";
import { agents, discovery } from "./knowledge/discovery.ts";
import { loadCollection } from "./content/collection.ts";
import { selectPreview, selectPublic } from "./content/eligibility.ts";
import { type Entry, isSummaryOnlyProject } from "./content/types.ts";
import { ensure } from "./content/validate.ts";
import { asset as addressOf, assetBytes, names } from "./render/assets.ts";
import { markdown } from "./render/markdown.ts";
import { hubs } from "./render/topics.ts";
import { home, resource, writing } from "./render/pages.ts";
import { search } from "./render/search.ts";
import { searchRecord } from "./render/search_index.ts";
import { fonts, generatedRoutes, inLab } from "./content/routes.ts";
import { connections } from "./render/reading.ts";
import { createLayout } from "./render/layout.ts";
import { ordered, projects } from "./render/projects.ts";
import { lab } from "./render/lab.ts";
import { compatibility, type RobotsPolicy } from "./render/compatibility.ts";
import { sitemap } from "./render/feeds.ts";

export async function generate(
  clock: Date,
  entries = loadCollection(),
  robots?: RobotsPolicy,
) {
  return render(await selectPublic(entries, clock), robots);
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
) {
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
  const work = ordered(editorial);
  const practical = editorial.filter(inLab);
  // Search lists these in this order. Pages such as Dolfo About stay out.
  const searchable: Entry[] = [...posts, ...work, ...practical];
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
  for (const name of names) write(addressOf(name), assetBytes(name));
  for (const path of fonts) {
    ensure(Deno.lstatSync(path.slice(1)).isFile, "Invalid presentation asset");
    write(path, Deno.readFileSync(path.slice(1)));
  }
  const groups = hubs(editorial);
  const mirrors = editorial.flatMap((e) => mirrorPath(e) ?? []);
  const knowledge = catalogs(editorial, groups);
  for (const [path, data] of Object.entries(knowledge)) {
    write(path, JSON.stringify(data) + "\n");
  }
  write("/llms.txt", discovery(publicRoutes, mirrors.length > 0));
  write("/agents/index.html", agents(layout, mirrors.length > 0));
  if (work.length) write("/projects/index.html", projects(layout, work));
  if (practical.length) write("/lab/index.html", lab(layout, practical));
  write(
    "/index.html",
    home(layout, posts, work, routes.has("/about/")),
  );
  write("/posts/index.html", writing(layout, posts));
  write("/search/index.html", search(layout, page, searchable));
  const index = new Map<Entry, ReturnType<typeof searchRecord>>();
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
    index.set(entry, searchRecord(entry, rendered.content));
  }
  write(
    "/index.json",
    JSON.stringify(searchable.map((e) => index.get(e))) + "\n",
  );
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
    group: e.type === "article" ? e.group : undefined,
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
    manifest: {
      resources,
      generated,
      utilities: [page.route],
      artifacts: [
        ...names.map(addressOf),
        ...fonts,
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
