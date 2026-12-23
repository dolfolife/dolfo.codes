import { generate } from "../src/build.ts";
import { loadCollection } from "../src/content/collection.ts";
import { selectPublic } from "../src/content/eligibility.ts";
import { inLab } from "../src/content/routes.ts";
import type { PublicEvidence } from "../src/content/types.ts";
import { ensure, instant } from "../src/content/validate.ts";
import { agents } from "../src/knowledge/discovery.ts";
import { approach } from "../src/render/approach.ts";
import { createLayout } from "../src/render/layout.ts";
import { home } from "../src/render/pages.ts";
import { checkJourney } from "./check_journey.ts";
import { checkBudgets, measure } from "./check_performance.ts";

export function comparison(
  files: ReadonlyMap<string, Uint8Array>,
  evidence: PublicEvidence,
) {
  const article = evidence.articles[0];
  ensure(
    article?.verification === "article-verified" && article.decision &&
      (article.benefit && article.cost || article.alternatives.length) &&
      evidence.profile?.approachClaims.some((c) =>
        c.sourceIds.includes(article.sourceId)
      ),
    "Review needs a verified example, approach, decision and trade-off",
  );
  checkJourney(files, evidence);
  const a = new TextDecoder().decode(files.get("/index.html"));
  const b = a.replace(
    approach(evidence).html,
    () => approach(evidence, "example").html,
  );
  const result = new Map(files);
  result.set("/index.html", new TextEncoder().encode(b));
  checkJourney(result, evidence, "example");
  return result;
}

if (import.meta.main) {
  const [stamp, mode] = Deno.args;
  ensure(
    stamp?.endsWith("Z") &&
      (Deno.args.length === 1 ||
        (Deno.args.length === 2 && mode === "--fixture")),
    "Expected UTC instant and optional --fixture",
  );
  const clock = new Date(instant(stamp));
  const entries = loadCollection();
  const build = await generate(clock, entries);
  const a = new Map(build.files);
  let evidence = build.evidence;
  if (mode) {
    const { complete } = await import("../tests/fixtures/assistance.ts");
    evidence = complete();
    const { records } = await selectPublic(entries, clock);
    const layout = createLayout(
      new Set([...build.manifest.generated, ...records.map((e) => e.route)]),
    );
    const encode = new TextEncoder();
    a.set(
      "/index.html",
      encode.encode(home(
        layout,
        records.filter((e) => e.type === "article"),
        records.filter((e) => e.type === "project"),
        records.filter(inLab),
        evidence,
      )),
    );
    a.set(
      "/agents/index.html",
      encode.encode(
        agents(layout, records.some((e) => e.markdownApproved), evidence),
      ),
    );
  }
  const b = comparison(a, evidence);
  for (const files of [a, b]) checkBudgets(measure(files));
  Deno.mkdirSync(".build", { recursive: true });
  ensure(Deno.lstatSync(".build").isDirectory, "Invalid build directory");
  const root = Deno.makeTempDirSync({
    dir: ".build",
    prefix: mode ? "journey-review-fixture-" : "journey-review-",
  });
  for (const [variant, files] of [["A", a], ["B", b]] as const) {
    for (const [path, bytes] of files) {
      const file = root + "/" + variant + path;
      Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
      Deno.writeFileSync(file, bytes, { createNew: true });
    }
  }
  console.log(
    mode ? "Synthetic fixture only" : "Owner review only",
    stamp,
    evidence.revision,
    root,
  );
}
