import { evidenceReview } from "../src/review/evidence.ts";
import { fixture } from "./fixtures/assistance.ts";
import { loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import { generate } from "../src/build.ts";
import { homepageResponse } from "../src/preview.ts";
import {
  homepageApproval,
  homepageReviewFiles,
  renderHomepageReview,
} from "../src/review/homepage.ts";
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

Deno.test("icon button and responsive styles are confined to the private homepage", async () => {
  const report = await homepageInventory(entries, clock);
  const { files, manifest } = await generate(clock, entries);
  const path = "/assets/homepage-review.css";
  const styles = Deno.readFileSync(path.slice(1));
  const review = homepageReviewFiles(files, report, entries, styles);
  const get = (route: string) =>
    homepageResponse(review, new Request("http://127.0.0.1:8002" + route));
  const html = await get("/").text();
  const css = get(path);
  ensure(
    html.includes(`href="${path}"`) &&
      css.headers.get("content-type")?.startsWith("text/css") &&
      await css.text() === new TextDecoder().decode(styles),
    "Preview stylesheet",
  );
  ensure(
    !files.has(path) && !manifest.artifacts.includes(path) &&
      !new TextDecoder().decode(files.get("/index.html")).includes(path),
    "Public build excludes review styles",
  );
  const script = '<script src="/assets/theme.js"></script>';
  const button = html.match(/<button id="theme"[^>]*>[\s\S]*?<\/button>/)?.[0];
  ensure(
    html.includes(script) &&
      html.indexOf(script) < html.indexOf("/assets/site.css") &&
      button?.includes('type="button" aria-label="Dark mode"') &&
      button.includes('<svg aria-hidden="true"') &&
      button.includes('class="sun"') &&
      button.includes('class="moon"') && !button.replace(/<[^>]+>/g, "").trim(),
    "Early preference and native icon-only toggle",
  );
});

Deno.test("brief requires all six owner decisions for the reviewed inventory", async () => {
  const report = await homepageInventory(entries, clock);
  const day = "2026-12-23";
  const data = fixture("article-verified");
  const pending = evidenceReview(data);
  const reviewed = evidenceReview(data, {
    destination: "Fixture homepage",
    expectedBehavior: "Open panel",
    observedResult: "No change",
    developerAuthorizedOn: day,
    feasibility: "feasible",
    findings: "Verified fixture fix",
    ownerDecision: "repair",
    reviewedOn: day,
  });
  const owner = {
    leadershipOn: day,
    orderedProjectsOn: day,
    writingOn: day,
    writingReviewInstant: report.reviewedAt,
    visualDesignOn: day,
    visibilityExplanation: "Fixture excluded drafts",
    visibilityEvidence: "Fixture comparison",
    visibilityReviewedOn: day,
  };
  ensure(
    homepageApproval(report, pending, owner).status === "pending",
    "Missing evidence review",
  );
  for (const field of Object.keys(owner)) {
    ensure(
      homepageApproval(report, reviewed, { ...owner, [field]: " " }).status ===
        "pending",
      field,
    );
  }
  ensure(
    homepageApproval(report, reviewed, {
      ...owner,
      writingReviewInstant: "2026-12-22T00:00:00.000Z",
    }).status === "pending",
    "Stale writing",
  );
  ensure(
    homepageApproval(report, reviewed, owner).status === "approved",
    "Complete review",
  );
});
