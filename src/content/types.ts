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
] as const;
export type Metadata =
  & Common
  & (
    | { type: "article" }
    | {
      type: "project";
      lifecycle: typeof lifecycles[number];
      repository?: string;
      documentation?: string;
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
