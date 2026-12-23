import { generate } from "../src/build.ts";
import edits from "../docs/migration-edits.json" with { type: "json" };
import baseline from "../docs/migration-baseline.json" with { type: "json" };
import retired from "../docs/migration-retired.json" with { type: "json" };
import { loadCollection } from "../src/content/collection.ts";
import { selectPublic } from "../src/content/eligibility.ts";
import { ensure } from "../src/content/validate.ts";

async function fingerprint(body: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(body),
  );
  return new Uint8Array(digest).toHex();
}

Deno.test("migrated metadata and Markdown match the frozen sources", async () => {
  const entries = loadCollection();
  for (const old of baseline.sources) {
    const entry = entries.find((e) => e.id === old.id);
    ensure(entry, "Missing " + old.id);
    const withdrawn = retired.some((r) => r.id === old.id);
    ensure(
      entry.slug === old.slug && entry.title === old.title &&
        entry.route === old.route && entry.author === old.author &&
        entry.type === (old.kind === "search" ? "page" : "article") &&
        entry.language === "en" && entry.summary?.trim() &&
        (entry.publishedAt ?? null) === old.date && !entry.updatedAt &&
        entry.status ===
          (old.draft ? "draft" : withdrawn ? "archived" : "published") &&
        entry.visibility === (old.draft || withdrawn ? "private" : "public") &&
        entry.markdownApproved === (old.id === "workchoir-origin") &&
        JSON.stringify(entry.tags ?? []) === JSON.stringify(old.tags),
      "Metadata drift for " + old.id,
    );
    if (entry.id === "workchoir-origin") {
      ensure(
        entry.related?.includes("docker-sandboxes") &&
          entry.projects?.join() === "workchoir",
        "Origin relationships changed",
      );
    }
    let original = entry.body;
    if (old.id === "tdd") {
      const [edit] = edits;
      ensure(
        edits.length === 1 && edit.id === old.id &&
          edit.beforeSha256 === old.bodySha256 &&
          edit.before ===
            '<div align="center">\n    <img src="/absolutes.jpg">\n</div>' &&
          edit.after === "![Only a Sith deals in absolutes.](/absolutes.jpg)" &&
          await fingerprint(entry.body) === edit.afterSha256,
        "Unexpected TDD image edit",
      );
      const parts = entry.body.split(edit.after);
      ensure(parts.length === 2, "Expected exactly one reviewed image");
      original = parts.join(edit.before);
    }
    ensure(
      await fingerprint(original) === old.bodySha256,
      "Body drift for " + old.id,
    );
  }
  const cover = entries.find((e) => e.id === "ai-retrospective")?.cover;
  ensure(
    cover?.image === "/images/year-building-ai/workbench.svg" &&
      cover.alt ===
        "An engineering workbench connects ideas, reference material, projects, bounded agents, evidence, and a human decision." &&
      cover.caption ===
        "The workbench I am learning to build: context and evidence surround the work.",
    "Retrospective cover changed",
  );
});

Deno.test("historical selection preserves chronology and asset quarantine", async () => {
  const { records, assets } = await selectPublic(
    loadCollection(),
    new Date("2026-12-22T00:00:00Z"),
  );
  const expected = baseline.sources.filter((s) =>
    s.date && !s.draft && !retired.some((r) => r.id === s.id)
  )
    .sort((a, b) => Date.parse(b.date!) - Date.parse(a.date!)).map((s) => s.id);
  const articles = records.filter((e) =>
    e.type === "article" && baseline.sources.some((s) => s.id === e.id)
  );
  ensure(
    expected.length === 9 &&
      articles.map((e) => e.id).join() === expected.join(),
    "Historical article order changed",
  );
  const selected = baseline.assets.filter((a) => assets.includes(a.route));
  ensure(
    selected.length === 12 && selected.every((a) => !a.draftAssociated),
    "Historical asset selection changed",
  );
  ensure(
    !records.some((e) => e.id === "ai-retrospective") &&
      !assets.some((path) => path.startsWith("/images/year-building-ai/")),
    "Retrospective escaped quarantine",
  );
});

Deno.test("all 82 historical heading IDs remain on their original pages", async () => {
  const clock = new Date("2026-12-22T00:00:00Z");
  const entries = loadCollection();
  const { files } = await generate(clock, entries);
  const { records } = await selectPublic(entries, clock);
  for (const old of baseline.sources) {
    const approved = records.some((e) =>
      e.id === old.id && e.type === "article" && e.markdownApproved
    );
    ensure(
      files.has("/knowledge/content/" + old.id + ".md") === approved,
      "Historical mirror permission mismatch for " + old.id,
    );
  }
  let count = 0;
  for (const page of baseline.saved) {
    if (!page.headingIds?.length) continue;
    const html = new TextDecoder().decode(files.get(page.route + "index.html"));
    const ids = [...html.matchAll(/<h[2-6] id="([^"]+)"/g)].map((m) => m[1]);
    for (const id of page.headingIds) {
      ensure(
        ids.includes(id) && html.includes(`href="#${id}"`),
        page.route + "#" + id,
      );
      count++;
    }
  }
  ensure(count === 82, "Historical coverage drift");
});
