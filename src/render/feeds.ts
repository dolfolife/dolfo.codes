import { origin } from "../content/routes.ts";
import type { Entry } from "../content/types.ts";
import { escape } from "./html.ts";

type Item = Pick<Entry, "title" | "route" | "summary" | "publishedAt">;

export function rss(route: string, title: string, items: Item[]) {
  const link = origin + route;
  const main = title === "Dolfo Writes";
  const name = main ? title : title + " · Dolfo";
  const rows = items.map((item) => {
    const url = origin + item.route;
    const date = item.publishedAt
      ? new Date(item.publishedAt).toUTCString()
      : undefined;
    // RSS descriptions contain HTML. Escape plain text for HTML, then XML.
    return `<item><title>${
      escape(item.title)
    }</title><link>${url}</link><guid isPermaLink="true">${url}</guid>${
      date ? `<pubDate>${date}</pubDate>` : ""
    }${
      item.summary
        ? `<description>${escape(escape(item.summary))}</description>`
        : ""
    }</item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${escape(name)}</title><link>${link}</link>
<description>${
    main
      ? "Articles about leading teams and making software, including with AI."
      : escape(title) + " by Dolfo"
  }</description>
<atom:link href="${link}index.xml" rel="self" type="application/rss+xml"/>
${rows.join("\n")}
</channel></rss>\n`;
}

export function sitemap(routes: ReadonlySet<string>, entries: Entry[]) {
  const dates = new Map(
    entries.map((e) => [e.route, e.updatedAt ?? e.publishedAt]),
  );
  const rows = [...routes].sort().map((route) => {
    const date = dates.get(route);
    return `<url><loc>${origin + route}</loc>${
      date ? `<lastmod>${date}</lastmod>` : ""
    }</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join("\n")}
</urlset>\n`;
}
