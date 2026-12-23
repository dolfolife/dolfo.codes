import { inLab } from "../content/routes.ts";
import { authors, type Entry } from "../content/types.ts";
import { ensure } from "../content/validate.ts";
import { escape } from "../render/html.ts";
import type { homepageInventory } from "./inventory.ts";

type Report = Awaited<ReturnType<typeof homepageInventory>>;

function projectItem(project: Report["projects"][number]) {
  const notes = [project.lifecycle];
  if (project.visibility === "private" && project.status === "draft") {
    notes.push("Private draft");
  } else if (!project.eligible) {
    notes.push("Ineligible at review time");
  }
  if (project.availability === "unverified") {
    notes.push("Availability unverified");
  }
  if (project.needsClassification) {
    notes.push("Editorial classification needed");
  }
  const links = project.actions.map(({ label, url }) =>
    `<a href="${escape(url)}">${escape(label)}</a>`
  );
  return `<li><h4>${escape(project.title)}</h4>
<p class="meta">${escape(notes.join(" · "))}</p>
<p>${escape(project.proposedSummary ?? project.summary ?? "Summary needed")}</p>
${links.length ? `<div class="artifacts">${links.join(" ")}</div>` : ""}</li>`;
}

export function renderHomepageReview(
  report: Report,
  entries: readonly Entry[],
) {
  const groups = Map.groupBy(report.projects, (project) => project.group);
  const projects = Array.from(
    groups,
    ([group, items]) =>
      `<h3>${escape(group)}</h3><ul class="entries">${
        items.map(projectItem).join("")
      }</ul>`,
  );
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const writing = report.articles.recent.map((article) => {
    const entry = byId.get(article.id);
    ensure(
      entry?.type === "article" && article.eligible && article.publishedAt,
      "Invalid recent article",
    );
    const day = new Date(article.publishedAt).toISOString().slice(0, 10);
    return `<li><a href="${escape(entry.route)}">${escape(article.title)}</a>
<div class="meta">By ${
      escape(authors[entry.author].name)
    } · <time datetime="${day}">${day}</time>${
      inLab(entry) ? " · Lab" : ""
    }</div>
${article.summary ? `<p>${escape(article.summary)}</p>` : ""}</li>`;
  });

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dolfo · Private homepage proposal</title>
<link rel="stylesheet" href="/assets/site.css">
</head><body>
<main id="site:main">
<p class="eyebrow">Private homepage proposal · Pending owner review</p>
<p class="meta">Review clock · ${escape(report.reviewedAt)}</p>
<h1>I’m Dolfo, a software engineering manager.</h1>
<p class="lead">I write about leading teams, delivering software and building with AI.</p>
<section><h2>Dolfo Codes</h2>
${projects.join("") || "<p>No projects to review.</p>"}</section>
<section><h2>Recent writing</h2>
<p class="meta">${report.window.start} through ${report.window.end} UTC</p>
${
    writing.length
      ? `<ul class="entries">${writing.join("")}</ul>`
      : "<p>No writing in this period.</p>"
  }</section>
<section><h2>Dolfo About</h2>
<p>When does a teammate need advice, and when would a question help more?</p>
<a href="/about/">More about Dolfo</a></section>
</main></body></html>`;
}

export function homepageReviewFiles(
  published: ReadonlyMap<string, Uint8Array>,
  report: Report,
  entries: readonly Entry[],
) {
  const files = new Map(published);
  files.set(
    "/index.html",
    new TextEncoder().encode(renderHomepageReview(report, entries)),
  );
  return files;
}
