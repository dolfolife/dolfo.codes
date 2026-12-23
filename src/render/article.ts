import { authors, type Entry } from "../content/types.ts";
import { escape } from "./html.ts";
import type { Layout } from "./layout.ts";
import type { markdown } from "./markdown.ts";
import { contents, keepReading, rail, sections } from "./reading.ts";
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
  const cover = e.cover;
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
${
      cover
        ? `<figure><img src="${escape(cover.image)}" alt="${
          escape(cover.alt)
        }">${
          cover.caption
            ? `<figcaption>${escape(cover.caption)}</figcaption>`
            : ""
        }</figure>`
        : ""
    }
<section class="prose serif">${html}</section>
${
      e.references?.length
        ? `<h2>References</h2><ul>${
          e.references.map((url) =>
            `<li><a href="${escape(url)}">${escape(url)}</a></li>`
          ).join("")
        }</ul>`
        : ""
    }</article>
${
      more.length
        ? `<aside class="more"><h2>Keep reading</h2>${
          articles(more, false)
        }</aside>`
        : ""
    }
${
      hasCode || sections(headings).length
        ? '<script type="module" src="/assets/reading.js"></script>'
        : ""
    }`,
    e.language,
    e,
  );
}
