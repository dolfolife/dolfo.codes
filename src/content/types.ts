import authors from "../../data/authors.json" with { type: "json" };
import topics from "../../data/topics.json" with { type: "json" };
export { authors, topics };
export type Topic = keyof typeof topics;
interface Common {
  version: 1;
  id: string;
  slug: string;
  title: string;
  summary?: string;
  language: string;
  author: keyof typeof authors;
  publishedAt?: string;
  updatedAt?: string;
  expiresAt?: string;
  status: "draft" | "published" | "archived";
  visibility: "private" | "public";
  markdownApproved: boolean;
  topics: Topic[];
  tags?: string[];
  related?: string[];
  projects?: string[];
  translationOf?: string;
  references?: string[];
  cover?: { image: string; alt: string; caption?: string };
}
export const lifecycles = [
  "idea",
  "exploring",
  "prototype",
  "active",
  "maintained",
  "archived",
  "early-pre-release",
  "beta",
  "private-beta",
  "in-development",
] as const;

export function lifecycleLabel(value: typeof lifecycles[number]) {
  switch (value) {
    case "early-pre-release":
      return "early pre-release";
    case "private-beta":
      return "private beta";
    case "in-development":
      return "in development";
    default:
      return value;
  }
}
export type Metadata =
  & Common
  & (
    | { type: "article" }
    | {
      type: "project";
      lifecycle: typeof lifecycles[number];
      repository?: string;
      documentation?: string;
      website?: string;
      websitePurpose?: "waitlist";
    }
    | { type: "experiment"; limitations?: string }
    | { type: "playbook" }
    | { type: "page" }
  );
export type Entry = Metadata & {
  body: string;
  route: string;
  canonical: string;
};

export function isSummaryOnlyProject(entry: Entry) {
  return entry.type === "project" && !entry.body.trim();
}

export interface EvidenceClaim {
  id: string;
  revision: string;
  text: string;
  attribution: "author-assertion" | "editorial-interpretation";
  sourceIds: string[];
  supportLocator: string;
  status: "verified-from-source";
}

export interface EvidenceSource {
  id: string;
  revision: string;
  entryId: string | null;
  fingerprint: string | null;
  url: string;
  title: string;
  kind: "homepage" | "index" | "original-article";
  observedAt: string;
  supportScope: string;
  verification: "snapshot-only" | "article-text-checked" | "unavailable";
}

export interface EvidenceProfile {
  id: keyof typeof authors;
  revision: string;
  displayName: string;
  role: string;
  bio: string | null;
  reviewedAt: string | null;
  evidenceIds: string[];
  approachClaims: EvidenceClaim[];
}

export interface EvidenceArticle {
  id: string;
  revision: string;
  sourceId: string;
  verification: "index-only" | "article-verified" | "unavailable";
  situation: EvidenceClaim | null;
  decision: EvidenceClaim | null;
  alternatives: EvidenceClaim[];
  benefit: EvidenceClaim | null;
  cost: EvidenceClaim | null;
  outcome:
    | { status: "reported"; claim: EvidenceClaim }
    | { status: "unknown" | "not-reported"; claim: null };
  relatedEvidenceIds: string[];
}

export interface EvidenceRegistry {
  version: "0.2.0";
  revision: string;
  approvalRef: string | null;
  profile: EvidenceProfile | null;
  articles: EvidenceArticle[];
  sources: EvidenceSource[];
}

export interface ResolvedArticle extends EvidenceArticle {
  title: string;
  authorId: Entry["author"];
  canonicalUrl: string | null;
  publishedAt: string | null;
  modifiedAt: string | null;
  topics: Topic[];
  summary: string | null;
}

export interface PublicEvidence {
  version: EvidenceRegistry["version"];
  revision: string;
  profile: EvidenceProfile | null;
  articles: ResolvedArticle[];
  sources: Omit<EvidenceSource, "fingerprint">[];
}
