import { decisionDate, type evidenceReview } from "./evidence.ts";
import { inLab } from "../content/routes.ts";
import { authors, type Entry } from "../content/types.ts";
import { ensure } from "../content/validate.ts";
import { escape } from "../render/html.ts";
import type { homepageInventory } from "./inventory.ts";

type Report = Awaited<ReturnType<typeof homepageInventory>>;

const stylesheet = "/assets/homepage-review.css";

const themeButton = `<button id="theme" type="button" aria-label="Dark mode">
<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<g class="sun"><circle cx="12" cy="12" r="4"/>
<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
<path class="moon" d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>
</svg>
</button>`;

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
  styled = true,
) {
  const groups = Map.groupBy(report.projects, (project) => project.group);
  const projects = Array.from(
    groups,
    ([group, items]) =>
      `<h3>${escape(group)}</h3><ul class="projects">${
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
<script src="/assets/theme.js"></script>
<link rel="stylesheet" href="/assets/site.css">
${styled ? `<link rel="stylesheet" href="${stylesheet}">` : ""}
</head><body>
<main id="site:main">
<header class="review-bar"><div>
<strong>Private homepage proposal · Pending owner review</strong>
<p class="meta">Review clock · ${escape(report.reviewedAt)}</p></div>
${styled ? themeButton : ""}</header>
<h1>I’m Dolfo, a software engineering manager.</h1>
<p class="lead">I write about leading teams, delivering software and building with AI.</p>
<section><h2>Dolfo Codes</h2>
${projects.join("") || "<p>No projects to review.</p>"}</section>
<section><h2>Recent writing</h2>
<p class="meta">${report.window.start} through ${report.window.end} UTC</p>
${
    writing.length
      ? `<ul class="writing">${writing.join("")}</ul>`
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
  styles?: Uint8Array,
) {
  const files = new Map(published);
  if (styles) files.set(stylesheet, styles);
  files.set(
    "/index.html",
    new TextEncoder().encode(renderHomepageReview(report, entries, !!styles)),
  );
  return files;
}

interface OwnerSignOff {
  leadershipOn: string;
  orderedProjectsOn: string;
  writingOn: string;
  writingReviewInstant: string;
  visualDesignOn: string;
  visibilityExplanation: string;
  visibilityEvidence: string;
  visibilityReviewedOn: string;
}

export function homepageApproval(
  report: Report,
  evidence: ReturnType<typeof evidenceReview>,
  decisions: Partial<OwnerSignOff> = {},
) {
  const owner = {
    leadershipOn: decisions.leadershipOn ?? null,
    orderedProjectsOn: decisions.orderedProjectsOn ?? null,
    writingOn: decisions.writingOn ?? null,
    writingReviewInstant: decisions.writingReviewInstant ?? null,
    visualDesignOn: decisions.visualDesignOn ?? null,
    visibilityExplanation: decisions.visibilityExplanation ?? null,
    visibilityEvidence: decisions.visibilityEvidence ?? null,
    visibilityReviewedOn: decisions.visibilityReviewedOn ?? null,
  };
  const checks = {
    leadership: decisionDate(owner.leadershipOn),
    orderedProjects: decisionDate(owner.orderedProjectsOn) &&
      !report.projects.some((project) => project.needsClassification),
    writing: decisionDate(owner.writingOn) &&
      owner.writingReviewInstant === report.reviewedAt &&
      owner.writingOn >= report.window.end,
    visualDesign: decisionDate(owner.visualDesignOn),
    visibility: decisionDate(owner.visibilityReviewedOn) &&
      !!owner.visibilityExplanation?.trim() &&
      !!owner.visibilityEvidence?.trim(),
    evidence: evidence.outcome === "repair" || evidence.outcome === "remove",
  };
  return {
    owner,
    checks,
    status: Object.values(checks).every(Boolean) ? "approved" : "pending",
  };
}
