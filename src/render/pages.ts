import { external } from "../content/routes.ts";
import { mirrorPath } from "../knowledge/markdown.ts";
import { authors, type Entry } from "../content/types.ts";
import { escape } from "./html.ts";
import { projectDetails } from "./projects.ts";
import { limitations } from "./lab.ts";
import { introduction, type Layout } from "./layout.ts";
import { contents, related } from "./reading.ts";
import { date, hubs, list, topicLinks } from "./topics.ts";
import type { markdown } from "./markdown.ts";

function picks(posts: Entry[], ids: string[]) {
  return ids.flatMap((id) => posts.filter((e) => e.id === id));
}
function profileLinks(author: Entry["author"]) {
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
export function home(
  layout: Layout,
  posts: Entry[],
  projects: Entry[],
  lab: Entry[],
  about: boolean,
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
<p>Email me at <a href="mailto:me@dolfo.codes">me@dolfo.codes</a>, or find me on ${
      profileLinks("dolfo").join(" and ")
    }.</p>
${
      about
        ? '<p>More about me in <a href="/about/">Dolfo About</a>.</p>'
        : ""
    }</div>`,
  );
}
export function writing(layout: Layout, posts: Entry[]) {
  const selected = picks(posts, [
    "delivery-modes",
    "workchoir-origin",
    "docker-sandboxes",
    "mentoring",
    "tdd",
  ]);
  const topics = topicLinks(hubs(posts).map((g) => g.id));
  return layout(
    "/posts/",
    "Writing",
    `<h1>Writing</h1>
 <p><a href="/posts/archive/">Chronological archive →</a></p>
 <h2>Start here</h2>${list(selected.length ? selected : posts.slice(0, 3))}
 ${topics ? `<h2>Browse by topic</h2>${topics}` : ""}`,
  );
}
export function archive(layout: Layout, posts: Entry[]) {
  return layout(
    "/posts/archive/",
    "Writing archive",
    `<a href="/posts/">Writing</a><h1>Writing archive</h1>${list(posts, true)}`,
  );
}
function aboutSections(e: Entry, entries: Entry[]) {
  const projects = entries.filter((item) => item.type === "project");
  const writing = picks(entries.filter((p) => p.type === "article"), [
    "mentoring",
    "delivery-modes",
    "docker-sandboxes",
  ]);
  return `<p class="artifacts">${profileLinks(e.author).join(" ")}</p>
 ${projects.length ? `<h2>Projects</h2>${list(projects)}` : ""}
 ${writing.length ? `<h2>Selected writing</h2>${list(writing)}` : ""}`;
}

export function resource(
  layout: Layout,
  e: Entry,
  rendered: Awaited<ReturnType<typeof markdown>>,
  entries: Entry[],
) {
  const { html, headings, content, hasCode } = rendered;
  const minutes = Math.ceil(content.trim().split(/\s+/).length / 220);
  const more = related(e, entries);
  const parent = e.type === "article"
    ? '<a href="/posts/">Writing</a>'
    : e.type === "project"
    ? '<a href="/projects/">Projects</a>'
    : e.type === "page"
    ? ""
    : `<a href="/lab/">Lab</a> · ${
      e.type === "experiment" ? "Experiment" : "Playbook"
    }`;
  const path = mirrorPath(e);
  const cover = e.cover;
  return layout(
    e.route,
    e.title,
    `<article><header>${parent}
 <h1>${escape(e.title)}</h1>${
      e.summary ? `<p class="lead">${escape(e.summary)}</p>` : ""
    }
 ${e.type === "project" ? projectDetails(e) : ""}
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
 ${
      path
        ? `<p><a href="${path}" type="text/markdown">Read Markdown</a></p>`
        : ""
    }
 ${topicLinks(e.topics)}</header>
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
 ${contents(headings)}
 ${
      html
        ? `<section class="prose${
          e.type === "article" ? " serif" : ""
        }">${html}</section>`
        : ""
    }
 ${limitations(e)}
 ${e.route === "/about/" ? aboutSections(e, entries) : ""}
 ${
      e.references?.length
        ? `<h2>References</h2><ul>${
          e.references.map((url) =>
            `<li><a href="${escape(url)}">${escape(url)}</a></li>`
          ).join("")
        }</ul>`
        : ""
    }
 </article>
 ${more.length ? `<aside><h2>Related work</h2>${list(more, true)}</aside>` : ""}
 ${hasCode ? '<script type="module" src="/assets/reading.js"></script>' : ""}`,
    e.language,
    e,
  );
}
