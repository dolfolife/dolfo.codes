import current from "../docs/migration-map.json" with { type: "json" };
import baseline from "../docs/migration-baseline.json" with { type: "json" };
import { origin, redirects as redirectsFor } from "../src/content/routes.ts";
import { ensure, instant } from "../src/content/validate.ts";
import { preview } from "../src/preview.ts";

type Row = Pick<typeof current.routes[number], "from" | "to" | "decision">;
type Source = Pick<
  typeof current.sources[number],
  "kind" | "route" | "status" | "visibility" | "date"
>;
// Probe the same withheld inventory on the host as in local reconciliation.
export const withheldPaths = current.routes.filter(({ decision }) =>
  ["exclude-draft", "exclude-archived", "exclude-removed", "review"].includes(
    decision,
  )
).map(({ from }) => from);

export function reconcile(
  files: Map<string, Uint8Array>,
  rows: Row[] = current.routes,
  redirects: ReadonlyMap<string, string> = redirectsFor(files),
  clock?: Date,
  sources: Source[] = current.sources,
) {
  // Without an explicit historical clock, require the entire release inventory.
  const future = new Set<string>();
  if (clock) {
    ensure(Number.isFinite(clock.getTime()), "Invalid compatibility clock");
    for (const source of sources) {
      if (
        source.kind === "project" && source.status === "published" &&
        source.visibility === "public" && source.date &&
        instant(source.date) > clock.getTime() &&
        !baseline.routes.some((r) => r.from === source.route)
      ) {
        future.add(source.route);
      }
    }
  }
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  const get = (path: string) => preview(files, new Request(origin + path));
  for (const { from, to, decision } of rows) {
    ensure(!seen.has(from), "Duplicate route " + from);
    seen.add(from);
    const response = get(from);
    let outcome = decision;
    switch (decision) {
      case "alias":
        ensure(
          to && redirects.get(from) === to && !redirects.has(to) &&
            files.has(to + "index.html") && !files.has(from + "index.html"),
          "Invalid alias " + from,
        );
        ensure(
          response.status === 308 && response.headers.get("location") === to &&
            get(to).status === 200,
          "Expected one hop " + from,
        );
        break;
      case "preserve":
      case "verify-taxonomy":
        ensure(from === to, "Unexpected destination " + from);
        if (decision === "preserve" && future.has(from)) {
          outcome = "exclude-future";
          ensure(response.status === 404, "Premature target " + from);
        } else if (from === "/robots.txt") {
          outcome = "pending-policy";
          ensure(
            response.status === 404 && !files.has(from),
            "Unapproved robots",
          );
        } else if (from === "/404.html") {
          ensure(files.has(from) && response.status === 404, "Missing 404");
        } else ensure(response.status === 200, "Missing target " + from);
        break;
      case "review":
        ensure(
          baseline.routes.some((r) =>
            r.from === from && r.decision === "review"
          ),
          "Unclassified route " + from,
        );
        // Historical theme bundles remain withheld.
        if (to !== null || response.status !== 404) {
          throw Error("Unexpected bundle " + from);
        }
        break;
      case "exclude-draft":
      case "exclude-archived":
      case "exclude-removed":
        ensure(
          to === null && response.status === 404,
          "Excluded route " + from,
        );
        break;
      default:
        throw Error("Unclassified route " + from);
    }
    counts.set(outcome, (counts.get(outcome) ?? 0) + 1);
  }
  for (
    const path of [
      ...baseline.routes.map((r) => r.from),
      ...sources.map((s) => s.route),
      ...redirects.keys(),
    ]
  ) ensure(seen.has(path), "Unclassified route " + path);
  return Object.fromEntries(counts);
}

if (import.meta.main) {
  const root = Deno.args[0] + "/www";
  const files = new Map<string, Uint8Array>();
  const load = (dir: string) => {
    for (const entry of Deno.readDirSync(root + dir)) {
      const path = dir + "/" + entry.name;
      if (entry.isDirectory) load(path);
      else {
        ensure(entry.isFile, "Invalid file " + path);
        files.set(path, Deno.readFileSync(root + path));
      }
    }
  };
  load("");
  const clock = Deno.args[1] === undefined ? undefined : new Date(Deno.args[1]);
  console.log(
    "Local route reconciliation",
    reconcile(files, current.routes, undefined, clock),
  );
}
