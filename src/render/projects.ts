import { asset } from "./assets.ts";
import { type Entry, lifecycleLabel, projectOrder } from "../content/types.ts";
import type { Layout } from "./layout.ts";
import { escape } from "./html.ts";
import type { markdown } from "./markdown.ts";
import { connections, cover, references, rows } from "./reading.ts";
import { articles } from "./topics.ts";

export type Project = Extract<Entry, { type: "project" }>;

// The owner's order. A project missing from the list goes last.
export function ordered(entries: Entry[]) {
  const place = (e: Entry) => {
    const index = projectOrder.indexOf(e.id);
    return index < 0 ? projectOrder.length : index;
  };
  return entries.filter((e) => e.type === "project").sort((a, b) =>
    place(a) - place(b)
  );
}

function status(e: Project) {
  const label = lifecycleLabel(e.lifecycle);
  return `<p class="status">${
    escape(label[0].toUpperCase() + label.slice(1))
  }</p>`;
}

// One link per project: its website, or its repository when it has none.
function mainLink(e: Project, style: string) {
  const url = e.website ?? e.repository;
  if (!url) return "";
  const label = e.website
    ? e.websitePurpose === "waitlist" ? "Join the waitlist" : "Website"
    : new URL(url).hostname === "github.com"
    ? "GitHub repository"
    : "Repository";
  return `<p><a class="${style}" href="${escape(url)}">${label}</a></p>`;
}

// Names only the projects on the page, so a private draft stays unmentioned.
export function codesDescription(entries: Project[]) {
  const names = entries.map((e) => e.title);
  const last = names.pop();
  return `What I’m building: ${
    names.length ? names.join(", ") + " and " + last : last
  }, and where ${names.length ? "each one" : "it"} stands.`;
}

export function projectList(entries: Project[]) {
  return `<ul class="list">${
    entries.map((e) =>
      `<li><h3><a href="${escape(e.route)}">${escape(e.title)}</a></h3>${
        status(e)
      }${e.summary ? `<p>${escape(e.summary)}</p>` : ""}${
        mainLink(e, "action")
      }</li>`
    ).join("")
  }</ul>`;
}

export function projects(layout: Layout, entries: Project[]) {
  return layout(
    "/projects/",
    "Dolfo Codes",
    `<h1 class="name">Dolfo <b>Codes</b></h1>${
      entries.map((e) =>
        `<section class="row"><div><h2><a href="${escape(e.route)}">${
          escape(e.title)
        }</a></h2>${status(e)}</div><div>${
          e.summary ? `<p>${escape(e.summary)}</p>` : ""
        }${mainLink(e, "action")}</div></section>`
      ).join("")
    }`,
    "en",
    undefined,
    codesDescription(entries),
  );
}

export function project(
  layout: Layout,
  e: Project,
  { html, hasCode }: Awaited<ReturnType<typeof markdown>>,
  entries: Entry[],
) {
  const linked = connections(e);
  const others = entries.filter((o) => o.id !== e.id);
  const more = [
    ...new Set([
      ...linked.flatMap((id) => others.filter((o) => o.id === id)),
      ...others.filter((o) => connections(o).includes(e.id)),
    ]),
  ];
  const original = entries.find((item) => item.id === e.translationOf);
  return layout(
    e.route,
    e.title,
    `<article class="project"><header><a class="back" href="/projects/">Dolfo Codes</a>
<h1>${escape(e.title)}</h1>${status(e)}${
      e.summary ? `<p class="lead">${escape(e.summary)}</p>` : ""
    }
${original ? `<p><a href="${original.route}">Original version</a></p>` : ""}
${mainLink(e, "primary")}</header>
${cover(e)}
${rows(html)}
${references(e)}</article>
${
      more.length
        ? `<aside class="more"><h2>Related ${
          more.every((o) => o.type === "article") ? "articles" : "work"
        }</h2>${articles(more, false)}</aside>`
        : ""
    }
${
      hasCode
        ? `<script type="module" src="${asset("reading.js")}"></script>`
        : ""
    }`,
    e.language,
    e,
  );
}
