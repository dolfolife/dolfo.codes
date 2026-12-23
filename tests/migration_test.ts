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
    const record = edits.find((e) => e.id === old.id);
    if (record) {
      ensure(
        record.beforeSha256 === old.bodySha256 &&
          await fingerprint(entry.body) === record.afterSha256,
        "Unrecorded edit in " + old.id,
      );
      // Undo each recorded edit, last first, to get the frozen original back.
      for (const edit of record.edits.toReversed()) {
        const parts = original.split(edit.after);
        ensure(parts.length === 2, "Expected exactly one " + edit.after);
        original = parts.join(edit.before);
      }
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
    selected.length === 11 && selected.every((a) => !a.draftAssociated),
    "Historical asset selection changed",
  );
  ensure(
    !records.some((e) => e.id === "ai-retrospective") &&
      !assets.some((path) => path.startsWith("/images/year-building-ai/")),
    "Retrospective escaped quarantine",
  );
});

Deno.test("79 of the 82 historical heading IDs remain on their original pages", async () => {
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
      // The owner approved cutting this shared section from three articles.
      ensure(
        ids.includes(id) !== (id === "teamwork-series"),
        page.route + "#" + id,
      );
      if (id !== "teamwork-series") count++;
    }
  }
  ensure(count === 79, "Historical coverage drift");
  const series = [
    "/posts/teamwork-collaboration/",
    "/posts/mentoring-coaching-sponsorship/",
    "/posts/delegating-sponsoring/",
  ];
  for (const route of series) {
    const html = new TextDecoder().decode(files.get(route + "index.html"));
    ensure(
      series.every((to) => to === route || html.includes(`href="${to}"`)) &&
        !/Teamwork Series|Many times as a Software Engineer/.test(html),
      "Series links on " + route,
    );
  }
});
