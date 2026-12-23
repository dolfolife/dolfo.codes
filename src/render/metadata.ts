import { authors, type Entry } from "../content/types.ts";
import { origin } from "../content/routes.ts";

export function metadata(e: Entry) {
  const parent = e.type === "article"
    ? ["Dolfo Writes", "/posts/"]
    : e.type === "project"
    ? ["Dolfo Codes", "/projects/"]
    : e.type === "page"
    ? undefined
    : ["Lab", "/lab/"];
  const trail = [["Dolfo", "/"], ...(parent ? [parent] : []), [
    e.title,
    e.route,
  ]];
  const graph = {
    "@context": "https://schema.org",
    "@graph": [{
      "@type": e.type === "article" ? "Article" : "WebPage",
      identifier: e.id,
      url: e.canonical,
      name: e.title,
      headline: e.type === "article" ? e.title : undefined,
      description: e.summary,
      inLanguage: e.language,
      author: {
        "@type": "Person",
        identifier: e.author,
        name: authors[e.author].name,
      },
      datePublished: e.publishedAt,
      dateModified: e.updatedAt,
      mainEntity: e.type === "project"
        ? { "@type": "Project", name: e.title, url: e.canonical }
        : undefined,
    }, {
      "@type": "BreadcrumbList",
      itemListElement: trail.map(([name, path], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: origin + path,
      })),
    }],
  };
  const json = JSON.stringify(graph).replaceAll("<", "\\u003c").replaceAll(
    ">",
    "\\u003e",
  ).replaceAll("&", "\\u0026");
  return `<script type="application/ld+json">${json}</script>`;
}
