import { mirrorCatalog, mirrorPath } from "./markdown.ts";
import { authors, type Entry, topics } from "../content/types.ts";
import { origin } from "../content/routes.ts";
import type { hubs } from "../render/topics.ts";
import { connections } from "../render/reading.ts";

export function catalogs(entries: Entry[], groups: ReturnType<typeof hubs>) {
  const resources = entries.map((e) => ({
    id: e.id,
    ...(e.status === "draft" &&
      { status: "draft", visibility: "private", previewPath: e.route }),
    type: e.type,
    title: e.title,
    summary: e.summary,
    canonical: e.canonical,
    language: e.language,
    author: { id: e.author, name: authors[e.author].name },
    publishedAt: e.publishedAt,
    updatedAt: e.updatedAt,
    topics: e.topics,
    related: e.related ?? [],
    projects: e.projects ?? [],
    translationOf: e.translationOf,
    lifecycle: e.type === "project" ? e.lifecycle : undefined,
  }));
  const mirrors = entries.flatMap((e) => {
    const path = mirrorPath(e);
    return path ? [{ id: e.id, markdownUrl: origin + path }] : [];
  });
  return {
    ...(mirrors.length ? { [mirrorCatalog]: { version: 1, mirrors } } : {}),
    "/knowledge/index.json": { version: 1, resources },
    "/knowledge/topics.json": {
      version: 1,
      topics: groups.map((g) => ({
        id: g.id,
        name: topics[g.id],
        // These addresses redirect to Dolfo Writes. The v1 shape requires them.
        canonical: `${origin}/topics/${g.id}/`,
        resourceIds: g.posts.map((e) => e.id),
      })),
    },
    "/knowledge/projects.json": {
      version: 1,
      projects: entries.filter((e) => e.type === "project").map((project) => ({
        id: project.id,
        canonical: project.canonical,
        lifecycle: project.lifecycle,
        resourceIds: entries.filter((e) =>
          connections(e).includes(project.id) ||
          connections(project).includes(e.id)
        ).map((e) => e.id),
      })),
    },
  };
}
