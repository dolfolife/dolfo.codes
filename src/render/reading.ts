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

export function related(current: Entry, posts: Entry[]) {
  const explicit = current.related ?? [];
  return posts.filter((e) => e.id !== current.id).map((e) => ({
    e,
    priority: explicit.includes(e.id)
      ? explicit.length - explicit.indexOf(e.id)
      : 0,
    shared: e.topics.filter((t) => current.topics.includes(t)).length,
  })).filter((x) => x.priority || x.shared).sort((a, b) =>
    b.priority - a.priority || b.shared - a.shared ||
    Date.parse(b.e.publishedAt!) - Date.parse(a.e.publishedAt!) ||
    (a.e.id < b.e.id ? -1 : 1)
  ).slice(0, 3).map((x) => x.e);
}
