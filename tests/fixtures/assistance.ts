import { loadCollection } from "../../src/content/collection.ts";
import { selectPublic } from "../../src/content/eligibility.ts";
import type {
  PublicEvidence,
  ResolvedArticle,
} from "../../src/content/types.ts";

const { records } = await selectPublic(
  loadCollection(),
  new Date("2026-12-22"),
);
export const posts = records.filter((e) => e.type === "article");
export const docker = posts.find((e) => e.id === "docker-sandboxes")!;
export const related = posts.find((e) => e.id === "workchoir-origin")!;
export function fixture(
  state: ResolvedArticle["verification"],
): PublicEvidence {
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

export function complete() {
  const data = fixture("article-verified");
  const article = data.articles[0];
  const base = data.profile!.approachClaims[0];
  article.decision = { ...base, id: "choice", text: "Fixture <choice>" };
  article.benefit = { ...base, id: "benefit" };
  article.cost = { ...base, id: "cost" };
  return data;
}

export const selection = {
  revision: "fixture",
  claimIds: ["handoff", "choice", "benefit", "cost"],
};

export function offline() {
  const calls: {
    signal: AbortSignal;
    reply: (value: typeof selection | "unavailable" | "gap") => void;
    fail: () => void;
  }[] = [];
  return {
    calls,
    ask: (_question: string, _revision: string, signal: AbortSignal) =>
      new Promise<typeof selection | "unavailable" | "gap">((reply, fail) =>
        calls.push({ signal, reply, fail })
      ),
  };
}
