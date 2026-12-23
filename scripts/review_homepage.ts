import { generate } from "../src/build.ts";
import { homepageBinding, homepageResponse } from "../src/preview.ts";
import { homepageReviewFiles } from "../src/review/homepage.ts";
import { loadCollection } from "../src/content/collection.ts";
import { ensure, instant } from "../src/content/validate.ts";
import { homepageInventory } from "../src/review/inventory.ts";

const preview = Deno.args[0] === "--preview";
ensure(
  Deno.args.length === (preview ? 2 : 1),
  "Usage: deno task homepage:review or deno task homepage:preview <ISO date or timestamp>",
);
const clock = new Date(instant(Deno.args.at(-1)!));
const entries = loadCollection();
const report = await homepageInventory(entries, clock);
for (const project of report.projects) {
  if (project.needsClassification) {
    console.error("Editorial classification needed for " + project.id);
  }
}
if (preview) {
  const published = await generate(clock, entries);
  const styles = await Deno.readFile("assets/homepage-review.css");
  const files = homepageReviewFiles(published.files, report, entries, styles);
  Deno.serve(homepageBinding, (request) => homepageResponse(files, request));
} else {
  console.log(JSON.stringify(report, null, 2));
}
