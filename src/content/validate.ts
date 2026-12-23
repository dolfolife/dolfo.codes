import { authors, groups, lifecycles, type Metadata, topics } from "./types.ts";
import { external, identifier } from "./routes.ts";
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
function text(value: unknown): asserts value is string {
  ensure(
    typeof value === "string" && value.trim() !== "" && !/\p{Cc}/u.test(value),
    "Expected nonempty text",
  );
}
function fields(
  value: unknown,
  keys: string[],
): asserts value is Record<string, unknown> {
  ensure(
    value && typeof value === "object" && !Array.isArray(value),
    "Expected object",
  );
  for (const key of Object.keys(value)) {
    ensure(keys.includes(key), "Unknown field " + key);
  }
}
export function instant(date: string) {
  const match =
    /^(\d{4}-\d\d-\d\d)(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/
      .exec(date);
  ensure(
    match && Number.isFinite(Date.parse(date)) &&
      new Date(match[1]).toISOString().startsWith(match[1]),
    "Invalid date " + date,
  );
  return Date.parse(date);
}
export function validate(m: unknown): asserts m is Metadata {
  const kind = typeof m === "object" && m && "type" in m ? m.type : null;
  const extra = kind === "project"
    ? ["lifecycle", "repository", "documentation", "website", "websitePurpose"]
    : kind === "experiment"
    ? ["limitations"]
    : kind === "article"
    ? ["group"]
    : [];
  fields(m, [
    "version",
    "id",
    "slug",
    "title",
    "summary",
    "language",
    "author",
    "publishedAt",
    "updatedAt",
    "expiresAt",
    "status",
    "visibility",
    "markdownApproved",
    "topics",
    "tags",
    "related",
    "projects",
    "translationOf",
    "references",
    "cover",
    "type",
    ...extra,
  ]);
  ensure(
    m.version === 1 &&
      ["article", "page", "project", "experiment", "playbook"].some((t) =>
        t === kind
      ),
    "Invalid version or type",
  );
  identifier(m.id);
  identifier(m.slug);
  text(m.title);
  text(m.author);
  text(m.language);
  ensure(
    Object.hasOwn(authors, m.author) &&
      /^[a-z]{2,3}(-[A-Z]{2})?$/.test(m.language),
    "Unknown author or invalid language",
  );
  if (kind === "project") {
    ensure(lifecycles.some((l) => l === m.lifecycle), "Invalid lifecycle");
    if (m.websitePurpose !== undefined) {
      ensure(m.websitePurpose === "waitlist", "Invalid website purpose");
      ensure(m.website !== undefined, "Website purpose requires a website");
    }
  }
  for (
    const k of [
      "summary",
      "limitations",
      "repository",
      "documentation",
      "website",
      "publishedAt",
      "updatedAt",
      "expiresAt",
    ]
  ) {
    const v = m[k];
    if (v === undefined) continue;
    text(v);
    if (k === "repository" || k === "documentation" || k === "website") {
      external(v);
    }
    if (k.endsWith("At")) instant(v);
  }
  if (m.group !== undefined) {
    text(m.group);
    ensure(Object.hasOwn(groups, m.group), "Unknown group " + m.group);
  }
  if (m.cover !== undefined) {
    fields(m.cover, ["image", "alt", "caption"]);
    text(m.cover.image);
    text(m.cover.alt);
    if (m.cover.caption !== undefined) text(m.cover.caption);
  }
  if (m.translationOf !== undefined) identifier(m.translationOf);
  for (const key of ["topics", "tags", "related", "projects", "references"]) {
    const list = m[key];
    if (key !== "topics" && list === undefined) continue;
    ensure(
      Array.isArray(list) && new Set(list).size === list.length,
      "Invalid " + key,
    );
    for (const item of list) {
      text(item);
      if (key === "topics") {
        ensure(Object.hasOwn(topics, item), "Unknown topic");
      }
      if (key === "related" || key === "projects") identifier(item);
      if (key === "references") external(item);
    }
  }
  ensure(
    typeof m.markdownApproved === "boolean",
    "Missing redistribution decision",
  );
  if (m.status === "published") {
    ensure(
      m.visibility === "public" && (m.publishedAt || kind === "page"),
      "Published content needs public visibility and a date except pages",
    );
  } else {
    ensure(
      (m.status === "draft" || m.status === "archived") &&
        m.visibility === "private" && !m.markdownApproved,
      "Conflicting publication state",
    );
  }
  const start = m.publishedAt ? instant(String(m.publishedAt)) : -Infinity;
  const update = m.updatedAt ? instant(String(m.updatedAt)) : start;
  ensure(
    update >= start && (!m.expiresAt || instant(String(m.expiresAt)) > update),
    "Invalid date order",
  );
}
