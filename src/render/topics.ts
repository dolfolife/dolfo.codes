import {
  type Entry,
  featured,
  lifecycleLabel,
  type Topic,
  topics,
} from "../content/types.ts";
import { escape } from "./html.ts";
import type { Layout } from "./layout.ts";

export function hubs(posts: Entry[]) {
  return (Object.keys(topics) as Topic[]).map((id) => ({
    id,
    route: `/topics/${id}/`,
    posts: posts.filter((e) => e.topics.includes(id)),
  })).filter((group) => group.posts.length);
}
type Hub = ReturnType<typeof hubs>[number];

export function topicLinks(ids: Topic[]) {
  return ids.length
    ? `<nav class="topics" aria-label="Topics">${
      ids.map((id) => `<a href="/topics/${id}/">${escape(topics[id])}</a>`)
        .join("")
    }</nav>`
    : "";
}
export function date(value: string) {
  return `<time datetime="${escape(value)}">${
    escape(value.slice(0, 10))
  }</time>`;
}
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
// Keep the calendar day the author wrote, whatever the time zone.
export function longDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return `<time datetime="${escape(value)}">${
    months[month - 1]
  } ${day}, ${year}</time>`;
}
export function articles(entries: Entry[]) {
  return `<ul class="list">${
    entries.map((e) =>
      `<li><h3><a href="${escape(e.route)}">${escape(e.title)}</a></h3>${
        e.publishedAt
          ? `<p class="meta">${longDate(e.publishedAt)}${
            featured.includes(e.id) ? " <strong>Featured</strong>" : ""
          }</p>`
          : ""
      }${e.summary ? `<p>${escape(e.summary)}</p>` : ""}</li>`
    ).join("")
  }</ul>`;
}
export function list(entries: Entry[], compact = false) {
  return `<ol class="entries">${
    entries.map((e) =>
      `<li><span class="meta">${
        e.type === "article"
          ? ""
          : `<strong>${e.type}${
            e.type === "project" ? " · " + lifecycleLabel(e.lifecycle) : ""
          }</strong>`
      }${e.publishedAt ? date(e.publishedAt) : ""}</span><div><a href="${
        escape(e.route)
      }">${escape(e.title)}</a>${
        !compact && e.summary ? `<p>${escape(e.summary)}</p>` : ""
      }</div></li>`
    ).join("")
  }</ol>`;
}
export function topicIndex(layout: Layout, groups: Hub[]) {
  return layout(
    "/topics/",
    "Topics",
    `<h1>Topics</h1><ul class="directory">${
      groups.map((g) =>
        `<li><a href="${g.route}">${
          escape(topics[g.id])
        }</a> <span>${g.posts.length} ${
          g.posts.length === 1 ? "entry" : "entries"
        }</span></li>`
      ).join("")
    }</ul>`,
  );
}
export function topicPage(layout: Layout, group: Hub) {
  const title = topics[group.id];
  return layout(
    group.route,
    title,
    `<a href="/topics/">All topics</a><h1>${escape(title)}</h1>${
      list(group.posts)
    }`,
  );
}
