import { generate } from "../src/build.ts";
import { rank, readState } from "../assets/search.js";
import type { searchRecord } from "../src/render/search_index.ts";
import { ensure, instant } from "../src/content/validate.ts";

const [timestamp = "2026-12-22T00:00:00Z"] = Deno.args;
ensure(
  Deno.args.length <= 1 && timestamp.endsWith("Z"),
  "Expected one UTC clock (YYYY-MM-DDTHH:mm:ssZ)",
);
const clock = new Date(instant(timestamp));
const { files, manifest } = await generate(clock);
const bytes = files.get("/index.json")!;
const rows: ReturnType<typeof searchRecord>[] = JSON.parse(
  new TextDecoder().decode(bytes),
);
const legacy = rows.map(({ title, permalink, summary, content }) => ({
  title,
  permalink,
  summary,
  content,
}));
console.log(
  clock.toISOString(),
  Deno.version.deno,
  Deno.build.target,
  rows.length,
  "records",
  new TextEncoder().encode(JSON.stringify(legacy) + "\n").length,
  "legacy bytes",
  bytes.length,
  "indexed bytes",
);
function median(run: () => unknown) {
  for (let i = 0; i < 100; i++) run();
  const samples = Array.from({ length: 9 }, () => {
    const start = performance.now();
    for (let i = 0; i < 500; i++) run();
    return (performance.now() - start) * 1000 / 500;
  });
  return samples.sort((a, b) => a - b)[4].toFixed(2);
}
for (
  const q of [
    "leadership",
    "TDD",
    "Docker",
    "WorkChoir",
    "Monara",
    "AI Hub House",
  ]
) {
  const state = readState(new URLSearchParams({ q }));
  const baseline = () =>
    legacy.flatMap(({ title, summary, content }, index) =>
      [title, summary, content].join(" ").toLowerCase().includes(
          q.toLowerCase(),
        )
        ? [{ index }]
        : []
    );
  const weighted = () => rank(rows, state);
  for (const run of [baseline, weighted]) {
    console.log(
      q,
      run.name,
      median(run),
      "us",
      run().map(({ index }) => manifest.resources[index].id).join(",") ||
        "(no hits)",
    );
  }
}
