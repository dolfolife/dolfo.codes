import type { Entry } from "../content/types.ts";
import { contactLine, type Layout, portrait } from "./layout.ts";
import type { markdown } from "./markdown.ts";
import { rows } from "./reading.ts";

const manual = "https://github.com/dolfolife/dolfolife/tree/main/user-manual";

// The text before the first heading opens the page in large type.
export function about(
  layout: Layout,
  e: Entry,
  { html }: Awaited<ReturnType<typeof markdown>>,
  projects: boolean,
) {
  const split = html.search(/<h2[ >]/);
  const end = split < 0 ? html.length : split;
  return layout(
    e.route,
    e.title,
    `<article class="about"><div class="meet">${portrait}<div><h1 class="name">Dolfo <b>About</b></h1>
<div class="opening">${html.slice(0, end)}</div></div></div>
${rows(html.slice(end))}
<section class="contact"><h2 id="contact">Get in touch</h2>
<p>${contactLine()} If we’re going to work together, <a href="${manual}">my user manual</a> explains how I work best.</p></section>
<p class="go"><a class="action" href="/posts/">Read Dolfo Writes</a>${
      projects
        ? ' <a class="action" href="/projects/">Explore Dolfo Codes</a>'
        : ""
    }</p></article>`,
    e.language,
    e,
  );
}
