import { checkJourney } from "../scripts/check_journey.ts";
import { comparison } from "../scripts/review_journey.ts";
import { generate } from "../src/build.ts";
import { ensure } from "../src/content/validate.ts";
import { agents } from "../src/knowledge/discovery.ts";
import { layout } from "../src/render/layout.ts";
import { home } from "../src/render/pages.ts";
import { complete, docker, fixture, posts } from "./fixtures/assistance.ts";

function rejected(check: () => unknown, reason: string) {
  try {
    check();
  } catch (error) {
    if (String(error).includes(reason)) return;
    throw error;
  }
  throw Error("Accepted " + reason);
}

Deno.test("review changes only example order, heading levels and jump direction", async () => {
  const { files, evidence } = await generate(new Date("2026-12-23"));
  checkJourney(files, evidence);
  rejected(() => comparison(files, evidence), "verified example");
  const encode = new TextEncoder();
  const data = complete();
  const original = home(layout, posts, [], [docker], data);
  files.set("/index.html", encode.encode(original));
  files.set("/agents/index.html", encode.encode(agents(layout, true, data)));
  const b = comparison(files, data);
  ensure(b.size === files.size, "Unexpected routes");
  for (const [path, bytes] of files) {
    if (path !== "/index.html") ensure(b.get(path) === bytes, path);
  }
  const html = new TextDecoder().decode(b.get("/index.html"));
  const intro = original.slice(
    original.indexOf('<div class="intro">'),
    original.indexOf("    <article id="),
  ).trimEnd();
  const expected = original.replace(intro, "")
    .replace('<h2 class="eyebrow"', '<p class="eyebrow"')
    .replace("Featured example</h2>", "Featured example</p>")
    .replace("<h3>", "<h1>").replace("</h3>", "</h1>")
    .replace(
      "</aside></section>",
      () =>
        "</aside></section>" +
        intro.replace("<h1 ", "<h2 ").replace("</h1>", "</h2>").replace(
          "Explore example ↓",
          "Explore example ↑",
        ),
    );
  ensure(
    html === expected &&
      new TextDecoder().decode(files.get("/index.html")) === original,
    "Review changed copy, citations or controls",
  );
  rejected(() => checkJourney(b, data), "hierarchy");
  files.set(
    docker.route + "index.html",
    encode.encode(`rel="canonical" href="${docker.canonical}" href="/posts/"`),
  );
  rejected(() => checkJourney(files, data), "Broken citation");
  files.delete(docker.route + "index.html");
  rejected(() => checkJourney(files, data), "Missing journey page");
});

Deno.test("incomplete evidence retains Writing and cannot start comparison", () => {
  for (
    const state of ["article-verified", "index-only", "unavailable"] as const
  ) {
    const data = fixture(state);
    const encode = new TextEncoder();
    const files = new Map([
      ["/index.html", encode.encode(home(layout, posts, [], [], data))],
      ["/agents/index.html", encode.encode(agents(layout, true, data))],
      ["/posts/index.html", encode.encode('href="/posts/archive/"')],
      ["/posts/archive/index.html", encode.encode("<h1>Archive</h1>")],
      [
        docker.route + "index.html",
        encode.encode(
          `rel="canonical" href="${docker.canonical}" href="/posts/" id="three-attempts-for-one-editorial-decision"`,
        ),
      ],
    ]);
    checkJourney(files, data);
    rejected(() => comparison(files, data), "verified example");
    files.set("/agents/index.html", encode.encode('href="/#stale"'));
    rejected(() => checkJourney(files, data), "Missing journey target");
  }
});
