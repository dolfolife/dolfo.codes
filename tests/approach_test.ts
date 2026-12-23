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
    '<h2 id="decision" tabindex="-1">',
    'href="#approach">Back to approach',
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
    const decision = html.split('id="decision"')[1];
    ensure(
      decision.match(/<dd>Unknown<\/dd>/g)?.length === 6 &&
        decision.includes('href="/posts/">Browse writing') &&
        !decision.includes("Read the original") &&
        !decision.includes("Not reported"),
      "Unknown fields and index recovery",
    );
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

Deno.test("decision fields keep adjacent attribution, source locators, dates and recovery", () => {
  const data = fixture("article-verified");
  const article = data.articles[0];
  const base = data.profile!.approachClaims[0];
  article.situation = {
    ...base,
    id: "attempts",
    text: "Separate attempts",
    attribution: "author-assertion",
  };
  article.decision = {
    ...article.situation,
    id: "choice",
    text: "Proposed topic selection",
    supportLocator: "#the-handoff-im-designing",
  };
  article.alternatives = ["first", "second"].map((id) => ({
    ...base,
    id,
    text: "Test alternative " + id,
  }));
  article.benefit = { ...base, id: "gain", text: "Fixture <benefit>" };
  article.cost = {
    ...base,
    id: "cost",
    text: "Fixture & cost",
    supportLocator: "I want to make choosing a topic a separate action.",
  };
  article.outcome = { status: "not-reported", claim: null };
  const html = render(data);
  const parts = [
    'href="#decision"',
    'id="decision" tabindex="-1"',
    "Situation",
    'id="claim-attempts"',
    "Author’s account",
    docker.canonical + "#three-attempts-for-one-editorial-decision",
    "Choice",
    'id="claim-choice"',
    "Proposed topic selection",
    docker.canonical + "#the-handoff-im-designing",
    "Alternatives",
    "Test alternative first",
    "Test alternative second",
    "Benefit",
    "Fixture &lt;benefit&gt;",
    "Editorial interpretation",
    "Cost",
    'id="claim-cost" tabindex="-1"',
    "Fixture &amp; cost",
    "Editorial interpretation",
    'href="' + docker.canonical + '"',
    'Observed <time datetime="2026-12-21"',
    "“" + article.cost.supportLocator + "”",
    "Outcome",
    "Not reported in the original article",
    'href="' + docker.canonical + '">Read the original article',
    'href="#approach"',
    'href="/posts/"',
  ];
  let pos = -1;
  for (const part of parts) {
    pos = html.indexOf(part, pos + 1);
    ensure(pos >= 0, part);
  }
  article.outcome = {
    status: "reported",
    claim: { ...base, id: "result", text: "Fixture result" },
  };
  const reported = render(data);
  ensure(
    reported.includes('id="claim-result"') &&
      reported.includes("Fixture result") && !reported.includes("Not reported"),
    "Reported outcome",
  );
});
