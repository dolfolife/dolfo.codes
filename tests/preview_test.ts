import baseline from "../docs/migration-baseline.json" with { type: "json" };
import { draftPreview, generate } from "../src/build.ts";
import { draftResponse, preview, previewOptions } from "../src/preview.ts";
import { loadCollection, parseLiveSource } from "../src/content/collection.ts";
import { inspectSvg } from "../src/content/assets.ts";
import { ensure } from "../src/content/validate.ts";
import { asset } from "../src/render/assets.ts";
import { loadIndex } from "../assets/search.js";

const clock = new Date("2026-12-22T00:00:00Z");
const base = "http://127.0.0.1:8001";
const source = Deno.readTextFileSync("tests/fixtures/private-article.md");
const article = parseLiveSource(
  "article.md",
  source.replace("/private-image.svg", "/images/workchoir/library.png"),
);
const project = parseLiveSource(
  "project.md",
  Deno.readTextFileSync("tests/fixtures/private-project.md"),
);
const lab = parseLiveSource(
  "lab.md",
  source
    .replace("private-fixture", "sample-lab").replace(
      "private-example",
      "sample-lab",
    )
    .replace('"article"', '"experiment","limitations":"Small sample"')
    .replace("![Private marker](/private-image.svg)", "Observation."),
);
const entries = [...loadCollection(), article, project, lab];

async function rejects(action: () => unknown, reason: string) {
  try {
    await action();
  } catch (error) {
    if (String(error).includes(reason)) return;
    throw error;
  }
  throw Error("Expected rejection: " + reason);
}

Deno.test("dedicated loopback task takes exactly one ID and rejects foreign requests", async () => {
  const local = previewOptions(["--draft", article.id]);
  const ordinary = previewOptions(["--public"]);
  ensure(
    local.hostname === "127.0.0.1" && local.port === 8001 &&
      local.id === article.id &&
      ordinary.hostname === local.hostname && ordinary.port === 8000 &&
      !ordinary.id,
    "Binding",
  );
  for (
    const args of [[], ["--draft"], ["--draft", "../bad"], [
      "--draft",
      "a",
      "b",
    ], ["--public", "--draft", "a"]]
  ) {
    await rejects(() => previewOptions(args), "Use preview");
  }
  for (
    const request of [
      new Request("http://example.org/"),
      new Request(base, { headers: { host: "example.org" } }),
      new Request(base, { headers: { origin: "https://example.org" } }),
      new Request(base, { headers: { "sec-fetch-site": "cross-site" } }),
    ]
  ) {
    ensure(draftResponse(new Map(), request).status === 403, "Foreign request");
  }
});

Deno.test("draft validation rejects hidden relationships, unsafe SVG and unrelated assets", async () => {
  for (const id of ["tdd", "missing", ""]) {
    await rejects(
      () => draftPreview(clock, id, entries),
      "Expected a private draft",
    );
  }
  const check = (fields: Partial<typeof article>, reason: string) =>
    rejects(
      () =>
        draftPreview(clock, article.id, [
          { ...project, related: [] },
          { ...article, ...fields } as typeof article,
        ]),
      reason,
    );
  await check({ related: [project.id] }, "Invalid relationship");
  await check({ projects: [project.id] }, "Invalid project");
  await check(
    { body: "[other](" + project.route + ")" },
    "Unknown internal link",
  );
  await check(
    { body: parseLiveSource("fixture.md", source).body },
    "Unapproved image",
  );
  await check(
    { body: "![other](/drafts/sample-project/secret.svg)" },
    "Unapproved image",
  );
  await check(
    { body: "![other](/images/year-building-ai/workbench.svg)" },
    "Unapproved image",
  );
  await check({ body: "<script>alert(1)</script>" }, "Raw markup");
  const svg = Deno.readTextFileSync("tests/fixtures/private-image.svg");
  const inspect = (data: string) => inspectSvg(new TextEncoder().encode(data));
  await inspect(svg);
  await rejects(
    () => inspect(svg.replace("<text", '<text onload="alert(1)"')),
    "Unsafe",
  );
});

Deno.test("article, project revision and Lab review stay in memory and leave public bytes unchanged", async () => {
  ensure(
    (await Deno.permissions.query({ name: "write" })).state !== "granted",
    "Unexpected write access",
  );
  const before = await generate(clock, entries);
  const drafts = [article, project, lab];
  for (const draft of drafts) {
    const files = await draftPreview(clock, draft.id, entries);
    const get = (path: string) =>
      draftResponse(files, new Request(base + path));
    const page = get(draft.route);
    ensure(
      page.ok && page.headers.get("cache-control") === "no-store" &&
        page.headers.get("x-robots-tag")?.includes("noindex"),
      "Draft response",
    );
    const html = await page.text();
    const theme = get(asset("theme.js"));
    ensure(
      html.includes(`<script src="${asset("theme.js")}"></script>`) &&
        theme.headers.get("cache-control") === "no-store" &&
        theme.headers.get("content-type")?.startsWith("text/javascript") &&
        await theme.text() === Deno.readTextFileSync("assets/theme.js"),
      "draft theme",
    );
    ensure(
      html.includes("Private local preview") &&
        html.includes("PRIVATE_FIXTURE_BODY") &&
        !html.includes("Read Markdown"),
      "Draft page",
    );
    const search = await get("/search/").text();
    const routes = [...search.matchAll(/<h2><a href="([^"]+)"/g)].map((m) =>
      m[1]
    );
    const rows = await loadIndex(get("/index.json"), routes);
    ensure(
      rows.length ===
          before.manifest.resources.filter((e) => e.type !== "page").length +
            1 &&
        rows.some((r) =>
          r.permalink === draft.canonical &&
          r.content.includes("PRIVATE_FIXTURE_BODY")
        ),
      "Local search",
    );
    const catalog = await get("/knowledge/index.json").json();
    const item = catalog.resources.find((e: { id: string }) =>
      e.id === draft.id
    );
    ensure(
      item?.status === "draft" && item.visibility === "private" &&
        item.previewPath === draft.route && !item.publishedAt,
      "Draft catalog",
    );
    ensure(
      (await get("/knowledge/topics.json").text()).includes(draft.id),
      "Topic",
    );
    for (const path of ["/", "/projects/"]) {
      const listing = await get(path).text();
      ensure(
        listing.includes("Private project description.") ===
            (draft === project) &&
          !new TextDecoder().decode(before.files.get(path + "index.html"))
            .includes("Private project description."),
        "Preview-only project on " + path,
      );
    }
    if (draft === project) {
      const projects = await get("/knowledge/projects.json").json();
      ensure(
        projects.projects.some((p: { id: string; resourceIds: string[] }) =>
          p.id === project.id && p.resourceIds.includes("tdd")
        ) &&
          item.lifecycle === "prototype" && item.updatedAt === "2026-12-21" &&
          (await get("/projects/").text()).includes(project.route),
        "Project update",
      );
    }
    if (draft === lab) {
      ensure(
        html.includes("Small sample") &&
          (await get("/lab/").text()).includes(lab.route),
        "Lab",
      );
    }
    if (draft === article) {
      ensure(
        html.includes('src="/images/workchoir/library.png"') &&
          get("/images/workchoir/library.png").ok,
        "Article media",
      );
    }
    for (
      const path of [
        "/manifest.json",
        "/private-image.svg",
        "/images/year-building-ai/workbench.svg",
        "/knowledge/content/" + draft.id + ".md",
        ...drafts.filter((d) => d !== draft).map((d) => d.route),
      ]
    ) ensure(get(path).status === 404, path);
    for (const path of ["/index.xml", "/posts/index.xml", "/sitemap.xml"]) {
      ensure(!(await get(path).text()).includes(draft.route), path);
    }
    ensure(
      preview(before.files, new Request("http://127.0.0.1:8000" + draft.route))
        .status === 404,
      "Ordinary preview",
    );
    for (const [path, data] of files) {
      if (!/\.(html|json|txt|xml)$/.test(path)) continue;
      const text = new TextDecoder().decode(data);
      ensure(
        !text.includes("ai-retrospective") &&
          drafts.every((d) =>
            d === draft || (!text.includes(d.id) && !text.includes(d.route))
          ),
        "Unrelated draft in " + path,
      );
    }
  }
  const after = await generate(clock, entries);
  assertUnchanged(before, after);
});

type Build = Awaited<ReturnType<typeof generate>>;
function assertUnchanged(before: Build, after: Build) {
  ensure(
    before.files.size === after.files.size &&
      JSON.stringify(before.manifest) === JSON.stringify(after.manifest),
    "Public manifest changed",
  );
  for (const [path, data] of before.files) {
    const other = after.files.get(path);
    ensure(
      other?.length === data.length &&
        data.every((byte, i) => other[i] === byte),
      path,
    );
    ensure(
      !new TextDecoder().decode(data).includes("PRIVATE_FIXTURE"),
      "Public leak",
    );
  }
}

Deno.test("each simulated private product preview isolates copy, links and media without changing public artifacts", async () => {
  // Keep exercising both private previews after either real page goes public.
  const collection = loadCollection();
  const ids = ["monara", "ai-hub-house"];
  for (const entry of collection) {
    if (!ids.includes(entry.id)) continue;
    entry.status = "draft";
    entry.visibility = "private";
    delete entry.publishedAt;
    if (entry.type === "project" && entry.id === "ai-hub-house") {
      entry.website = "https://www.aihub.house/";
    }
  }
  const before = await generate(clock, collection);
  const withheld = baseline.routes.filter((r) => r.decision === "exclude-draft")
    .map((r) => r.from);
  ensure(withheld.length === 8, "Retrospective and seven files");
  const products = ids.map((id) => {
    const entry = collection.find((e) => e.id === id);
    ensure(entry?.type === "project" && entry.summary, id);
    return entry;
  });
  const publicGet = (path: string) =>
    preview(before.files, new Request("http://127.0.0.1:8000" + path));
  for (const path of [...withheld, ...products.map((e) => e.route)]) {
    ensure(publicGet(path).status === 404, path);
  }

  function checkIsolation(files: Build["files"], selected?: string) {
    for (const [path, bytes] of files) {
      const text = path +
        (/\.(html|json|txt|xml|md|js|css|svg)$/.test(path)
          ? new TextDecoder().decode(bytes)
          : "");
      ensure(
        !/ai-retrospective|year-building-ai|a-year-of-building-with-ai/.test(
          text,
        ),
        path,
      );
      for (const product of products) {
        if (selected === product.id) continue;
        ensure(
          !text.includes(product.id) && !text.includes(product.title) &&
            !text.includes(product.summary!) &&
            !(product.website &&
              text.includes(new URL(product.website).hostname)),
          path,
        );
      }
    }
  }
  checkIsolation(before.files);
  for (const product of products) {
    const files = await draftPreview(clock, product.id, collection);
    checkIsolation(files, product.id);
    const get = (path: string) =>
      draftResponse(files, new Request(base + path));
    const page = get(product.route);
    ensure(
      page.ok && page.headers.get("x-robots-tag")?.includes("noindex"),
      product.id,
    );
    const html = await page.text();
    const detail =
      html.split('<article class="project">')[1].split("</article>")[0];
    const monara = product.id === "monara";
    const label = monara ? "Private beta" : "In development";
    ensure(
      detail.includes("<h1>" + product.title + "</h1>") &&
        detail.includes('<p class="lead">' + product.summary + "</p>") &&
        detail.split(product.summary!).length === 2 &&
        detail.includes(`<p class="status">${label}</p>`) &&
        !/Published|Updated|Contribut|Repository|Documentation|min(ute)? read|Read Markdown/i
          .test(detail),
      product.id,
    );
    const links = [...detail.matchAll(/<a [^>]*>.*?<\/a>/g)].map((m) => m[0]);
    const expected = [
      '<a class="back" href="/projects/">Dolfo Codes</a>',
      monara
        ? '<a class="primary" href="https://dev.monara.live/">Join the waitlist</a>'
        : '<a class="primary" href="https://www.aihub.house/">Website</a>',
    ];
    ensure(
      html.split('href="https://dev.monara.live/"').length - 1 ===
        (monara ? 1 : 0),
      product.id + " waitlist link count",
    );
    ensure(links.join() === expected.join(), product.id + " links");
    for (
      const path of [
        "/",
        "/projects/",
        "/index.json",
        "/knowledge/index.json",
      ]
    ) {
      ensure((await get(path).text()).includes(product.summary!), path);
    }
    const catalog = await get("/knowledge/projects.json").json();
    ensure(
      catalog.projects.some((
        item: { id: string; lifecycle: string; resourceIds: string[] },
      ) =>
        item.id === product.id && item.lifecycle === product.lifecycle &&
        !item.resourceIds.length
      ),
      product.id + " catalog",
    );
    for (
      const path of [
        ...withheld,
        ...products.filter((e) => e !== product).map((e) => e.route),
        "/knowledge/content/" + product.id + ".md",
      ]
    ) {
      ensure(get(path).status === 404, path);
    }
    for (const path of ["/sitemap.xml", "/index.xml", "/posts/index.xml"]) {
      ensure(!(await get(path).text()).includes(product.route), path);
    }
    assertUnchanged(before, await generate(clock, collection));
  }
});

Deno.test("draft preview is restricted to its own loopback origin", async () => {
  const files = new Map([["/index.html", new TextEncoder().encode("private")]]);
  for (
    const request of [
      new Request("http://127.0.0.1:8000"),
      new Request("http://example.org/"),
      new Request(base, { headers: { host: "example.org" } }),
      new Request(base, { headers: { origin: "http://127.0.0.1:8000" } }),
      new Request(base, { headers: { "sec-fetch-site": "same-site" } }),
      new Request(base, { headers: { "sec-fetch-site": "cross-site" } }),
    ]
  ) {
    const response = draftResponse(files, request);
    ensure(response.status === 403 && !await response.text(), "Foreign access");
  }
  for (const path of ["/", "/missing"]) {
    const response = draftResponse(files, new Request(base + path));
    const h = response.headers;
    ensure(
      response.status === (path === "/" ? 200 : 404) &&
        h.get("cache-control") === "no-store" &&
        h.get("x-robots-tag") === "noindex, nofollow" &&
        h.get("referrer-policy") === "no-referrer" &&
        h.get("cross-origin-resource-policy") === "same-origin" &&
        h.get("content-security-policy")?.includes("frame-ancestors 'none'"),
      "Review headers",
    );
  }
});
