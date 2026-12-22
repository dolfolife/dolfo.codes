import type { Metadata } from "./types.ts";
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
  return e.type === "experiment" || e.type === "playbook" ||
    (e.type === "article" && e.id === "docker-sandboxes");
}

export function generatedRoutes(entries: readonly Metadata[]) {
  const routes = new Set([
    "/agents/",
    "/",
    "/posts/",
    "/posts/archive/",
    "/topics/",
  ]);
  for (const e of entries) {
    if (e.type === "project") routes.add("/projects/");
    if (inLab(e)) routes.add("/lab/");
    for (const topic of e.topics) routes.add(`/topics/${topic}/`);
  }
  return routes;
}
