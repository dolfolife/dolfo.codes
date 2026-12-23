import { type Entry, lifecycleLabel, projectOrder } from "../content/types.ts";
import type { Layout } from "./layout.ts";
import { escape } from "./html.ts";
import type { markdown } from "./markdown.ts";
import { connections, cover, references } from "./reading.ts";
import { articles } from "./topics.ts";

type Project = Extract<Entry, { type: "project" }>;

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

// Puts each main heading beside its own text on wide screens.
function rows(html: string) {
  return html.split(/(?=<h2[ >])/).filter((part) => part.trim()).map((part) => {
    const end = part.startsWith("<h2") ? part.indexOf("</h2>") + 5 : 0;
    return `<section class="row">${part.slice(0, end)}<div class="prose">${
      part.slice(end)
    }</div></section>`;
  }).join("");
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
${hasCode ? '<script type="module" src="/assets/reading.js"></script>' : ""}`,
    e.language,
    e,
  );
}
