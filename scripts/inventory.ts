import baseline from "../docs/migration-baseline.json" with { type: "json" };
import removed from "../docs/migration-removed.json" with { type: "json" };
import { parseSource } from "../src/content/metadata.ts";
import { checkCollection } from "../src/content/collection.ts";
import { inLab, redirects, tagGroups } from "../src/content/routes.ts";
import type { Entry } from "../src/content/types.ts";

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

async function project(path: string, entry: Entry) {
  const {
    id,
    slug,
    author,
    type,
    route,
    title,
    publishedAt,
    visibility,
    status,
    tags,
    body,
  } = entry;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(body),
  );
  return {
    path,
    id,
    slug,
    author,
    kind: type,
    route,
    title,
    date: publishedAt ?? null,
    updatedAt: entry.updatedAt ?? null,
    expiresAt: entry.expiresAt ?? null,
    visibility,
    status,
    tags: tags ?? [],
    bodySha256: new Uint8Array(digest).toHex(),
  };
}

export async function inventory(
  inputs = files("content").map((path) => ({ path, text: read(path) })),
) {
  const entries = inputs.map(({ path, text }) => {
    if (!path.endsWith(".md")) throw Error("Unsupported source: " + path);
    try {
      return parseSource(path, text);
    } catch (error) {
      throw Error(path + ": " + error);
    }
  });
  checkCollection(entries);
  const sources = await Promise.all(
    entries.map((entry, i) => project(inputs[i].path, entry)),
  );
  // The original site output is retained only as frozen baseline evidence.
  const saved = baseline.saved;
  const assets = files("static").map((path) => ({
    path,
    route: path.slice("static".length),
    draftAssociated: path.startsWith("static/images/year-building-ai/"),
  }));
  // Legacy taxonomy projections are historical evidence, even after retagging.
  const inferred = baseline.routes.filter((r) =>
    r.decision === "verify-taxonomy"
  ).map((r) => r.from);
  const sitemap = baseline.routes.filter((r) => r.inSavedSitemap).map((r) =>
    r.from
  );
  const shown = entries.filter((e) => e.status === "published");
  const targets = redirects(
    new Map([
      ...[...tagGroups(shown).keys()].map((route) => [route + "index.xml", 1]),
      ...(shown.some(inLab) ? [["/lab/index.html", 1]] : []),
    ] as [string, number][]),
  );
  const paths = new Set(
    [...sources, ...assets, ...saved].map((item) => item.route).concat(
      baseline.routes.map((r) => r.from),
      sitemap,
      [...targets.keys()],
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
    const target = targets.get(from);
    if (target && (!item || item.status === "archived")) {
      return { ...evidence, to: target, decision: "alias" };
    }
    if (!asset && removed.some((r) => r.route === from)) {
      return { ...evidence, to: null, decision: "exclude-removed" };
    }
    if (item?.status === "archived") {
      return { ...evidence, to: null, decision: "exclude-archived" };
    }
    if (item?.status === "draft" || asset?.draftAssociated) {
      return { ...evidence, to: null, decision: "exclude-draft" };
    }
    if (inferred.includes(from) && !inSnapshot) {
      return { ...evidence, to: from, decision: "verify-taxonomy" };
    }
    if (
      from.startsWith("/assets/") ||
      (!item && !asset && !inSnapshot && !sitemap.includes(from)) ||
      (!item && /^\/posts\/[^/]+\/$/.test(from))
    ) return { ...evidence, to: null, decision: "review" };
    return { ...evidence, to: from, decision: "preserve" };
  });
  return { version: 2, sources, assets, saved, routes };
}

export async function serialize() {
  return JSON.stringify(await inventory(), null, 2) + "\n";
}

if (import.meta.main) {
  Deno.writeTextFileSync("docs/migration-map.json", await serialize());
}
