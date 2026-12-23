import { loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import type { Entry } from "../src/content/types.ts";
import { contents, keepReading, rail, related } from "../src/render/reading.ts";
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
  let reserved = false;
  try {
    routeFor({ ...base, slug: "archive" });
  } catch {
    reserved = true;
  }
  ensure(reserved, "archive collision");
});

Deno.test("reading layout wraps titles and contains wide code and tables", () => {
  const css = Deno.readTextFileSync("assets/site.css").replace(/\s+/g, " ");
  ensure(/body \{[^}]*overflow-wrap: anywhere;/.test(css), "Long words");
  ensure(
    /main \{[^}]*max-width: 42rem;/.test(css) &&
      css.includes(".prose>*{max-width:42rem;") &&
      /\.prose>:is\(\.scroll,[^{]*\{max-width:56rem\}/.test(css),
    "Reading measure",
  );
  ensure(
    css.includes(".scroll,pre{overflow:auto;"),
    "Local scrolling",
  );
  const [narrow, wide] = css.split(/@media \(min-width:\s*48rem\)/);
  ensure(
    !narrow.includes("grid-template-columns") &&
      wide?.includes("grid-template-columns:"),
    "Stack entries below 48rem",
  );
});

Deno.test("contents list the main sections once there are three", () => {
  const heading = (id: string, level = 2) => ({
    id,
    label: id + " <b>",
    level,
  });
  const two = [heading("a"), heading("b"), heading("c", 3), heading("d", 3)];
  ensure(!contents(two) && !rail(two), "Too few sections");
  for (const html of [contents, rail].map((f) => f([...two, heading("e")]))) {
    ensure(
      [...html.matchAll(/href="#(\w)">\w &lt;b&gt;</g)].map((m) => m[1])
        .join() === "a,b,e",
      "Sections " + html,
    );
  }
});

Deno.test("Keep reading takes the project, related entries, then the group", () => {
  const base = {
    ...loadCollection().find((e) => e.id === "delivery-modes")!,
    related: [],
    projects: [],
  } as Entry;
  const make = (id: string, more = {}) => ({ ...base, id, ...more }) as Entry;
  const entries = [
    make("newer"),
    make("elsewhere", { group: "building" }),
    make("incoming", { group: "building", related: ["current"] }),
    make("related", { group: "building" }),
    make("tool", { type: "project", group: undefined }),
    make("older"),
  ];
  const ids = (more = {}) =>
    keepReading(make("current", more), entries).map((e) => e.id).join();
  ensure(ids() === "incoming,newer,older", ids());
  ensure(
    ids({ projects: ["tool"], related: ["related"] }) ===
      "tool,related,incoming",
    "order",
  );
  ensure(!keepReading(make("current"), [make("current")]).length, "alone");
});
