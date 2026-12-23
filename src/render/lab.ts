import type { Entry } from "../content/types.ts";
import type { Layout } from "./layout.ts";
import { list } from "./topics.ts";
import { escape } from "./html.ts";

export function lab(layout: Layout, entries: Entry[]) {
  function section(type: Entry["type"], title: string) {
    const group = entries.filter((e) => e.type === type);
    return group.length ? `<h2>${title}</h2>${list(group)}` : "";
  }
  return layout(
    "/lab/",
    "Lab",
    `<h1>Lab</h1>
    ${section("experiment", "Experiments")}
    ${section("playbook", "Playbooks")}
    ${section("article", "From Dolfo Writes")}`,
  );
}

export function limitations(e: Entry) {
  return e.type === "experiment" && e.limitations
    ? `<h2>Limitations</h2><p>${escape(e.limitations)}</p>`
    : "";
}
