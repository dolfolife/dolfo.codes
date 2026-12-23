import { metadata } from "./metadata.ts";
import type { Entry } from "../content/types.ts";
import { origin } from "../content/routes.ts";
import { escape } from "./html.ts";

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
      `<a href="${href === "/" ? "/#approach" : href}"${
        route === href
          ? ' aria-current="page"'
          : href !== "/" && route.startsWith(href)
          ? ' aria-current="location"'
          : ""
      }>${label}</a>`;
    const navigation = secondary.map(([href, label]) => link(href, label)).join(
      " ",
    );
    return `<!doctype html>
<html lang="${escape(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · dolfo.codes</title>${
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
<header><nav aria-label="Primary"><a class="brand" href="/"><span aria-hidden="true">R.</span>Rodolfo / Dolfo</a>
${link("/", "Approach")} ${link("/posts/", "Writing")}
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
