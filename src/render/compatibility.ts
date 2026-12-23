import { origin, tagGroups } from "../content/routes.ts";
import type { Entry } from "../content/types.ts";
import type { Layout } from "./layout.ts";
import { escape } from "./html.ts";
import { rss } from "./feeds.ts";

export type RobotsPolicy = { ownerApproved: true; directives: string };

export function compatibility(
  layout: Layout,
  posts: Entry[],
  policy?: RobotsPolicy,
) {
  const outputs = new Map<string, string>();
  const groups = tagGroups(posts);
  const tags = [...groups].map(([route, { title }]) => ({ route, title }));
  function listing(
    route: string,
    title: string,
    items: { title: string; route: string }[],
  ) {
    const links = items.map((e) =>
      `<li><a href="${e.route}">${escape(e.title)}</a></li>`
    ).join("");
    outputs.set(
      route + "index.html",
      layout(
        route,
        title,
        `<h1>${escape(title)}</h1>
<p>Browse <a href="/topics/">Topics</a> or subscribe via <a href="${route}index.xml">RSS</a>.</p>${
          links ? `<ul>${links}</ul>` : "<p>No entries yet.</p>"
        }`,
      ),
    );
    outputs.set(route + "index.xml", rss(route, title, items));
  }
  listing("/tags/", "Tags", tags);
  listing("/categories/", "Categories", []);
  for (const [route, { title, entries }] of groups) {
    listing(route, title, entries);
  }
  outputs.set("/index.xml", rss("/", "Dolfo Writes", posts));
  outputs.set("/posts/index.xml", rss("/posts/", "Dolfo Writes", posts));
  outputs.set(
    "/404.html",
    layout(
      "/404.html",
      "Page not found",
      '<h1>Page not found</h1><p>Try <a href="/search/">Search</a> or browse <a href="/posts/">Dolfo Writes</a>.</p>',
    ),
  );
  if (policy) {
    if (
      policy.ownerApproved !== true || !policy.directives.trim() ||
      !/^User-agent:\s*\S/im.test(policy.directives) ||
      /^\s*Sitemap:/im.test(policy.directives)
    ) throw Error("Expected approved crawler directives without sitemap");
    outputs.set(
      "/robots.txt",
      policy.directives.trim() + "\nSitemap: " + origin + "/sitemap.xml\n",
    );
  }
  return outputs;
}
