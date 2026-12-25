import { createHash } from "node:crypto";
import { type Metadata, topics } from "./types.ts";
export const origin = "https://dolfo.codes";
export function identifier(value: unknown): asserts value is string {
  if (typeof value !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    throw Error("Invalid identifier or slug");
  }
}
const prefixes = {
  article: "/posts/",
  project: "/projects/",
  experiment: "/lab/",
  playbook: "/lab/playbooks/",
  page: "/",
};
export function routeFor(m: Metadata) {
  identifier(m.slug);
  const route = prefixes[m.type] + m.slug + "/";
  if (
    [
      "/posts/",
      "/posts/archive/",
      "/projects/",
      "/lab/",
      "/lab/playbooks/",
      "/topics/",
      "/knowledge/",
      "/agents/",
      "/tags/",
      "/categories/",
      "/images/",
      "/assets/",
    ].includes(route)
  ) throw Error("Reserved route " + route);
  return route;
}
export function external(value: string) {
  if (!/^https:\/\/[^/]/.test(value) || /[\s\\\p{Cc}]/u.test(value)) {
    throw Error("Unsafe URL");
  }
  const url = new URL(value);
  if (
    url.username || url.password ||
    url.hostname.replace(/\.$/, "") === "dolfo.codes"
  ) {
    throw Error(
      "Use root-relative internal links and credential-free external URLs",
    );
  }
}

export function inLab(e: Metadata) {
  return e.type === "experiment" || e.type === "playbook";
}

export function generatedRoutes(entries: readonly Metadata[]) {
  const routes = new Set([
    "/agents/",
    "/",
    "/posts/",
  ]);
  for (const e of entries) {
    if (e.type === "project") routes.add("/projects/");
    if (inLab(e)) routes.add("/lab/");
  }
  return routes;
}

// Permanent redirects to Dolfo Writes. Retired articles also need an approved
// record in docs/migration-retired.json.
const moved = [
  "/posts/page/1/",
  "/posts/hello-world/",
  "/posts/archive/",
  "/topics/",
  ...Object.keys(topics).map((id) => `/topics/${id}/`),
  "/tags/",
  "/categories/",
  "/lab/",
];
// Each tag keeps its feed, so its old page address comes from that feed. The
// Lab address redirects only while Lab has no page of its own.
export function redirects(files: Pick<Map<string, unknown>, "has" | "keys">) {
  const tags = [...files.keys()].flatMap((path) =>
    /^(\/tags\/[a-z0-9-]+\/)index\.xml$/.exec(path)?.[1] ?? []
  ).sort();
  return new Map(
    [...moved, ...tags].filter((from) =>
      from !== "/lab/" || !files.has("/lab/index.html")
    ).map((from) => [from, "/posts/"]),
  );
}

export function tagGroups<T extends Metadata>(entries: readonly T[]) {
  const groups = new Map<string, { title: string; entries: T[] }>();
  for (const entry of entries) {
    if (entry.type !== "article") continue;
    for (const title of entry.tags ?? []) {
      const slug = title.toLowerCase().replaceAll(" ", "-");
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
      const path = "/tags/" + slug + "/";
      const group = groups.get(path) ?? { title, entries: [] as T[] };
      if (group.title !== title) throw Error("Ambiguous tag route " + path);
      group.entries.push(entry);
      groups.set(path, group);
    }
  }
  return new Map([...groups].sort(([a], [b]) => a < b ? -1 : 1));
}

export const fonts = [
  "/assets/fonts/familjen-italic.woff2",
  "/assets/fonts/familjen-license.txt",
  "/assets/fonts/familjen.woff2",
  "/assets/fonts/literata-italic.woff2",
  "/assets/fonts/literata-license.txt",
  "/assets/fonts/literata.woff2",
];

// Browsers keep stylesheets and scripts for a year, because any change gives
// them a new name. Fonts and images keep their names, so browsers check them
// again after a day. Everything else is checked on every visit, including
// redirects and missing files.
export const checkAlways = "no-cache";
export const hashedAsset =
  /^\/assets\/(site|reading|search|theme)\.[0-9a-f]{16}\.(css|js)$/;
// Naming a file after its contents means a new page can never load an old one.
export function hashedName(file: string, bytes: Uint8Array) {
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  return "/assets/" + file.replace(".", "." + hash + ".");
}

export function cacheControl(file: string) {
  if (hashedAsset.test(file)) return "public, max-age=31536000, immutable";
  return /\.(woff2|svg|png|jpg|webp|ico)$/.test(file)
    ? "public, max-age=86400"
    : checkAlways;
}

// Pages may load only the site's own files, and no other site may frame them.
// The JSON-LD in each page is data, so the policy doesn't need to allow it.
export const contentPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function responseHeaders(file?: string) {
  return {
    "Cache-Control": file ? cacheControl(file) : checkAlways,
    "Content-Security-Policy": contentPolicy,
    "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
  };
}

const types: Record<string, string> = {
  mmd: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  html: "text/html; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  json: "application/json",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  ico: "image/x-icon",
  woff2: "font/woff2",
};
export function contentType(file: string) {
  return file === "/sitemap.xml"
    ? "application/xml; charset=utf-8"
    : file.endsWith("/index.xml")
    ? "application/rss+xml; charset=utf-8"
    : types[file.split(".").pop()!] ??
      "application/octet-stream";
}
