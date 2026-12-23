import { escape } from "../src/render/html.ts";
import { preview } from "../src/preview.ts";
import { origin } from "../src/content/routes.ts";
import { ensure } from "../src/content/validate.ts";
import { checkCatalog } from "./check_knowledge.ts";
import type { catalogs } from "../src/knowledge/catalog.ts";

type Catalogs = ReturnType<typeof catalogs>;

export async function smoke(
  files: Map<string, Uint8Array>,
  topicId: string,
  articleId: string,
) {
  async function get(path: string, mime: string) {
    const url = new URL(path, origin);
    ensure(url.origin === origin, "Off-site discovery URL");
    const response = preview(files, new Request(url));
    ensure(
      response.ok && response.headers.get("content-type") === mime,
      "Bad response for " + path,
    );
    return await response.text();
  }
  const html = (path: string) => get(path, "text/html; charset=utf-8");
  const guide = await html("/agents/");
  const directory = await get("/llms.txt", "text/plain; charset=utf-8");
  async function catalog<K extends keyof Catalogs>(path: K, name: string) {
    ensure(
      guide.includes('href="' + path + '"') &&
        directory.includes("](" + origin + path + ")"),
      "Missing discovery link " + path,
    );
    const data = JSON.parse(await get(path, "application/json"));
    checkCatalog(name, data);
    return data as NonNullable<Catalogs[K]>;
  }
  const { topics } = await catalog("/knowledge/topics.json", "topics");
  const { resources } = await catalog("/knowledge/index.json", "resources");
  const { projects } = await catalog("/knowledge/projects.json", "projects");
  const topic = topics.find((t) => t.id === topicId);
  const article = resources.find((r) =>
    r.id === articleId && r.type === "article"
  );
  ensure(
    topic && article && topic.resourceIds.includes(articleId) &&
      article.topics.includes(topic.id),
    "Missing topic article",
  );
  ensure(
    (await html(topic.canonical)).includes(
      'href="' + new URL(article.canonical).pathname + '"',
    ),
    "Missing topic link",
  );
  const mirrors = guide.includes('href="/knowledge/markdown.json"')
    ? (await catalog("/knowledge/markdown.json", "mirrors")).mirrors
    : [];
  for (const row of mirrors) {
    const item = resources.find((r) => r.id === row.id);
    ensure(item && item.type !== "page", "Unknown mirror");
    const raw = await get(row.markdownUrl, "text/markdown; charset=utf-8");
    const [start, json, end] = raw.split("\n");
    const header = JSON.parse(json);
    ensure(
      start === "---" && end === "---" && header.id === item.id &&
        header.version === 1 && header.type === item.type &&
        header.language === item.language &&
        header.canonical === item.canonical &&
        header.title === item.title &&
        header.author.name === item.author.name &&
        header.author.id === item.author.id &&
        header.publishedAt === item.publishedAt &&
        header.updatedAt === item.updatedAt &&
        (await html(item.canonical)).includes(
          'href="' + new URL(row.markdownUrl).pathname + '"',
        ),
      "Mirror attribution mismatch",
    );
  }
  async function citation(item: typeof resources[number]) {
    const page = await html(item.canonical);
    const graph = page.match(
      /<script type="application\/ld\+json">(.+?)<\/script>/,
    );
    ensure(
      graph && page.includes('rel="canonical" href="' + item.canonical + '"') &&
        page.includes("By " + item.author.name),
      "Missing citation",
    );
    const node = JSON.parse(graph[1])["@graph"][0];
    ensure(
      node.name === item.title && node.url === item.canonical &&
        node.identifier === item.id &&
        node.author.identifier === item.author.id &&
        node.author.name === item.author.name &&
        node.datePublished === item.publishedAt &&
        node.dateModified === item.updatedAt,
      "Citation mismatch",
    );
    return page;
  }
  // Follow the same main-content links as a reader, ignoring shared navigation.
  const main = (page: string) => {
    const body = page.match(
      /<main id="site:main" tabindex="-1">([\s\S]*?)<\/main>/,
    )?.[1];
    ensure(body, "Missing main content");
    return body;
  };
  const directoryLinks = main(guide);
  const home = main(await html("/#approach"));
  ensure(
    directoryLinks.includes('href="/#approach"') &&
      home.includes('<h1 id="approach" tabindex="-1">') &&
      home.includes('href="/posts/"'),
    "Missing approach or Writing",
  );
  await html("/posts/");
  const claims = Array.from(
    home.matchAll(/<div id="claim-([^"]+)"([^>]*)>([\s\S]*?)<\/div>/g),
  );
  const links = Array.from(
    directoryLinks.matchAll(/href="\/#claim-([^"]+)"/g),
    (m) => m[1],
  );
  ensure(
    JSON.stringify(links) === JSON.stringify(claims.map((m) => m[1])),
    "Guide claim mismatch",
  );
  const revision = home.match(/data-revision="([^"]+)"/)?.[1];
  if (revision) {
    const label = "Evidence revision <code>" + revision + "</code>";
    ensure(
      home.includes(label) && directoryLinks.includes(label),
      "Mixed evidence revision",
    );
  }
  const example = home.match(
    /<article id="article-([^"]+)" data-author="([^"]+)" data-verification="([^"]+)">([\s\S]*?)<\/article>/,
  );
  if (example) {
    const [, id, author, state, body] = example;
    const row = resources.find((r) => r.id === id);
    ensure(
      row?.type === "article" && row.author.id === author &&
        body.includes(escape(row.title)) &&
        directoryLinks.includes('href="/#decision"') &&
        home.includes('href="#example"') && body.includes('href="#decision"') &&
        body.includes('id="decision"') && body.includes('href="#approach"'),
      "Broken example journey",
    );
    if (state === "article-verified") {
      ensure(
        body.includes('href="' + row.canonical + '">Read the original article'),
        "Missing original",
      );
      await citation(row);
    }
  }
  for (const [, id, attrs, body] of claims) {
    ensure(
      revision && attrs.includes('data-status="verified-from-source"') &&
        !/<(?:template\b|[^>]*\s(?:hidden|style=|aria-hidden="true"))/.test(
          "<div " + attrs + ">" + body,
        ),
      "Hidden or unverified claim " + id,
    );
    const citations = Array.from(
      body.matchAll(/<a data-source="([^"]+)" href="([^"]+)">([^<]+)<\/a>/g),
    );
    ensure(citations.length, "Uncited claim " + id);
    for (const [, source, href, title] of citations) {
      const [canonical, fragment] = href.split("#");
      const row = resources.find((r) => r.canonical === canonical);
      ensure(
        row?.type === "article" && title === escape(row.title) &&
          home.includes(
            'id="source-' + source +
              '" tabindex="-1" data-kind="original-article" data-verification="article-text-checked" data-entry="' +
              row.id + '"',
          ),
        "Wrong claim source " + id,
      );
      const prose = (await citation(row)).match(
        /<section class="prose">([\s\S]*?)<\/section>/,
      )?.[1];
      ensure(
        prose && (!fragment || (prose.includes('id="' + fragment + '"') &&
          body.includes(" · #" + fragment))),
        "Missing claim destination " + id,
      );
    }
  }
  const articlePage = await citation(article);
  for (const id of article.projects) {
    const project = projects.find((p) => p.id === id);
    const item = resources.find((r) => r.id === id && r.type === "project");
    ensure(
      project && item && project.resourceIds.includes(article.id) &&
        item.canonical === project.canonical,
      "Missing project relationship",
    );
    const projectPage = await citation(item);
    ensure(
      articlePage.includes(`href="${new URL(item.canonical).pathname}"`) &&
        projectPage.includes(`href="${new URL(article.canonical).pathname}"`),
      "Missing reciprocal HTML links",
    );
  }
  return {
    article: article.id,
    mirrorIds: mirrors.map((m) => m.id),
    markdown: mirrors.some((m) => m.id === article.id),
    projects: article.projects,
  };
}

export async function smokeReal(files: Map<string, Uint8Array>) {
  const result = await smoke(files, "orchestration", "workchoir-origin");
  const paths = [...files.keys()].filter((path) => path.endsWith(".md"));
  ensure(
    result.mirrorIds.join() === result.article &&
      paths.join() === "/knowledge/content/workchoir-origin.md",
    "Expected only the approved WorkChoir origin mirror",
  );
  ensure(result.projects.join() === "workchoir", "Missing WorkChoir project");
  const docker = await smoke(files, "ai", "docker-sandboxes");
  return [result, docker];
}

if (import.meta.main) {
  const files = new Map<string, Uint8Array>();
  const root = Deno.args[0] + "/www";
  const load = (dir: string) => {
    for (const entry of Deno.readDirSync(root + dir)) {
      const path = dir + "/" + entry.name;
      if (entry.isDirectory) load(path);
      else if (entry.isFile && /\.(html|json|txt|md)$/.test(path)) {
        files.set(path, Deno.readFileSync(root + path));
      }
    }
  };
  load("");
  console.log(
    "Offline discovery",
    await smokeReal(files),
  );
}
