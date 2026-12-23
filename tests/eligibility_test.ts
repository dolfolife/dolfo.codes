import { generate } from "../src/build.ts";
import { checkIsolation } from "../scripts/check_pages.ts";
import edits from "../docs/migration-edits.json" with { type: "json" };
import baseline from "../docs/migration-baseline.json" with { type: "json" };
import retired from "../docs/migration-retired.json" with { type: "json" };
import { loadCollection } from "../src/content/collection.ts";
import { parseSource } from "../src/content/metadata.ts";
import {
  selectDraft,
  selectPreview,
  selectPublic,
} from "../src/content/eligibility.ts";
import { ensure, instant } from "../src/content/validate.ts";
import type { Entry } from "../src/content/types.ts";
const clock = new Date("2026-12-22T00:00:00Z");
const fixture = parseSource(
  "fixture.md",
  Deno.readTextFileSync("tests/fixtures/private-article.md"),
);
const example: Entry = {
  ...fixture,
  type: "article",
  group: "building",
  id: "example",
  slug: "example",
  route: "/posts/example/",
  canonical: "https://dolfo.codes/posts/example/",
  status: "published",
  visibility: "public",
  publishedAt: "2026-12-22",
  body: "Example",
};
async function rejects(records: Entry[], expected: string) {
  try {
    await selectPublic(records, clock);
  } catch (error) {
    if (String(error).includes(expected)) return;
    throw error;
  }
  throw Error("Expected " + expected);
}
Deno.test("fixed-clock selection is deterministic and excludes draft bodies and media", async () => {
  const entries = [...loadCollection(), fixture];
  ensure(
    entries.filter((e) => e.markdownApproved).map((e) => e.id).join() ===
      "workchoir-origin",
    "Unexpected redistribution permissions",
  );
  const result = await selectPublic(entries, clock);
  ensure(
    JSON.stringify(result) ===
      JSON.stringify(await selectPublic(entries.reverse(), clock)),
    "Unstable selection",
  );
  const cohort = baseline.sources.filter((s) =>
    !s.draft && !retired.some((r) => r.id === s.id)
  );
  const articles = result.records.filter((e) =>
    e.type === "article" && cohort.some((s) => s.id === e.id)
  );
  ensure(
    cohort.every((s) => result.records.some((e) => e.id === s.id)) &&
      result.records.every((e) =>
        e.visibility === "public" && e.status === "published"
      ),
    "Wrong public count",
  );
  ensure(
    articles[0].id === "workchoir-origin" && articles.at(-1)?.id === "cohesion",
    "Wrong article order",
  );
  ensure(
    baseline.assets.every((a) =>
      result.assets.includes(a.route) === !a.draftAssociated
    ) && result.assets.includes("/absolutes.jpg"),
    "Wrong asset selection",
  );
  ensure(
    !/year-building-ai|a-year-of-building|ai-retrospective|private-fixture|private-image|PRIVATE_FIXTURE/i
      .test(JSON.stringify(result)),
    "Private data escaped",
  );
  ensure(selectDraft(entries, fixture.id).draft === fixture, "Wrong draft");
  ensure(
    result.records.every((e) =>
      e.markdownApproved ===
        entries.find((source) => source.id === e.id)?.markdownApproved
    ),
    "Selection changed redistribution permissions",
  );
});
Deno.test("real product selection follows each page publication independently", async () => {
  const entries = loadCollection();
  for (const id of ["monara", "ai-hub-house"]) {
    const product = entries.find((e) => e.id === id);
    ensure(
      product?.type === "project" &&
        product.route === "/projects/" + id + "/" &&
        !product.updatedAt && !product.expiresAt,
      id,
    );
    const selected = async (at: Date) =>
      (await selectPublic(entries, at)).records.some((e) => e.id === id);
    if (product.status === "draft") {
      ensure(
        selectDraft(entries, id).draft === product && !product.publishedAt &&
          !await selected(clock),
        id,
      );
    } else {
      ensure(
        product.status === "published" && product.visibility === "public" &&
          product.publishedAt,
        id,
      );
      const start = instant(product.publishedAt);
      ensure(
        !await selected(new Date(start - 1)) && await selected(new Date(start)),
        id,
      );
    }
  }
});

Deno.test("publication inclusive, expiry exclusive, offsets and private archives", async () => {
  const selected = async (fields: Partial<Entry>) =>
    (await selectPublic([{ ...example, ...fields } as Entry], clock)).records
      .length;
  ensure(
    await selected({ markdownApproved: true }) === 1,
    "Approved public entry",
  );
  ensure(await selected({}) === 1, "Publication boundary");
  ensure(
    await selected({ publishedAt: "2026-12-22T01:00:00+01:00" }) === 1,
    "Offset",
  );
  ensure(
    await selected({ publishedAt: "2026-12-21T23:59:59-01:00" }) === 0,
    "Future",
  );
  ensure(await selected({ updatedAt: "2026-12-23" }) === 0, "Future update");
  ensure(
    await selected({ publishedAt: "2026-12-01", expiresAt: "2026-12-22" }) ===
      0,
    "Expiry",
  );
  ensure(
    await selected({ status: "archived", visibility: "private" }) === 0,
    "Archive",
  );
});
Deno.test("public relationships cannot resolve through private records", async () => {
  const other = {
    ...example,
    id: "other",
    slug: "other",
    route: "/posts/other/",
    canonical: "https://dolfo.codes/posts/other/",
  };
  await rejects(
    [fixture, { ...other, related: [fixture.id] }],
    "Invalid relationship",
  );
  await rejects([fixture, {
    ...other,
    language: "es",
    translationOf: fixture.id,
  }], "Invalid translation");
});
Deno.test("reject unsafe and unauthorized destinations", async () => {
  const tdd = loadCollection().find((entry) => entry.id === "tdd");
  ensure(tdd, "Missing TDD article");
  await rejects([{ ...tdd, body: edits[0].before }], "Raw markup");
  await rejects(
    [{ ...example, body: '<img src="/private-image.svg">' }],
    "Raw markup",
  );
  await rejects([{ ...example, body: fixture.body }], "Unapproved image");
  for (
    const body of [
      "[x](/../secret)",
      "[x](/%2e%2e/secret)",
      "[x](//example.com)",
      "[x](javascript:alert)",
      "[x](/posts/private-example/)",
    ]
  ) {
    await rejects([{ ...example, body }], "Unknown internal link");
  }
  await rejects([{
    ...example,
    body: "![alt][ref]\n\n[ref]: /images/year-building-ai/workbench.svg",
  }], "Unapproved image");
});

Deno.test("preview keeps the public selection separate from local records", async () => {
  const draft = { ...fixture, body: "Preview only" };
  const preview = await selectPreview([example, draft], clock, draft.id);
  ensure(
    preview.records.includes(draft) && preview.published.records.length === 1 &&
      preview.published.records[0] === example,
    "Preview contaminated the public selection",
  );
});

Deno.test("draft and review markers stay out of artifacts and manifest", async () => {
  const { files, manifest } = await generate(clock, [
    ...loadCollection(),
    fixture,
  ]);
  const encode = new TextEncoder();
  files.set("/manifest.json", encode.encode(JSON.stringify(manifest)));
  checkIsolation(files);
  for (
    const [path, marker] of [
      ["/manifest.json", "ai-retrospective"],
      ["/index.json", "PRIVATE_FIXTURE_BODY"],
      ["/posts/a-year-of-building-with-ai/index.html", ""],
      ["/index.html", "Private local preview"],
    ]
  ) {
    const copy = new Map(files);
    copy.set(path, encode.encode(marker));
    try {
      checkIsolation(copy);
    } catch (error) {
      if (String(error).includes("material in " + path)) continue;
      throw error;
    }
    throw Error("Accepted private marker in " + path);
  }
});

Deno.test("a published article needs a known group", async () => {
  const article = loadCollection().find((e) => e.id === "weakness")!;
  const { group: _, ...ungrouped } = article as Entry & { group: string };
  await rejects(
    [ungrouped as Entry],
    'Article weakness is published without a group. Set "group" to "leading-teams" or "building"',
  );
  await rejects(
    [{ ...article, group: "other" } as unknown as Entry],
    "Unknown group other",
  );
  await selectPublic([
    { ...ungrouped, status: "draft", visibility: "private" } as Entry,
  ], clock);
});
