import type { Entry } from "../content/types.ts";
import { escape } from "./html.ts";

export type Heading = { id: string; label: string; level: number };
// Main sections only, and only when there are enough to need a list.
export function sections(headings: Heading[]) {
  const main = headings.filter((h) => h.level === 2);
  return main.length < 3 ? [] : main;
}

function links(headings: Heading[]) {
  return `<ul>${
    sections(headings).map((h) =>
      `<li><a href="#${escape(h.id)}">${escape(h.label)}</a></li>`
    ).join("")
  }</ul>`;
}

// The folded list above the text. Wide screens show the rail instead.
export function contents(headings: Heading[]) {
  return sections(headings).length
    ? `<nav class="toc" aria-label="On this page"><details><summary>On this page</summary>${
      links(headings)
    }</details></nav>`
    : "";
}

export function rail(headings: Heading[]) {
  return sections(headings).length
    ? `<nav class="rail" aria-label="On this page"><p>On this page</p>${
      links(headings)
    }</nav>`
    : "";
}

// Puts each main heading beside its own text on wide screens.
export function rows(html: string) {
  return html.split(/(?=<h2[ >])/).filter((part) => part.trim()).map((part) => {
    const end = part.startsWith("<h2") ? part.indexOf("</h2>") + 5 : 0;
    return `<section class="row">${part.slice(0, end)}<div class="prose">${
      part.slice(end)
    }</div></section>`;
  }).join("");
}

export function cover({ cover }: Entry) {
  return cover
    ? `<figure><img src="${escape(cover.image)}" alt="${escape(cover.alt)}">${
      cover.caption ? `<figcaption>${escape(cover.caption)}</figcaption>` : ""
    }</figure>`
    : "";
}

export function references(e: Entry) {
  return e.references?.length
    ? `<h2>References</h2><ul>${
      e.references.map((url) =>
        `<li><a href="${escape(url)}">${escape(url)}</a></li>`
      ).join("")
    }</ul>`
    : "";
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

// The article's project, then related entries, then its group, newest first.
export function keepReading(current: Entry, entries: Entry[]) {
  const others = entries.filter((e) => e.id !== current.id);
  const pick = (id: string) => others.filter((e) => e.id === id);
  return [
    ...new Set([
      ...connections(current).flatMap(pick),
      ...others.filter((e) => connections(e).includes(current.id)),
      ...others.filter((e) =>
        e.type === "article" && current.type === "article" && e.group &&
        e.group === current.group
      ),
    ]),
  ].slice(0, 3);
}
