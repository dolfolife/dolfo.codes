import { type Entry, type Topic } from "./types.ts";
import { ensure, validate } from "./validate.ts";
import { origin, routeFor } from "./routes.ts";

// Freeze IDs here until each source carries its own versioned metadata.
const legacy = new Map<string, [string, ...Topic[]]>([
  ["a-year-of-building-with-ai", ["ai-retrospective", "ai"]],
  ["building-my-personal-agentic-platform-with-docker-sandboxes", [
    "docker-sandboxes",
    "platform",
    "ai",
  ]],
  ["dei-use-case", ["hiring", "leadership"]],
  ["delegating-sponsoring", ["delegation", "leadership"]],
  ["hello-world", ["hello"]],
  ["introducing-workchoir", ["workchoir-origin", "building", "orchestration"]],
  ["mentoring-coaching-sponsorship", ["mentoring", "leadership"]],
  ["team-modes", ["delivery-modes", "delivery", "leadership"]],
  ["teamwork-collaboration", ["cohesion", "leadership"]],
  ["test-drive-development", ["tdd", "quality"]],
  ["weakness", ["weakness", "leadership"]],
]);
function adapt(path: string, header: string) {
  const page = path === "content/search.md";
  const slug = page
    ? "search"
    : /^content\/posts\/([a-z0-9-]+)\.md$/.exec(path)?.[1];
  const mapping = page ? ["search"] : legacy.get(slug ?? "");
  ensure(mapping, "New content requires JSON metadata");
  const [id, ...topics] = mapping;
  const m: Record<string, unknown> = {
    id,
    slug,
    topics,
    version: 1,
    language: "en",
    author: "dolfo",
    type: page ? "page" : "article",
    markdownApproved: false,
    status: "published",
    visibility: "public",
  };
  const seen = new Set<string>();
  const cover: Record<string, string> = {};
  for (const line of header.trimEnd().split("\n")) {
    const match = /^( {2})?([a-z]+):(?: (.+))?$/.exec(line);
    ensure(match, "Unsupported legacy line " + line);
    const [, indent, key, value] = match;
    ensure(!seen.has(key), "Duplicate legacy key");
    seen.add(key);
    if (indent) {
      ensure(
        m.cover && ["image", "alt", "caption"].includes(key) &&
          value?.startsWith('"'),
        "Invalid cover",
      );
      cover[key] = JSON.parse(value);
    } else if (key === "cover" && !value) m.cover = cover;
    else if (key === "title" || key === "description") {
      ensure(value?.startsWith('"'), "Expected quoted string");
      m[key === "title" ? key : "summary"] = JSON.parse(value);
    } else if (key === "date") m.publishedAt = value;
    else if (key === "draft" && value === "true") {
      m.status = "draft";
      m.visibility = "private";
    } else if (key === "tags" && /^\[[a-zA-Z ,]+\]$/.test(value)) {
      m.tags = value.slice(1, -1).split(", ");
    } else {ensure(
        (key === "draft" && value === "false") ||
          (key === "weight" && value === "1") ||
          (page && key === "layout" && value === '"search"'),
        "Unsupported legacy field " + key,
      );}
  }
  ensure(!page || seen.has("layout"), "Expected search layout");
  return m;
}
// JSON.parse accepts repeated keys and silently discards earlier publication decisions.
function jsonHeader(header: string): unknown {
  const value: unknown = JSON.parse(header);
  // Scan valid JSON only. Consume entire strings so quoted braces stay literal.
  const objects: Set<string>[] = [];
  for (
    const [token, key, colon] of header.matchAll(
      /("(?:\\.|[^"\\])*")\s*(:)?|[{}]/g,
    )
  ) {
    if (token === "{") objects.push(new Set());
    else if (token === "}") objects.pop();
    else if (colon) {
      const name: string = JSON.parse(key);
      const keys = objects.at(-1)!;
      ensure(!keys.has(name), "Duplicate JSON field " + name);
      keys.add(name);
    }
  }
  return value;
}
export function parseSource(path: string, source: string): Entry {
  const parts = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(source);
  ensure(parts, "Missing front matter");
  const header = parts[1].replaceAll("\r\n", "\n");
  const m: unknown = header.trimStart().startsWith("{")
    ? jsonHeader(header)
    : adapt(path, header);
  validate(m);
  const route = routeFor(m);
  return { ...m, route, canonical: origin + route, body: parts[2] };
}
