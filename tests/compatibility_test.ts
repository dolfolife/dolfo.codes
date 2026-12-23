import { compatibility } from "../src/render/compatibility.ts";
import { layout } from "../src/render/layout.ts";
import current from "../docs/migration-map.json" with { type: "json" };
import { reconcile } from "../scripts/check_compatibility.ts";
import { generate } from "../src/build.ts";
import { loadCollection } from "../src/content/collection.ts";
import { ensure, instant } from "../src/content/validate.ts";
import { aliases, origin, tagGroups } from "../src/content/routes.ts";
import { preview } from "../src/preview.ts";

const clock = new Date("2026-12-22");
Deno.test("historical redirects, statuses, headers and withheld routes", async () => {
  const { files } = await generate(clock);
  const checkRoutes = (
    rows: Parameters<typeof reconcile>[1] = current.routes,
    redirects: ReadonlyMap<string, string> = aliases,
  ) => reconcile(files, rows, redirects, clock);
  const counts = checkRoutes();
  ensure(
    counts.alias === 1 && counts["pending-policy"] === 1 &&
      counts["verify-taxonomy"] === 12,
    "missing exceptions",
  );
  const get = (path: string) => preview(files, new Request(origin + path));
  const guide = await get("/agents/").text();
  const home = await get("/#approach").text();
  ensure(
    guide.split("<main")[1].includes('href="/#approach"') &&
      home.includes('id="approach"') && home.includes('href="/agents/"') &&
      home.includes('href="/posts/"') &&
      !/id="claim-|data-revision=|href="\/#claim-|approvalRef|fingerprint/.test(
        home + guide,
      ),
    "Empty evidence must preserve discovery without advertising claims",
  );
  for (const path of ["/posts/page/1/", "/posts/page/1", "/posts"]) {
    const res = get(path + "?tag=ai");
    ensure(
      res.status === 308 && res.headers.get("location") === "/posts/?tag=ai",
      path,
    );
  }
  for (
    const path of [
      "/404.html",
      "/missing",
      "/journey-review/",
      "/example-first/",
      "/B/",
      "/robots.txt",
      "/tags/delegation/",
    ]
  ) {
    const res = get(path);
    ensure(
      res.status === 404 &&
        (await res.text()).includes("<h1>Page not found</h1>"),
      path,
    );
  }
  for (const path of files.keys()) {
    const res = get(path);
    ensure(
      res.headers.get("cache-control") === "no-store" &&
        res.headers.get("x-content-type-options") === "nosniff",
      path,
    );
    if (path.endsWith(".xml")) {
      const type = path === "/sitemap.xml"
        ? "application/xml"
        : "application/rss+xml";
      ensure(
        res.headers.get("content-type") === type + "; charset=utf-8",
        path,
      );
      ensure(
        !/year-building-ai|ai-retrospective|localhost/.test(await res.text()),
        path,
      );
    }
  }
  const alias = "/posts/page/1/";
  const invalid = [
    () =>
      checkRoutes([...current.routes, {
        from: "/unknown/",
        to: null,
        decision: "unknown",
      }]),
    () => checkRoutes(current.routes.filter((r) => r.from !== "/tags/")),
    () => checkRoutes(current.routes, new Map([[alias, alias]])),
    () =>
      checkRoutes(
        current.routes,
        new Map([[alias, "/posts/"], ["/posts/", alias]]),
      ),
    () => {
      files.delete("/posts/index.html");
      checkRoutes();
    },
  ];
  for (const check of invalid) {
    try {
      check();
    } catch (error) {
      ensure(
        error instanceof Error &&
          /Unclassified|Invalid alias|Missing target/.test(error.message),
        String(error),
      );
      continue;
    }
    throw Error("Invalid routes accepted");
  }
});

Deno.test("synthetic approved policy and meaningful update, escaped feed", async () => {
  const entries = loadCollection().filter((e) =>
    ["hello", "search"].includes(e.id)
  );
  const article = entries.find((e) => e.id === "hello")!;
  article.updatedAt = "2026-01-02";
  article.title = "A & B <test>";
  article.tags = ["One Tag"];
  const { files } = await generate(clock, entries, {
    ownerApproved: true,
    directives: "User-agent: ExampleBot\nDisallow: /",
  });
  const read = (path: string) => new TextDecoder().decode(files.get(path));
  ensure(
    read("/robots.txt") ===
      "User-agent: ExampleBot\nDisallow: /\nSitemap: https://dolfo.codes/sitemap.xml\n",
    "policy",
  );
  ensure(
    read("/tags/one-tag/index.xml").includes("A &amp; B &lt;test&gt;"),
    "RSS escape",
  );
  ensure(
    read("/sitemap.xml").includes(
      article.canonical + "</loc><lastmod>2026-01-02</lastmod>",
    ),
    "update",
  );
});

Deno.test("ambiguous tag paths and invalid crawler input fail closed", () => {
  const article = loadCollection().find((e) => e.id === "hello")!;
  const checks = [
    () => tagGroups([{ ...article, tags: ["One Tag", "one-tag"] }]),
    () =>
      compatibility(layout, [article], { ownerApproved: true, directives: "" }),
    () =>
      compatibility(layout, [article], {
        ownerApproved: true,
        directives: "User-agent: ExampleBot\nSitemap: https://example.org/",
      }),
  ];
  for (const check of checks) {
    try {
      check();
    } catch (error) {
      ensure(
        /Ambiguous tag route|Expected approved crawler/.test(String(error)),
        String(error),
      );
      continue;
    }
    throw Error("Unexpected compatibility output");
  }
});

function releaseClock() {
  const dates = current.sources.flatMap((s) =>
    s.kind === "project" && s.status === "published" && s.date
      ? [instant(s.date)]
      : []
  );
  return new Date(Math.max(clock.getTime(), ...dates));
}

Deno.test("full inventory reconciles at the latest project publication", async () => {
  const release = releaseClock();
  reconcile((await generate(release)).files);
});

Deno.test("future projects require 404 until each publication and 200 thereafter", async () => {
  const start = releaseClock();
  const next = new Date(start.getTime() + 1);
  const { files } = await generate(start);
  const first = "/projects/first/";
  const second = "/projects/second/";
  const rows = [
    ...current.routes,
    ...[first, second].map((from) => ({
      from,
      to: from,
      decision: "preserve",
    })),
  ];
  const sources = [
    ...current.sources,
    ...[first, second, "/posts/hello-world/"].map((route, i) => ({
      kind: "project",
      route,
      status: "published",
      visibility: "public",
      date: (i === 0 ? start : next).toISOString(),
    })),
  ];
  const check = (date?: Date) => reconcile(files, rows, aliases, date, sources);
  const expectFailure = (message: string, run = () => check(start)) => {
    try {
      run();
    } catch (error) {
      ensure(String(error).includes(message), String(error));
      return;
    }
    throw Error("Expected " + message);
  };
  expectFailure("Missing target " + first);
  files.set(first + "index.html", new Uint8Array());
  check(start);
  expectFailure("Missing target " + second, () => check());
  files.set(second + "index.html", new Uint8Array());
  expectFailure("Premature target " + second);
  check(next);
  check();
  files.delete("/posts/hello-world/index.html");
  expectFailure("Missing target /posts/hello-world/");
});
