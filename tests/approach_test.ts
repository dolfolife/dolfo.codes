import { loadCollection } from "../src/content/collection.ts";
import { selectPublic } from "../src/content/eligibility.ts";
import type { PublicEvidence, ResolvedArticle } from "../src/content/types.ts";
import { ensure } from "../src/content/validate.ts";
import { layout } from "../src/render/layout.ts";
import { home } from "../src/render/pages.ts";

const { records } = await selectPublic(
  loadCollection(),
  new Date("2026-12-22"),
);
const posts = records.filter((e) => e.type === "article");
const docker = posts.find((e) => e.id === "docker-sandboxes")!;
const related = posts.find((e) => e.id === "workchoir-origin")!;
function fixture(state: ResolvedArticle["verification"]): PublicEvidence {
  const verified = state === "article-verified";
  const index = state === "index-only";
  const revision = "fixture";
  const base = {
    revision,
    observedAt: "2026-12-21",
    supportScope: "Test scope <only>",
  };
  return {
    version: "0.2.0",
    revision,
    profile: {
      revision,
      id: "dolfo",
      displayName: "Example & Co",
      role: "Writer",
      bio: null,
      reviewedAt: null,
      evidenceIds: verified ? ["home", "original"] : ["home"],
      approachClaims: verified
        ? [{
          revision,
          id: "handoff",
          text: "A test claim.",
          attribution: "editorial-interpretation",
          sourceIds: ["original"],
          supportLocator: "#three-attempts-for-one-editorial-decision",
          status: "verified-from-source",
        }]
        : [],
    },
    articles: [{
      revision,
      id: docker.id,
      authorId: "dolfo",
      title: docker.title,
      topics: docker.topics,
      canonicalUrl: verified ? docker.canonical : null,
      publishedAt: docker.publishedAt!,
      modifiedAt: null,
      summary: state === "unavailable" ? null : docker.summary!,
      verification: state,
      sourceId: index ? "index" : "original",
      situation: null,
      decision: null,
      cost: null,
      benefit: null,
      alternatives: [],
      outcome: { status: "unknown", claim: null },
      relatedEvidenceIds: verified ? ["related"] : [],
    }],
    sources: [
      {
        ...base,
        id: "home",
        entryId: null,
        kind: "homepage",
        title: "Home",
        url: "https://dolfo.codes/",
        verification: "snapshot-only",
      },
      {
        ...base,
        id: index ? "index" : "original",
        entryId: docker.id,
        kind: index ? "index" : "original-article",
        title: index ? "Writing" : docker.title,
        url: index ? "https://dolfo.codes/posts/" : docker.canonical,
        verification: index
          ? "snapshot-only"
          : verified
          ? "article-text-checked"
          : "unavailable",
      },
      ...(verified
        ? [{
          ...base,
          id: "related",
          entryId: related.id,
          kind: "original-article" as const,
          title: related.title,
          url: related.canonical,
          verification: "article-text-checked" as const,
        }]
        : []),
    ],
  };
}
function render(data: PublicEvidence) {
  return home(layout, posts, [], [docker], data);
}

Deno.test("verified example follows cited claims and precedes its source, related writing and profile", () => {
  const html = render(fixture("article-verified"));
  const parts = [
    'id="approach"',
    'id="claim-handoff"',
    "Editorial interpretation",
    docker.canonical + "#three-attempts-for-one-editorial-decision",
    'href="#example"',
    "Browse writing",
    'aria-hidden="true"><b>Research',
    '<h2 class="eyebrow" id="example"',
    `<h3><a href="${docker.canonical}">${docker.title}</a></h3>`,
    "Published <time",
    docker.summary!,
    "<aside",
    "Original article",
    "Test scope &lt;only&gt;",
    "Source · " + docker.title,
    "Observed <time",
    "Related writing",
    related.canonical,
    "About Example &amp; Co",
    "Recent writing",
    "Explore the Lab",
  ];
  let pos = -1;
  for (const part of parts) {
    pos = html.indexOf(part, pos + 1);
    ensure(pos >= 0, part);
  }
  ensure(
    !html.includes('href="' + docker.route + '"') &&
      !html.includes('href="' + related.route + '"') &&
      html.match(/<h1\b/g)?.length === 1,
    "No duplicate selections",
  );
});
Deno.test("index-only and unavailable examples retain title and recovery without unsupported links or claims", () => {
  for (const state of ["index-only", "unavailable"] as const) {
    const html = render(fixture(state));
    ensure(
      html.includes("<h3>" + docker.title + "</h3>") &&
        !html.includes(docker.route) && !html.includes("Related writing") &&
        !html.includes("How I approach"),
      state,
    );
    ensure(
      state === "index-only"
        ? html.includes("Index only") &&
          html.includes('href="https://dolfo.codes/posts/">Find this title')
        : html.includes("Original unavailable") &&
          html.includes("Browse other writing") &&
          !html.includes(docker.summary!) && !html.includes("handoff"),
      "Recovery",
    );
  }
});
