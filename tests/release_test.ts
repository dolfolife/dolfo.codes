import { checkIsolation } from "../scripts/check_pages.ts";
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
      "/text.woff2",
    ].map((path) => [path, new Uint8Array(10)]),
  );
  const sizes = measure(files);
  checkBudgets(sizes);
  ensure(
    sizes.html === 20 && sizes.largestPage === 10 && sizes.javascript === 20 &&
      sizes.css === 10 && sizes.media === 10 && sizes.search === 10 &&
      sizes.fonts === 10 && sizes.total === 90,
    "Wrong byte counts",
  );
  for (
    const [path, size, budget] of [
      ["/index.html", 40001, "largestPage"],
      ["/text.woff2", 160001, "fonts"],
      ["/site.css", 14001, "css"],
      ["/image.svg", 200001, "largestMedia"],
    ] as const
  ) {
    const copy = new Map(files);
    copy.set(path, new Uint8Array(size));
    let error = "";
    try {
      checkBudgets(measure(copy));
    } catch (caught) {
      error = String(caught);
    }
    ensure(error.includes(budget + " exceeds"), "Accepted oversized " + path);
  }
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
