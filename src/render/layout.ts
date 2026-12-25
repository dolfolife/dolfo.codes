import { mirrorPath } from "../knowledge/markdown.ts";
import { metadata } from "./metadata.ts";
import { authors, type Entry } from "../content/types.ts";
import { external, origin } from "../content/routes.ts";
import { asset } from "./assets.ts";
import { escape } from "./html.ts";

export const introduction =
  "I’m Dolfo, a software engineering manager. I write about leading teams and building with AI, including the parts that don’t go to plan.";

export const writesDescription =
  "Articles about leading teams and making software, including with AI.";

// Browser titles and search descriptions agreed for specific pages.
const heads = new Map([
  ["/", {
    title: "Dolfo · Software engineering manager who still builds",
    description: introduction,
  }],
  ["/posts/", { title: "Dolfo Writes", description: writesDescription }],
]);

// These pages go by their full names, without the site name after them.
const sectionPages = new Set(["/projects/", "/about/"]);

// Shows the current theme. assets/site.css turns the sun into the moon.
const themeButton =
  '<button id="theme" type="button" aria-label="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><mask id="theme-mask"><rect x="-12" y="-12" width="48" height="48" fill="#fff"/><circle class="bite" cx="17" cy="7" r="8"/></mask><circle class="disc" cx="12" cy="12" r="9" fill="currentColor" mask="url(#theme-mask)"/><path class="rays" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4"/></svg></button>';

export function profileLinks(author: Entry["author"]) {
  return authors[author].profiles.map((url) => {
    external(url);
    const host = new URL(url).hostname;
    const label = host === "github.com"
      ? "GitHub"
      : host === "www.linkedin.com"
      ? "LinkedIn"
      : host;
    return `<a href="${escape(url)}">${escape(label)}</a>`;
  });
}

// The same picture opens the homepage and Dolfo About. Its edges fade to
// transparent in the file, so it blends into either theme.
export const portrait =
  '<div class="portrait"><img src="/images/dolfo.webp" width="1000" height="1060" alt="Dolfo smiling, in a dark jacket"></div>';

// The same sentence on the homepage and Dolfo About.
export function contactLine() {
  return `Email me at <a href="mailto:me@dolfo.codes">me@dolfo.codes</a>, or find me on ${
    profileLinks("dolfo").join(" and ")
  }.`;
}

// The Privacy page says what others may do with the work.
export const rights = "Writing © Dolfo";

export type Layout = ReturnType<typeof createLayout>;
export function createLayout(routes: ReadonlySet<string>) {
  const sections = [
    ["/posts/", "Writes"],
    ["/projects/", "Codes"],
    ["/about/", "About"],
  ].filter(([href]) => routes.has(href));
  return function layout(
    route: string,
    title: string,
    main: string,
    language = "en",
    entry?: Entry,
    summary?: string,
  ) {
    const current = (href: string) =>
      route === href
        ? ' aria-current="page"'
        : route.startsWith(href)
        ? ' aria-current="location"'
        : "";
    const navigation = sections.map(([href, name]) =>
      `<a href="${href}" aria-label="Dolfo ${name}"${current(href)}>${name}</a>`
    ).join("");
    const head = heads.get(route);
    const description = head?.description ?? summary ??
      (entry?.type === "article" || entry?.type === "project" ||
          route === "/about/" || route === "/privacy/"
        ? entry?.summary
        : undefined);
    const markdown = entry && mirrorPath(entry);
    return `<!doctype html>
<html lang="${escape(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${
      escape(
        head?.title ?? (sectionPages.has(route) ? title : title + " · Dolfo"),
      )
    }</title>${
      description
        ? `<meta name="description" content="${escape(description)}">`
        : ""
    }${
      route === "/404.html"
        ? '<meta name="robots" content="noindex">'
        : `<link rel="canonical" href="${origin + escape(route)}">`
    }
<script src="${asset("theme.js")}"></script>
<link rel="stylesheet" href="${asset("site.css")}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="index" type="application/json" href="/knowledge/index.json">
<link rel="alternate" type="application/rss+xml" title="Dolfo Writes" href="/index.xml">${
      markdown
        ? `\n<link rel="alternate" type="text/markdown" href="${markdown}">`
        : ""
    }
${entry ? metadata(entry) : ""}
</head><body><a class="skip" href="#site:main">Skip to content</a>
<header><nav aria-label="Main"><a class="brand" href="/"${
      route === "/" ? ' aria-current="page"' : ""
    }>Dolfo</a>${navigation}${themeButton}</nav></header>
<main id="site:main" tabindex="-1">${main}</main>
<footer><a href="mailto:me@dolfo.codes">Email</a>${
      profileLinks("dolfo").join("")
    }<a href="/search/"${
      current("/search/")
    }>Search</a><a href="/posts/index.xml">RSS</a><a href="/agents/"${
      current("/agents/")
    }>For Agents</a>${
      routes.has("/privacy/")
        ? `<a href="/privacy/"${current("/privacy/")}>Privacy</a>`
        : ""
    }<small>${rights}</small></footer>
</body></html>\n`;
  };
}

export const layout = createLayout(
  new Set(["/", "/posts/"]),
);
