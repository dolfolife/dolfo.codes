import { selectPreview, selectPublic } from "../src/content/eligibility.ts";
import {
  evidenceFingerprint,
  resolveEvidence,
} from "../src/content/evidence.ts";
import type {
  Entry,
  EvidenceClaim,
  EvidenceRegistry,
} from "../src/content/types.ts";
import { ensure } from "../src/content/validate.ts";

const clock = new Date("2026-12-22");
const entry: Entry = {
  version: 1,
  id: "example",
  type: "article",
  slug: "example",
  author: "dolfo",
  language: "en",
  topics: ["quality"],
  title: "Example",
  summary: "A test summary.",
  status: "published",
  visibility: "public",
  markdownApproved: false,
  publishedAt: "2026-12-18",
  route: "/posts/example/",
  canonical: "https://dolfo.codes/posts/example/",
  body: "## The choice\n\nWe chose a queue.",
};
const revision = "r1";
const claim: EvidenceClaim = {
  id: "choice",
  revision,
  text: "We chose a queue.",
  attribution: "author-assertion",
  sourceIds: ["original"],
  supportLocator: "#the-choice",
  status: "verified-from-source",
};
async function fixture(): Promise<EvidenceRegistry> {
  const observedAt = "2026-12-20";
  return {
    version: "0.2.0",
    revision,
    approvalRef: "fixture-review",
    profile: {
      id: "dolfo",
      revision,
      displayName: "Example",
      role: "Writer",
      bio: null,
      reviewedAt: "2026-12-21",
      evidenceIds: ["home", "original"],
      approachClaims: [{
        ...claim,
        id: "approach",
        attribution: "editorial-interpretation",
        supportLocator: "chose a queue",
      }],
    },
    sources: [
      {
        id: "home",
        revision,
        entryId: null,
        fingerprint: null,
        title: "Home",
        url: "https://dolfo.codes/",
        observedAt,
        kind: "homepage",
        verification: "snapshot-only",
        supportScope: "Identity only.",
      },
      {
        id: "original",
        revision,
        entryId: entry.id,
        fingerprint: await evidenceFingerprint(entry, true),
        title: entry.title,
        url: entry.canonical,
        observedAt,
        kind: "original-article",
        verification: "article-text-checked",
        supportScope: "Choice only.",
      },
    ],
    articles: [{
      id: entry.id,
      revision,
      sourceId: "original",
      verification: "article-verified",
      situation: null,
      decision: structuredClone(claim),
      alternatives: [],
      benefit: null,
      cost: null,
      outcome: { status: "not-reported", claim: null },
      relatedEvidenceIds: [],
    }],
  };
}
async function rejects(
  selection: Awaited<ReturnType<typeof selectPublic>>,
  data: unknown,
  expected: string,
) {
  try {
    await resolveEvidence(selection, data);
  } catch (error) {
    if (String(error).includes(expected)) return;
    throw error;
  }
  throw Error("Expected " + expected);
}

Deno.test("empty registry withholds copy and verified records share public fields and citations", async () => {
  const selection = await selectPublic([entry], clock);
  const empty = await resolveEvidence(selection);
  ensure(
    empty.profile === null && !empty.articles.length && !empty.sources.length,
    "Unexpected approved evidence",
  );
  const data = await fixture();
  const result = await resolveEvidence(selection, data);
  const a = result.articles[0];
  ensure(
    a.canonicalUrl === entry.canonical && a.title === entry.title &&
      a.authorId === result.profile?.id &&
      a.summary === entry.summary && a.modifiedAt === null &&
      a.publishedAt === entry.publishedAt && a.topics[0] === "quality" &&
      a.outcome.status === "not-reported" && a.outcome.claim === null &&
      a.cost === null &&
      a.decision?.revision === result.revision &&
      result.profile.approachClaims[0].sourceIds[0] === result.sources[1].id &&
      !/fingerprint|fixture-review/.test(JSON.stringify(result)),
    "Wrong evidence projection",
  );
  data.articles[0].outcome = {
    status: "reported",
    claim: { ...claim, id: "result" },
  };
  ensure(
    (await resolveEvidence(selection, data)).articles[0].outcome.claim?.id ===
      "result",
    "Missing outcome",
  );
});

Deno.test("index-only and unavailable originals preserve unknowns and reject substantive claims", async () => {
  const selection = await selectPublic([entry], clock);
  for (const index of [true, false]) {
    const data = await fixture();
    const source = data.sources[1], article = data.articles[0];
    data.profile!.approachClaims = [];
    data.profile!.evidenceIds = ["home"];
    article.outcome = { status: "unknown", claim: null };
    article.verification = index ? "index-only" : "unavailable";
    if (index) {
      source.url = "https://dolfo.codes/posts/";
      source.kind = "index";
      source.verification = "snapshot-only";
      source.fingerprint = await evidenceFingerprint(entry, false);
    } else source.verification = "unavailable";
    await rejects(selection, data, "checked original");
    article.decision = null;
    const a = (await resolveEvidence(selection, data)).articles[0];
    ensure(
      a.canonicalUrl === null && a.summary === (index ? entry.summary : null) &&
        a.outcome.status === "unknown" && a.outcome.claim === null,
      "Unsupported fallback",
    );
    article.outcome = { status: "not-reported", claim: null };
    await rejects(selection, data, "Invalid evidence outcome");
  }
});

Deno.test("reject broken approval, dates, destination, provenance, locators and revisions", async () => {
  const selection = await selectPublic([entry], clock);
  const cases: [string, (d: EvidenceRegistry) => void][] = [
    ["approval", (d) => d.approvalRef = null],
    ["Invalid date", (d) => d.profile!.reviewedAt = "2026-02-29"],
    ["Invalid date", (d) => d.sources[0].observedAt = "2026-13-01"],
    ["after review", (d) => d.sources[1].observedAt = "2026-12-22"],
    ["Duplicate evidence ID", (d) => d.articles[0].decision!.id = "approach"],
    ["Duplicate evidence ID", (d) => d.sources.push(d.sources[0])],
    ["Mixed", (d) => d.sources[0].revision = "r2"],
    ["Mixed", (d) => d.articles[0].decision!.revision = "r2"],
    ["Mixed", (d) => d.articles[0].revision = "r2"],
    ["destination", (d) => d.sources[1].url = "javascript:alert(1)"],
    [
      "destination",
      (d) => d.sources[1].url = "https://dolfo.codes/posts/other/",
    ],
    ["destination", (d) => d.sources[1].title = "Other"],
    [
      "Invalid evidence fields",
      (d) =>
        Object.assign(d.articles[0], { canonicalUrl: "https://example.org/" }),
    ],
    ["references", (d) => d.articles[0].decision!.sourceIds = []],
    ["Unrelated", (d) => d.articles[0].decision!.sourceIds = ["home"]],
    ["locator", (d) => d.articles[0].decision!.supportLocator = "#obsolete"],
    [
      "locator",
      (d) => d.profile!.approachClaims[0].supportLocator = "missing text",
    ],
    ["Invalid related", (d) => d.articles[0].relatedEvidenceIds = ["home"]],
    [
      "Invalid evidence outcome",
      (d) => Object.assign(d.articles[0].outcome, { claim }),
    ],
  ];
  for (const [expected, edit] of cases) {
    const data = await fixture();
    edit(data);
    await rejects(selection, data, expected);
  }
  await rejects(
    await selectPublic([{ ...entry, body: entry.body + " More." }], clock),
    await fixture(),
    "Stale evidence revision",
  );
});

Deno.test("private, preview-only, scheduled and expired articles cannot supply sources", async () => {
  const draft: Entry = { ...entry, status: "draft", visibility: "private" };
  const data = await fixture();
  const preview = await selectPreview([draft], clock, draft.id);
  await rejects(preview.published, data, "Missing public evidence");
  for (
    const excluded of [
      draft,
      { ...entry, status: "archived", visibility: "private" } as Entry,
      { ...entry, publishedAt: "2026-12-23" },
      { ...entry, updatedAt: "2026-12-23" },
      { ...entry, expiresAt: "2026-12-22" },
    ]
  ) {
    await rejects(
      await selectPublic([excluded], clock),
      data,
      "Missing public evidence",
    );
  }
});
