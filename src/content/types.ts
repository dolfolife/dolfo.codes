import authors from "../../data/authors.json" with { type: "json" };
import featured from "../../data/featured.json" with { type: "json" };
import groups from "../../data/groups.json" with { type: "json" };
import projectOrder from "../../data/projects.json" with { type: "json" };
import topics from "../../data/topics.json" with { type: "json" };
export { authors, featured, groups, projectOrder, topics };
export type Group = keyof typeof groups;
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
    | { type: "article"; group?: Group }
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
