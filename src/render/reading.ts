import type { Entry } from "../content/types.ts";
import { escape } from "./html.ts";

export type Heading = { id: string; label: string; level: number };
export function contents(headings: Heading[]) {
  if (headings.length < 2) return "";
  return `<nav aria-label="On this page"><details><summary>On this page</summary><ul>${
    headings.map((h) =>
      `<li class="level-${h.level}"><a href="#${escape(h.id)}">${
        escape(h.label)
      }</a></li>`
    ).join("")
  }</ul></details></nav>`;
}

export function connections(e: Entry) {
  return [...new Set([...(e.projects ?? []), ...(e.related ?? [])])];
}

export function related(current: Entry, posts: Entry[]) {
  const explicit = connections(current);
  return posts.filter((e) => e.id !== current.id).map((e) => ({
    e,
    priority: explicit.includes(e.id)
      ? 1 + explicit.length - explicit.indexOf(e.id)
      : connections(e).includes(current.id)
      ? 1
      : 0,
    shared: e.topics.filter((t) => current.topics.includes(t)).length,
  })).filter((x) => x.priority || x.shared).sort((a, b) =>
    b.priority - a.priority || b.shared - a.shared ||
    (b.e.publishedAt ? Date.parse(b.e.publishedAt) : -Infinity) -
      (a.e.publishedAt ? Date.parse(a.e.publishedAt) : -Infinity) ||
    (a.e.id < b.e.id ? -1 : 1)
  ).filter((x, i) => i < 3 || x.priority > 0).map((x) => x.e);
}
