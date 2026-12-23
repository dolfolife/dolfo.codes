import { loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import { renderHomepageReview } from "../src/review/homepage.ts";
import { homepageInventory } from "../src/review/inventory.ts";

const entries = loadCollection();
const clock = new Date("2026-12-23");

Deno.test("leadership introduction precedes grouped proposals, recent writing and About", async () => {
  const report = await homepageInventory(entries, clock);
  const html = renderHomepageReview(report, entries);
  const headings = [...html.matchAll(/<h([1-6])>(.*?)<\/h\1>/g)].map((m) =>
    m[1] + " " + m[2]
  );
  ensure(
    headings.join() === [
      "1 I’m Dolfo, a software engineering manager.",
      "2 Dolfo Codes",
      "3 Open source",
      "4 WorkChoir",
      "3 Products",
      "4 Monara",
      "4 AI Hub House",
      "2 Recent writing",
      "2 Dolfo About",
    ].join(),
    "Heading order",
  );
  ensure(
    html.includes("Private homepage proposal") &&
      html.includes(
        "I write about leading teams, delivering software and building with AI.",
      ) &&
      html.includes('href="/about/"') && !html.includes("Rodolfo"),
    "Proposed introduction and identity",
  );
  ensure(
    report.projects.every((p) =>
      html.includes(p.proposedSummary!) && html.includes(p.lifecycle)
    ) &&
      html.match(/Private draft/g)?.length === 2 &&
      html.includes("Availability unverified") &&
      !html.includes("aihub.house") &&
      html.includes('href="https://dev.monara.live/">Join the waitlist</a>') &&
      [...html.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]).join() ===
        report.projects.flatMap((p) => p.actions.map((a) => a.url)).join(),
    "Proposal copy and allowed actions",
  );
  ensure(
    html.includes("Why I built WorkChoir") &&
      html.includes(
        "How I use Docker Sandboxes to build my personal agentic platform",
      ) &&
      html.includes("2026-12-18</time> · Lab") &&
      html.match(/By Dolfo/g)?.length === 2 &&
      [...report.articles.older, ...report.articles.ineligible].every((a) =>
        !html.includes(a.title)
      ),
    "Recent writing only",
  );
});

Deno.test("empty sections do not substitute older writing or invented projects", async () => {
  const report = await homepageInventory(entries, new Date("2027-07-01"));
  ensure(report.articles.older.length > 0, "Expected older writing");
  const html = renderHomepageReview({ ...report, projects: [] }, entries);
  ensure(
    html.includes("No projects to review.") &&
      html.includes("No writing in this period.") && !html.includes("<li>") &&
      !html.includes("WorkChoir") && !html.includes("Open source"),
    "Empty sections",
  );
});

Deno.test("unclassified projects remain visible after products with escaped copy", async () => {
  const report = await homepageInventory(entries, clock);
  report.projects.push({
    ...report.projects[0],
    id: "fourth",
    title: "<Fourth>",
    group: "Unclassified",
    needsClassification: true,
    actions: [],
    proposedSummary: null,
    summary: "A & B",
  });
  const html = renderHomepageReview(report, entries);
  ensure(
    html.indexOf("Unclassified") > html.indexOf("AI Hub House") &&
      html.includes("&lt;Fourth&gt;") && html.includes("A &amp; B") &&
      html.includes("Editorial classification needed"),
    "Fourth project",
  );
});
