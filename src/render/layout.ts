import { metadata } from "./metadata.ts";
import type { Entry } from "../content/types.ts";
import { origin } from "../content/routes.ts";
import { escape } from "./html.ts";

export const introduction =
  "I’m Dolfo, a software engineering manager. I write about leading teams and building with AI, including the parts that don’t go to plan.";

// Browser titles and search descriptions agreed for specific pages.
const heads = new Map([
  ["/", {
    title: "Dolfo · Software engineering manager who still builds",
    description: introduction,
  }],
]);

export type Layout = ReturnType<typeof createLayout>;
export function createLayout(routes: ReadonlySet<string>) {
  const secondary = [
    ["/projects/", "Projects"],
    ["/lab/", "Lab"],
    ["/topics/", "Topics"],
    ["/about/", "About"],
    ["/search/", "Search"],
  ].filter(([href]) => routes.has(href));
  return function layout(
    route: string,
    title: string,
    main: string,
    language = "en",
    entry?: Entry,
  ) {
    const link = (href: string, label: string) =>
      `<a href="${href}"${
        route === href
          ? ' aria-current="page"'
          : route.startsWith(href)
          ? ' aria-current="location"'
          : ""
      }>${label}</a>`;
    const navigation = secondary.map(([href, label]) => link(href, label)).join(
      " ",
    );
    const head = heads.get(route);
    return `<!doctype html>
<html lang="${escape(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(head?.title ?? title + " · dolfo.codes")}</title>${
      head
        ? `<meta name="description" content="${escape(head.description)}">`
        : ""
    }${
      route === "/404.html"
        ? '<meta name="robots" content="noindex">'
        : `<link rel="canonical" href="${origin + escape(route)}">`
    }
<script src="/assets/theme.js"></script>
<link rel="stylesheet" href="/assets/site.css">
<link rel="index" type="application/json" href="/knowledge/index.json">
<link rel="alternate" type="application/rss+xml" title="Writing" href="/index.xml">
${entry ? metadata(entry) : ""}
</head><body><a class="skip" href="#site:main">Skip to content</a>
<header><nav aria-label="Primary"><a class="brand" href="/"${
      route === "/" ? ' aria-current="page"' : ""
    }><span aria-hidden="true">R.</span>Rodolfo / Dolfo</a>
${link("/posts/", "Writing")}
<button id="theme" type="button" aria-label="Dark mode">Dark mode <span aria-hidden="true">Off</span></button></nav>
<nav aria-label="Secondary">${navigation}</nav></header>
<main id="site:main" tabindex="-1">${main}</main>
<footer><a href="/posts/index.xml">RSS</a><a href="/tags/">Tags</a><a href="/">dolfo.codes</a><a href="/posts/archive/">Writing archive</a><a href="/agents/">For Agents</a></footer>
</body></html>\n`;
  };
}

export const layout = createLayout(
  new Set(["/", "/posts/", "/topics/", "/search/"]),
);
