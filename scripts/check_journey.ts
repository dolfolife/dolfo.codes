import { ensure } from "../src/content/validate.ts";
import { origin } from "../src/content/routes.ts";
import type { PublicEvidence } from "../src/content/types.ts";
import { approach, featuredClaims } from "../src/render/approach.ts";
import { readTree } from "./check_release.ts";

type Files = ReadonlyMap<string, Uint8Array>;
const decoder = new TextDecoder();

export function checkIsolation(files: Files) {
  const forbidden =
    /journey-review|example-first|Explore example ↑|private design study|about this prototype|private local preview|ai-retrospective|a-year-of-building-with-ai|private_fixture|approvalRef|fingerprint"\s*:|Fixture &lt;choice&gt;|Test scope &lt;only&gt;/i;
  for (const [path, bytes] of files) {
    ensure(
      !forbidden.test(path) && !forbidden.test(decoder.decode(bytes)),
      "Private or review material in " + path,
    );
  }
}

export function checkJourney(
  files: Files,
  evidence: PublicEvidence,
  order: "approach" | "example" = "approach",
) {
  function page(route: string) {
    const bytes = files.get(route + "index.html");
    ensure(bytes, "Missing journey page " + route);
    return decoder.decode(bytes);
  }
  const home = page("/");
  const guide = page("/agents/");
  const writing = page("/posts/");
  ensure(
    writing.includes('href="/posts/archive/"') &&
      page("/posts/archive/").includes("<h1"),
    "Missing archive recovery",
  );
  ensure(
    home.includes(approach(evidence, order).html),
    "Unexpected journey hierarchy or evidence",
  );
  ensure(
    home.includes('<body><a class="skip" href="#site:main"') &&
      home.includes('<main id="site:main" tabindex="-1">') &&
      home.includes('id="theme"') &&
      home.includes('href="/posts/">Browse writing') &&
      home.includes('<details><summary id="question">') &&
      !/<form\b|<textarea\b|<details[^>]*\bopen\b/.test(home),
    "Missing static journey or unsolicited assistance",
  );
  let previous = 0;
  for (const [, level] of home.matchAll(/<h([1-6])\b/g)) {
    ensure(
      +level <= previous + 1 && (+level !== 1 || previous === 0),
      "Invalid heading order",
    );
    previous = +level;
  }
  ensure(previous > 0, "Missing main heading");
  const ids = [...home.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  ensure(
    new Set(ids).size === ids.length && ids.includes("approach"),
    "Missing or duplicate journey anchor",
  );
  for (const [, id] of (home + guide).matchAll(/href="\/?#([^"]+)"/g)) {
    ensure(ids.includes(id), "Missing journey target " + id);
  }
  for (
    const id of [
      "approach",
      ...evidence.articles.length ? ["example", "decision"] : [],
      ...featuredClaims(evidence).map((c) => "claim-" + c.id),
    ]
  ) {
    ensure(
      guide.includes(`href="/#${id}"`) &&
        home.includes(`id="${id}" tabindex="-1"`),
      "Missing guide reference " + id,
    );
  }
  if (evidence.profile) {
    ensure(
      guide.includes(`<code>${evidence.revision}</code>`),
      "Stale guide revision",
    );
  }
  const article = evidence.articles[0];
  if (!article) {
    ensure(
      !/id="(?:example|decision)|href="#(?:example|decision)"/.test(
        home,
      ),
      "Unexpected example",
    );
    return;
  }
  const decision = home.split('id="decision"')[1].split("<details>")[0];
  ensure(
    decision.includes('href="#approach"') &&
      decision.includes('href="/posts/"'),
    "Missing recovery",
  );
  if (article.verification !== "article-verified") {
    ensure(
      !decision.includes("Read the original article"),
      "Unverified original",
    );
    return;
  }
  const url = article.canonicalUrl;
  ensure(
    url && new URL(url).origin === origin &&
      decision.includes(`href="${url}">Read the original article`),
    "Missing original",
  );
  const original = page(new URL(url).pathname);
  ensure(
    original.includes(`rel="canonical" href="${url}"`) &&
      original.includes('href="/posts/"'),
    "Original canonical or recovery mismatch",
  );
  for (
    const [, fragment] of home.matchAll(
      /href="https:\/\/dolfo\.codes([^"#]+#[^"]+)"/g,
    )
  ) {
    const [path, id] = fragment.split("#");
    ensure(page(path).includes(`id="${id}"`), "Broken citation " + fragment);
  }
}

if (import.meta.main) {
  ensure(Deno.args.length === 1, "Expected build directory");
  const root = Deno.args[0];
  const manifest = Deno.readFileSync(root + "/manifest.json");
  const files = readTree(root + "/www");
  checkIsolation(files);
  checkIsolation(new Map([["/manifest.json", manifest]]));
  const { evidence } = JSON.parse(decoder.decode(manifest));
  checkJourney(files, evidence);
  console.log(
    "Public journey",
    evidence.revision,
    evidence.articles[0]?.verification ?? "Writing fallback",
    files.size,
    "files",
  );
}
