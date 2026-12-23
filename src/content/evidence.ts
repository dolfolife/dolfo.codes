import registry from "../../data/evidence.json" with { type: "json" };
import { markdown } from "../render/markdown.ts";
import type { selectPublic } from "./eligibility.ts";
import { identifier, origin } from "./routes.ts";
import {
  authors,
  type Entry,
  type EvidenceClaim,
  type EvidenceRegistry,
  type EvidenceSource,
  type PublicEvidence,
  type ResolvedArticle,
} from "./types.ts";
import { ensure, instant } from "./validate.ts";

type Selection = Awaited<ReturnType<typeof selectPublic>>;

function exact(value: object, fields: string) {
  const keys = fields.split(" ");
  ensure(
    value && typeof value === "object" && !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((k) => Object.hasOwn(value, k)),
    "Invalid evidence fields: " + fields,
  );
}

function bounded(value: string, limit = 500) {
  ensure(
    typeof value === "string" && value.trim() === value && value.length > 0 &&
      value.length <= limit && !/\p{Cc}/u.test(value),
    "Invalid evidence text",
  );
}

function references(ids: string[], required = true) {
  ensure(
    Array.isArray(ids) && (!required || ids.length > 0) &&
      new Set(ids).size === ids.length,
    "Invalid evidence references",
  );
  ids.forEach(identifier);
}

// Bind review to the actual joined fields, including edits without an updatedAt.
export async function evidenceFingerprint(entry: Entry, includeBody: boolean) {
  const input = JSON.stringify([
    entry.id,
    entry.title,
    entry.canonical,
    entry.author,
    entry.publishedAt,
    entry.updatedAt,
    entry.topics,
    entry.summary,
    includeBody ? entry.body : null,
  ]);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return new Uint8Array(digest).toHex();
}

export async function resolveEvidence(
  published: Selection,
  input: unknown = registry,
): Promise<PublicEvidence> {
  // The JSON import has no runtime schema. Check every level before returning it.
  const data = input as EvidenceRegistry;
  exact(data, "version revision approvalRef profile articles sources");
  const { version, revision, approvalRef, profile, articles, sources } = data;
  identifier(revision);
  ensure(
    version === "0.2.0" && published.mode === "public" &&
      Array.isArray(articles) && Array.isArray(sources),
    "Invalid evidence registry",
  );
  if (profile === null) {
    ensure(
      approvalRef === null && !articles.length && !sources.length,
      "Missing evidence profile",
    );
    return { version, revision, profile, articles: [], sources: [] };
  }
  ensure(approvalRef !== null, "Missing evidence approval");
  bounded(approvalRef, 200);
  const ids = new Set<string>();
  function register(record: { id: string; revision: string }) {
    identifier(record.id);
    ensure(record.revision === revision, "Mixed evidence revisions");
    ensure(!ids.has(record.id), "Duplicate evidence ID " + record.id);
    ids.add(record.id);
  }
  exact(
    profile,
    "id revision displayName role bio reviewedAt evidenceIds approachClaims",
  );
  register(profile);
  ensure(
    Object.hasOwn(authors, profile.id) && Array.isArray(profile.approachClaims),
    "Invalid evidence profile",
  );
  bounded(profile.displayName, 100);
  bounded(profile.role, 150);
  if (profile.bio !== null) bounded(profile.bio);
  if (profile.reviewedAt !== null) {
    bounded(profile.reviewedAt, 32);
    instant(profile.reviewedAt);
  }
  references(profile.evidenceIds);

  const entries = new Map(published.records.map((e) => [e.id, e]));
  const targets = new Set<string>();
  const byId = new Map<string, EvidenceSource>();
  const originals = new Map<string, Awaited<ReturnType<typeof markdown>>>();
  const publicSources: PublicEvidence["sources"] = [];
  for (const source of sources) {
    exact(
      source,
      "id revision entryId fingerprint url title kind observedAt supportScope verification",
    );
    register(source);
    const { fingerprint, ...fields } = source;
    const { id, entryId, url, title, kind, observedAt, verification } = source;
    bounded(title);
    bounded(source.supportScope);
    bounded(observedAt, 32);
    const observed = instant(observedAt);
    ensure(
      !profile.reviewedAt || observed <= instant(profile.reviewedAt),
      "Evidence observed after review",
    );
    if (kind === "homepage") {
      ensure(
        entryId === null && fingerprint === null && url === origin + "/" &&
          verification === "snapshot-only",
        "Invalid homepage evidence",
      );
    } else {
      identifier(entryId);
      const entry = entries.get(entryId);
      ensure(
        entry?.type === "article" && entry.author === profile.id,
        "Missing public evidence article",
      );
      const original = kind === "original-article";
      ensure(
        original
          ? url === entry.canonical && title === entry.title &&
            (verification === "article-text-checked" ||
              verification === "unavailable")
          : kind === "index" && url === origin + "/posts/" &&
            verification === "snapshot-only",
        "Invalid evidence destination or verification",
      );
      ensure(
        observed >= instant(entry.updatedAt ?? entry.publishedAt!),
        "Stale evidence observation",
      );
      ensure(
        fingerprint === await evidenceFingerprint(entry, original),
        "Stale evidence revision",
      );
      if (verification === "article-text-checked") {
        originals.set(
          id,
          await markdown(entry.id, entry.body, published.assets),
        );
      }
    }
    const target = kind + "/" + entryId;
    ensure(!targets.has(target), "Duplicate evidence target");
    targets.add(target);
    byId.set(id, source);
    publicSources.push(fields);
  }

  const used = new Set<string>();
  function lookup(id: string) {
    const source = byId.get(id);
    ensure(source, "Missing evidence source");
    used.add(id);
    return source;
  }
  const { evidenceIds } = profile;
  const support = evidenceIds.map(lookup);
  ensure(
    support.some((s) => s.kind === "homepage") &&
      support.every((s) => s.verification !== "unavailable"),
    "Invalid profile evidence",
  );

  function checkClaim(claim: EvidenceClaim, primary?: string) {
    exact(
      claim,
      "id revision text attribution sourceIds supportLocator status",
    );
    register(claim);
    bounded(claim.text);
    bounded(claim.supportLocator, 240);
    references(claim.sourceIds);
    ensure(
      claim.status === "verified-from-source" &&
        (claim.attribution === "author-assertion" ||
          claim.attribution === "editorial-interpretation"),
      "Invalid claim status or attribution",
    );
    ensure(
      primary
        ? claim.sourceIds.includes(primary)
        : claim.sourceIds.every((id) => evidenceIds.includes(id)),
      "Unrelated claim source",
    );
    for (const id of claim.sourceIds) {
      lookup(id);
      const original = originals.get(id);
      ensure(original, "Claim requires checked original");
      const locator = claim.supportLocator;
      ensure(
        locator.startsWith("#")
          ? original.headings.some((h) => "#" + h.id === locator)
          : original.content.replace(/\s+/g, " ").includes(locator),
        "Stale evidence locator " + claim.id,
      );
    }
  }
  for (const claim of profile.approachClaims) checkClaim(claim);
  const resolved: ResolvedArticle[] = [];
  for (const article of articles) {
    exact(
      article,
      "id revision sourceId verification situation decision alternatives benefit cost outcome relatedEvidenceIds",
    );
    register(article);
    const {
      id,
      sourceId,
      verification,
      outcome,
      alternatives,
      relatedEvidenceIds,
    } = article;
    const source = lookup(sourceId);
    const entry = entries.get(id);
    ensure(
      entry?.type === "article" && source.entryId === id &&
        Array.isArray(alternatives),
      "Invalid article evidence",
    );
    const verified = verification === "article-verified";
    ensure(
      verified
        ? originals.has(sourceId)
        : verification === "index-only"
        ? source.kind === "index"
        : verification === "unavailable" &&
          source.verification === "unavailable",
      "Inconsistent verification",
    );
    references(relatedEvidenceIds, false);
    for (const ref of relatedEvidenceIds) {
      ensure(
        lookup(ref).entryId !== id && originals.has(ref),
        "Invalid related evidence",
      );
    }
    exact(outcome, "status claim");
    if (outcome.status === "reported") {
      checkClaim(outcome.claim, sourceId);
    } else {
      ensure(
        outcome.claim === null && (outcome.status === "unknown" ||
          (verified && outcome.status === "not-reported")),
        "Invalid evidence outcome",
      );
    }
    for (
      const claim of [
        article.situation,
        article.decision,
        article.benefit,
        article.cost,
      ]
    ) {
      if (claim !== null) checkClaim(claim, sourceId);
    }
    for (const claim of alternatives) checkClaim(claim, sourceId);
    const summary = verification === "unavailable" ? null : entry.summary;
    if (summary !== null) {
      ensure(summary, "Missing evidence summary");
      bounded(summary);
    }
    resolved.push({
      ...article,
      title: entry.title,
      authorId: entry.author,
      canonicalUrl: verified ? entry.canonical : null,
      publishedAt: entry.publishedAt ?? null,
      modifiedAt: entry.updatedAt ?? null,
      topics: entry.topics,
      summary,
    });
  }
  ensure(used.size === sources.length, "Unused evidence source");
  return {
    version,
    revision,
    profile,
    articles: resolved,
    sources: publicSources,
  };
}
