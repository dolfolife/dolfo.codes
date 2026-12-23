import { loadCollection } from "../src/content/collection.ts";
import { ensure, instant } from "../src/content/validate.ts";
import { homepageInventory } from "../src/review/inventory.ts";

ensure(
  Deno.args.length === 1,
  "Usage: deno task homepage:review <ISO date or timestamp>",
);
const clock = new Date(instant(Deno.args[0]));
const report = await homepageInventory(loadCollection(), clock);
for (const project of report.projects) {
  if (project.needsClassification) {
    console.error("Editorial classification needed for " + project.id);
  }
}
console.log(JSON.stringify(report, null, 2));
