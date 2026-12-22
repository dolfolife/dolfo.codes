import { type Entry, type Topic, topics } from "../content/types.ts";
import { escape } from "./html.ts";
import { layout } from "./layout.ts";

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
    ? `<nav class="topics" aria-label="Article topics">${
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
export function list(entries: Entry[], compact = false) {
  return `<ol class="entries">${
    entries.map((e) =>
      `<li>${date(e.publishedAt!)}<div><a href="${escape(e.route)}">${
        escape(e.title)
      }</a>${
        !compact && e.summary ? `<p>${escape(e.summary)}</p>` : ""
      }</div></li>`
    ).join("")
  }</ol>`;
}
export function topicIndex(groups: Hub[]) {
  return layout(
    "/topics/",
    "Topics",
    `<h1>Topics</h1><ul class="directory">${
      groups.map((g) =>
        `<li><a href="${g.route}">${
          escape(topics[g.id])
        }</a> <span>${g.posts.length} ${
          g.posts.length === 1 ? "article" : "articles"
        }</span></li>`
      ).join("")
    }</ul>`,
  );
}
export function topicPage(group: Hub) {
  const title = topics[group.id];
  return layout(
    group.route,
    title,
    `<a href="/topics/">All topics</a><h1>${escape(title)}</h1>${
      list(group.posts)
    }`,
  );
}
