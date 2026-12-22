const read = Deno.readTextFileSync;

function files(root: string): string[] {
  const paths: string[] = [];
  for (const entry of Deno.readDirSync(root)) {
    const path = root + "/" + entry.name;
    if (entry.isDirectory) paths.push(...files(path));
    else if (entry.isFile) paths.push(path);
    else throw new Error("Unsupported file type: " + path);
  }
  return paths.sort();
}

// Narrow adapter for the observed legacy headers. Stop on schema drift.
export function source(path: string, text: string) {
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(
    text.replaceAll("\r\n", "\n"),
  )?.[1];
  if (!header || !/^content\/(posts\/[a-z0-9-]+|search)\.md$/.test(path)) {
    throw new Error("Unsupported source: " + path);
  }
  const fields = new Map<string, string>();
  for (const line of header.split("\n")) {
    if (!line.trim() || /^ {2}(image|alt|caption): /.test(line)) continue;
    const match =
      /^(title|date|draft|tags|description|cover|layout|weight): *(.*)$/.exec(
        line,
      );
    if (!match || fields.has(match[1])) {
      throw new Error("Review header: " + path);
    }
    fields.set(match[1], match[2]);
  }
  const date = fields.get("date") ?? null;
  const flag = fields.get("draft") ?? "false";
  const tags = fields.get("tags") ?? "[]";
  if (
    !/^(true|false)$/.test(flag) || !/^\[[\w ,]*\]$/.test(tags) ||
    (date !== null &&
      (!/^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d[+-]\d\d:\d\d)?$/.test(date) ||
        !Number.isFinite(Date.parse(date))))
  ) {
    throw new Error("Review metadata: " + path);
  }
  const draft = flag === "true";
  const kind = path === "content/search.md" ? "search" : "article";
  return {
    path,
    kind,
    route: path.slice("content".length, -3) + "/",
    title: JSON.parse(fields.get("title") ?? "") as string,
    date,
    draft,
    tags: tags.slice(1, -1).split(",").map((t) => t.trim()).filter(Boolean),
    status: draft
      ? "draft"
      : kind === "search"
      ? "support"
      : date
      ? "dated-candidate"
      : "undated",
  };
}

function snapshot(path: string) {
  const route = path.slice("public".length).replace(/\/index\.html$/, "/");
  if (!path.endsWith(".html")) return { path, route };
  const html = read(path);
  return {
    path,
    route,
    canonical: /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? null,
    headingIds: Array.from(html.matchAll(/<h[1-6] id="([^"]+)"/g), (m) => m[1]),
  };
}

export function inventory() {
  const sources = files("content").map((path) => source(path, read(path)));
  const saved = files("public").map(snapshot);
  const assets = files("static").map((path) => ({
    path,
    route: path.slice("static".length),
    draftAssociated: path.startsWith("static/images/year-building-ai/"),
  }));
  const tags = new Set(
    sources.filter((s) => s.status === "dated-candidate").flatMap((s) =>
      s.tags
    ),
  );
  const inferred = [...tags].flatMap((tag) => {
    const route = "/tags/" + tag.toLowerCase().replaceAll(" ", "-") + "/";
    return [route, route + "index.xml"];
  });
  const sitemap = Array.from(
    read("public/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g),
    (m) => new URL(m[1]).pathname,
  );
  const paths = new Set(
    [...sources, ...assets, ...saved].map((item) => item.route).concat(
      inferred,
      sitemap,
    ),
  );
  const routes = [...paths].sort().map((from) => {
    const item = sources.find((s) => s.route === from);
    const asset = assets.find((a) => a.route === from);
    const inSnapshot = saved.some((s) => s.route === from);
    const evidence = {
      from,
      inSnapshot,
      inSavedSitemap: sitemap.includes(from),
    };
    if (item?.draft || asset?.draftAssociated) {
      return { ...evidence, to: null, decision: "exclude-draft" };
    }
    if (from === "/posts/page/1/") {
      return { ...evidence, to: "/posts/", decision: "alias" };
    }
    if (inferred.includes(from) && !inSnapshot) {
      return { ...evidence, to: from, decision: "verify-taxonomy" };
    }
    if (
      from.startsWith("/assets/") || item?.status === "undated" ||
      (!item && /^\/posts\/[^/]+\/$/.test(from))
    ) return { ...evidence, to: null, decision: "review" };
    return { ...evidence, to: from, decision: "preserve" };
  });
  return { version: 1, sources, assets, saved, routes };
}

export function serialize() {
  return JSON.stringify(inventory(), null, 2) + "\n";
}

if (import.meta.main) {
  Deno.writeTextFileSync("docs/migration-map.json", serialize());
}
