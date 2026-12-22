import { loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import type { Entry } from "../src/content/types.ts";
import { contents, related } from "../src/render/reading.ts";
import { hubs } from "../src/render/topics.ts";
import { routeFor } from "../src/content/routes.ts";

Deno.test("explicit links precede topic overlap, then newest and stable ID", () => {
  const base = loadCollection().find((e) => e.id === "delivery-modes")!;
  const current = { ...base, related: ["explicit"] };
  const entries: Entry[] = [
    { ...base, id: "explicit", topics: [] },
    { ...base, id: "b", topics: ["delivery"] },
    { ...base, id: "a", topics: ["delivery"] },
    { ...base, id: "both", publishedAt: "2020-01-01" },
    { ...base, id: "older", topics: ["delivery"], publishedAt: "2021-01-01" },
    { ...base, id: "unrelated", topics: [] },
    current,
  ];
  for (const posts of [entries, entries.toReversed()]) {
    ensure(
      related(current, posts).map((e) => e.id).join() === "explicit,both,a",
      "related order",
    );
  }
  ensure(
    hubs(entries).length === 2 && hubs([entries[0]]).length === 0,
    "empty topics",
  );
  ensure(!contents([]), "empty TOC");
  let reserved = false;
  try {
    routeFor({ ...base, slug: "archive" });
  } catch {
    reserved = true;
  }
  ensure(reserved, "archive collision");
});
