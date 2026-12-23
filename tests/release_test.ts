import { checkIsolation } from "../scripts/check_journey.ts";
import { generate } from "../src/build.ts";
import { ensure } from "../src/content/validate.ts";
import { fingerprint, verifyRelease } from "../scripts/check_release.ts";
import { checkBudgets, measure } from "../scripts/check_performance.ts";

Deno.test("release fingerprint binds paths, private manifest and exact bytes in stable order", async () => {
  const files = new Map([
    ["/manifest.json", new Uint8Array([1])],
    ["/www/index.html", new Uint8Array([2, 3])],
  ]);
  const digest = await fingerprint(files);
  ensure(
    await verifyRelease(new Map([...files].reverse()), files) === digest,
    "Unstable digest",
  );
  for (
    const [path, bytes, message] of [
      ["/www/index.html", [2, 4], "Changed bytes"],
      ["/manifest.json", [0], "Changed bytes"],
      ["/www/extra", [], "Unexpected file"],
      ["/www/journey-review/B/index.html", [], "Unexpected file"],
      ["/www/index.html", null, "Missing file"],
    ] as const
  ) {
    const copy = new Map(files);
    if (bytes) copy.set(path, new Uint8Array(bytes));
    else copy.delete(path);
    ensure(await fingerprint(copy) !== digest, "Mutation missed");
    try {
      await verifyRelease(copy, files);
    } catch (error) {
      if (String(error).includes(message)) continue;
      throw error;
    }
    throw Error("Accepted " + message);
  }
});

Deno.test("raw byte budgets separate search from catalogs and catch oversized pages", () => {
  const files = new Map(
    [
      "/index.html",
      "/404.html",
      "/site.css",
      "/search.js",
      "/reading.js",
      "/index.json",
      "/knowledge/index.json",
      "/image.svg",
    ].map((path) => [path, new Uint8Array(10)]),
  );
  const sizes = measure(files);
  checkBudgets(sizes);
  ensure(
    sizes.html === 20 && sizes.largestPage === 10 && sizes.javascript === 20 &&
      sizes.css === 10 && sizes.media === 10 && sizes.search === 10 &&
      sizes.total === 80,
    "Wrong byte counts",
  );
  files.set("/index.html", new Uint8Array(40001));
  try {
    checkBudgets(measure(files));
  } catch (error) {
    if (String(error).includes("largestPage exceeds")) return;
    throw error;
  }
  throw Error("Accepted oversized page");
});

Deno.test("public build ships the shared stylesheet within release budgets", async () => {
  const { files } = await generate(new Date("2026-12-23T00:00:00Z"));
  checkIsolation(files);
  const sizes = measure(files);
  ensure(
    sizes.css === Deno.statSync("assets/site.css").size,
    "Unexpected CSS payload",
  );
  checkBudgets(sizes);
});
