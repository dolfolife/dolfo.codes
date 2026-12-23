import { compatibility } from "../src/render/compatibility.ts";
import { layout } from "../src/render/layout.ts";
import current from "../docs/migration-map.json" with { type: "json" };
import { reconcile } from "../scripts/check_compatibility.ts";
import { generate } from "../src/build.ts";
import { loadCollection } from "../src/content/collection.ts";
import { ensure, instant } from "../src/content/validate.ts";
import {
  cacheControl,
  origin,
  redirects as redirectsFor,
  tagGroups,
} from "../src/content/routes.ts";
import { preview } from "../src/preview.ts";

const clock = new Date("2026-12-22");
Deno.test("historical redirects, statuses, headers and withheld routes", async () => {
  const { files } = await generate(clock);
  const checkRoutes = (
    rows: Parameters<typeof reconcile>[1] = current.routes,
    redirects: ReadonlyMap<string, string> = redirectsFor(files),
  ) => reconcile(files, rows, redirects, clock);
  const counts = checkRoutes();
  ensure(
    counts.alias === 20 && counts["pending-policy"] === 1 &&
      counts["verify-taxonomy"] === 6,
    "missing exceptions",
  );
  const get = (path: string) => preview(files, new Request(origin + path));
  ensure(
    (await get("/#approach").text()).includes("<h1>I lead software teams"),
    "Old homepage links must still open the homepage",
  );
  // Every address the redesign spec redirects, and nothing else.
  const moved = [
    "/categories/",
    "/lab/",
    "/posts/archive/",
    "/posts/hello-world/",
    "/posts/page/1/",
    "/tags/",
    "/tags/ai/",
    "/tags/docker/",
    "/tags/open-source/",
    "/tags/platform-engineering/",
    "/tags/software-engineering/",
    "/tags/workflows/",
    "/topics/",
    "/topics/ai/",
    "/topics/building/",
    "/topics/delivery/",
    "/topics/leadership/",
    "/topics/orchestration/",
    "/topics/platform/",
    "/topics/quality/",
  ];
  ensure(
    [...redirectsFor(files).keys()].sort().join() === moved.join(),
    "Redirects " + [...redirectsFor(files).keys()].sort().join(),
  );
  const sitemap = await get("/sitemap.xml").text();
  for (const [path, bytes] of files) {
    if (!/\.(html|md|txt)$/.test(path)) continue;
    const text = new TextDecoder().decode(bytes);
    for (const from of moved) {
      ensure(
        !text.includes(`href="${from}"`) && !text.includes(`${origin + from})`),
        path + " links to " + from,
      );
    }
  }
  for (const from of moved) {
    ensure(!sitemap.includes(`${origin + from}<`), "Sitemap has " + from);
  }
  for (
    const path of [
      ...moved,
      ...moved.map((path) => path.slice(0, -1)),
      "/posts",
    ]
  ) {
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
  for (
    const [path, items] of [["/", 9], ["/posts/", 9], ["/tags/", 6], [
      "/categories/",
      0,
    ], ["/tags/ai/", 2]] as const
  ) {
    const res = get(path + "index.xml");
    const xml = await res.text();
    ensure(
      res.status === 200 && xml.split("<item>").length === items + 1 &&
        xml.includes(`href="${origin + path}index.xml" rel="self"`),
      "Feed " + path + " " + (xml.split("<item>").length - 1),
    );
  }
  for (const [path, bytes] of files) {
    ensure(
      !/hello-world|Hello World/.test(path + new TextDecoder().decode(bytes)),
      "Retired article in " + path,
    );
  }
  for (const path of files.keys()) {
    const res = get(path);
    ensure(
      res.headers.get("cache-control") === cacheControl(path) &&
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
    () => checkRoutes(current.routes.filter((r) => r.from !== "/posts/")),
    () => checkRoutes(current.routes, new Map([[alias, alias]])),
    () =>
      checkRoutes(
        current.routes,
        new Map([[alias, "/posts/"], ["/posts/", alias]]),
      ),
    () => checkRoutes(current.routes, new Map([["/posts/page/1/", "/posts/"]])),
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
    ["weakness", "search"].includes(e.id)
  );
  const article = entries.find((e) => e.id === "weakness")!;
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
  const article = loadCollection().find((e) => e.id === "weakness")!;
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
    ...[first, second, "/posts/weakness/"].map((route, i) => ({
      kind: "project",
      route,
      status: "published",
      visibility: "public",
      date: (i === 0 ? start : next).toISOString(),
    })),
  ];
  const check = (date?: Date) =>
    reconcile(files, rows, undefined, date, sources);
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
  files.delete("/posts/weakness/index.html");
  expectFailure("Missing target /posts/weakness/");
});
