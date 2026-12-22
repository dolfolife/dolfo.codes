import { origin } from "../content/routes.ts";
import { escape } from "./html.ts";

export type Layout = ReturnType<typeof createLayout>;
export function createLayout(routes: ReadonlySet<string>) {
  const links = [
    ["/", "dolfo.codes"],
    ["/posts/", "Writing"],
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
  ) {
    const navigation = links.map(([href, label]) =>
      `<a href="${href}"${
        route === href
          ? ' aria-current="page"'
          : href !== "/" && route.startsWith(href)
          ? ' aria-current="location"'
          : ""
      }>${label}</a>`
    ).join(" ");
    return `<!doctype html>
<html lang="${escape(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · dolfo.codes</title><link rel="canonical" href="${
      origin + escape(route)
    }">
<link rel="stylesheet" href="/assets/site.css">
</head><body><a class="skip" href="#site:main">Skip to content</a>
<header><nav aria-label="Primary">${navigation}</nav></header>
<main id="site:main" tabindex="-1">${main}</main>
<footer><a href="/">dolfo.codes</a><a href="/posts/archive/">Writing archive</a></footer>
</body></html>\n`;
  };
}

export const layout = createLayout(
  new Set(["/", "/posts/", "/topics/", "/search/"]),
);
