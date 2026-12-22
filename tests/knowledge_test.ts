import { generate } from "../src/build.ts";
import { loadCollection, parseLiveSource } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import { checkCatalog } from "../scripts/check_knowledge.ts";

const base = loadCollection().filter((e) =>
  e.id === "search" || e.id === "hello"
);
const clock = new Date("2026-12-22");
function reject(run: () => void) {
  try {
    run();
  } catch {
    return;
  }
  throw Error("Expected rejection");
}
function fixture(id: string, fields: Record<string, unknown>) {
  return parseLiveSource(
    id + ".md",
    "---\n" + JSON.stringify({
      version: 1,
      id,
      slug: id,
      title: id,
      author: "dolfo",
      language: "en",
      type: "page",
      topics: [],
      visibility: "public",
      status: "published",
      markdownApproved: false,
      ...fields,
    }) + "\n---\nExample.",
  );
}
Deno.test("empty project catalog and closed v1 records", async () => {
  const { files } = await generate(clock, base);
  const read = (path: string) => new TextDecoder().decode(files.get(path));
  const projects = JSON.parse(read("/knowledge/projects.json"));
  checkCatalog("projects", projects);
  ensure(
    projects.projects.length === 0 && !read("/llms.txt").includes("/projects/"),
    "empty projects",
  );
  const { resources } = JSON.parse(read("/knowledge/index.json"));
  const check = (row: unknown) =>
    checkCatalog("resources", { version: 1, resources: [row] });
  check(resources[0]);
  for (
    const fields of [
      { id: "bad id" },
      { publishedAt: "2026-02-31" },
      { publishedAt: undefined },
      { markdownUrl: "/missing.md" },
      { type: "project" },
      { lifecycle: "idea" },
      { author: { name: "Dolfo" } },
    ]
  ) {
    reject(() => check({ ...resources[0], ...fields }));
  }
  reject(() => checkCatalog("resources", { version: 2, resources }));
  reject(() =>
    checkCatalog("resources", {
      version: 1,
      resources: resources.concat(resources),
    })
  );
  reject(() => fixture("agents", {}));
});

Deno.test("project metadata, explicit links, translation and safe JSON-LD", async () => {
  const title = 'A </script><script>alert(1)</script> & "test"';
  const project = fixture("example", {
    type: "project",
    title,
    lifecycle: "prototype",
    publishedAt: "2026-01-01T10:00:00+02:00",
    updatedAt: "2026-02-01",
  });
  const original = fixture("notes", { projects: [project.id] });
  const translation = fixture("notas", {
    translationOf: original.id,
    language: "es",
  });
  const { files } = await generate(clock, [
    ...base,
    project,
    original,
    translation,
  ]);
  const read = (path: string) => new TextDecoder().decode(files.get(path));
  const index = JSON.parse(read("/knowledge/index.json"));
  const projects = JSON.parse(read("/knowledge/projects.json"));
  checkCatalog("resources", index);
  checkCatalog("projects", projects);
  ensure(
    projects.projects[0].resourceIds.join() === "notes" &&
      projects.projects[0].lifecycle === "prototype",
    "project links",
  );
  ensure(
    read("/notas/index.html").includes('href="/notes/"') &&
      index.resources.some((r: { translationOf?: string }) =>
        r.translationOf === "notes"
      ),
    "translation",
  );
  const html = read(project.route + "index.html");
  const raw =
    html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)![1];
  ensure(
    !/[<>&]/.test(raw) && !html.includes("<script>alert"),
    "unsafe script",
  );
  const [page, crumbs] = JSON.parse(raw)["@graph"];
  ensure(
    page.mainEntity["@type"] === "Project" && page.mainEntity.name === title &&
      page.datePublished === project.publishedAt &&
      page.dateModified === project.updatedAt &&
      page.author["@type"] === "Person" &&
      crumbs.itemListElement[2].item === project.canonical,
    "metadata",
  );
});

Deno.test("mirror catalog requires exact URLs, unique IDs and explicit approval", async () => {
  const row = {
    id: "example",
    markdownUrl: "https://dolfo.codes/knowledge/content/example.md",
  };
  const check = (...mirrors: unknown[]) =>
    checkCatalog("mirrors", { version: 1, mirrors });
  check(row);
  reject(() => check());
  reject(() => check(row, row));
  reject(() => check({ ...row, id: "other" }));
  reject(() => check({ ...row, private: true }));
  const { files } = await generate(clock, base);
  ensure(
    !files.has("/knowledge/markdown.json") &&
      !Array.from(files.keys()).some((p) => p.endsWith(".md")),
    "Unapproved mirror",
  );
});
