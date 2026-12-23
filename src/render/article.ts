import { asset } from "./assets.ts";
import { authors, type Entry } from "../content/types.ts";
import { escape } from "./html.ts";
import type { Layout } from "./layout.ts";
import type { markdown } from "./markdown.ts";
import {
  contents,
  cover,
  keepReading,
  rail,
  references,
  sections,
} from "./reading.ts";
import { articles, longDate } from "./topics.ts";

export function article(
  layout: Layout,
  e: Entry,
  rendered: Awaited<ReturnType<typeof markdown>>,
  entries: Entry[],
) {
  const { html, headings, content, hasCode } = rendered;
  const minutes = Math.ceil(content.trim().split(/\s+/).length / 220);
  const more = keepReading(e, entries);
  const original = entries.find((item) => item.id === e.translationOf);
  return layout(
    e.route,
    e.title,
    `<article class="article">${rail(headings)}
<header><a class="back" href="/posts/">Dolfo Writes</a>
<h1>${escape(e.title)}</h1>${
      e.summary ? `<p class="lead">${escape(e.summary)}</p>` : ""
    }
${original ? `<p><a href="${original.route}">Original version</a></p>` : ""}
<p class="meta">By ${escape(authors[e.author].name)}${
      e.publishedAt ? " on " + longDate(e.publishedAt) : ""
    }${
      e.updatedAt ? ", updated " + longDate(e.updatedAt) : ""
    }, <span class="nowrap">${minutes} minute read</span></p></header>
${contents(headings)}
${cover(e)}
<section class="prose serif">${html}</section>
${references(e)}</article>
${
      more.length
        ? `<aside class="more"><h2>Keep reading</h2>${
          articles(more, false)
        }</aside>`
        : ""
    }
${
      hasCode || sections(headings).length
        ? `<script type="module" src="${asset("reading.js")}"></script>`
        : ""
    }`,
    e.language,
    e,
  );
}
