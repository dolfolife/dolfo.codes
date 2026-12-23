import { authors, type Entry, groups } from "../content/types.ts";
import { about } from "./about.ts";
import { article } from "./article.ts";
import { escape } from "./html.ts";
import { project } from "./projects.ts";
import { limitations } from "./lab.ts";
import { contactLine, introduction, type Layout } from "./layout.ts";
import { contents, cover, references, related } from "./reading.ts";
import { articles, date, list } from "./topics.ts";
import type { markdown } from "./markdown.ts";

function picks(posts: Entry[], ids: string[]) {
  return ids.flatMap((id) => posts.filter((e) => e.id === id));
}
export function home(
  layout: Layout,
  posts: Entry[],
  projects: Entry[],
  lab: Entry[],
  hasAbout: boolean,
) {
  const selected = projects.length
    ? projects.slice(0, 3)
    : picks(posts, ["workchoir-origin"]);
  const practical = lab.slice(0, 2);
  const recent = posts.filter((e) =>
    !selected.includes(e) && !practical.includes(e)
  ).slice(0, 3);
  return layout(
    "/",
    "Home",
    `<div class="intro"><h1>I lead software teams, and I still build.</h1>
<p class="lead">${escape(introduction)}</p>
<div class="topics"><a class="primary" href="/posts/">Read Dolfo Writes</a>
${projects.length ? '<a href="/projects/">Explore Dolfo Codes</a>' : ""}
<a href="#contact">Get in touch</a></div></div>
${
      selected.length
        ? `<h2>${
          projects.length ? "Selected projects" : "Building in public"
        }</h2>${list(selected)}`
        : ""
    }
${recent.length ? `<h2>Recent writing</h2>${list(recent, true)}` : ""}
<a href="/posts/">Explore writing →</a>
${
      lab.length
        ? `<h2>From the Lab</h2>${
          list(practical)
        }<a href="/lab/">Explore the Lab →</a>`
        : ""
    }
<div class="contact"><h2 id="contact" tabindex="-1">Get in touch</h2>
<p>${contactLine()}</p>
${
      hasAbout
        ? '<p>More about me in <a href="/about/">Dolfo About</a>.</p>'
        : ""
    }</div>`,
  );
}
export function writing(layout: Layout, posts: Entry[]) {
  const section = (title: string, entries: Entry[]) =>
    entries.length
      ? `<section><h2>${escape(title)}</h2>${articles(entries)}</section>`
      : "";
  const grouped = (id?: string) =>
    posts.filter((e) => e.type === "article" && e.group === id);
  return layout(
    "/posts/",
    "Dolfo Writes",
    `<h1 class="name">Dolfo <b>Writes</b></h1>
<div class="groups">${
      Object.entries(groups).map(([id, title]) => section(title, grouped(id)))
        .join("")
    }${section("No group yet", grouped())}</div>`,
  );
}
export function resource(
  layout: Layout,
  e: Entry,
  rendered: Awaited<ReturnType<typeof markdown>>,
  entries: Entry[],
) {
  if (e.type === "article") return article(layout, e, rendered, entries);
  if (e.type === "project") return project(layout, e, rendered, entries);
  if (e.route === "/about/") {
    return about(
      layout,
      e,
      rendered,
      entries.some((p) => p.type === "project"),
    );
  }
  const { html, headings, content, hasCode } = rendered;
  const minutes = Math.ceil(content.trim().split(/\s+/).length / 220);
  const more = related(e, entries);
  const parent = e.type === "page"
    ? ""
    : `<a href="/lab/">Lab</a> · ${
      e.type === "experiment" ? "Experiment" : "Playbook"
    }`;
  return layout(
    e.route,
    e.title,
    `<article><header>${parent}
 <h1>${escape(e.title)}</h1>${
      e.summary ? `<p class="lead">${escape(e.summary)}</p>` : ""
    }
 ${
      e.translationOf
        ? `<p><a href="${
          entries.find((item) => item.id === e.translationOf)!.route
        }">Original version</a></p>`
        : ""
    }
 <p class="meta">By ${escape(authors[e.author].name)}${
      e.publishedAt ? " · Published " + date(e.publishedAt) : ""
    }${e.updatedAt ? " · Updated " + date(e.updatedAt) : ""}${
      e.type === "page" || !html ? "" : ` · ${minutes} min read`
    }</p>
</header>
 ${cover(e)}
 ${contents(headings)}
 ${html ? `<section class="prose">${html}</section>` : ""}
 ${limitations(e)}
 ${references(e)}
 </article>
 ${more.length ? `<aside><h2>Related work</h2>${list(more, true)}</aside>` : ""}
 ${hasCode ? '<script type="module" src="/assets/reading.js"></script>' : ""}`,
    e.language,
    e,
  );
}
