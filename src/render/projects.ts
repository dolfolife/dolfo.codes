import { type Entry, lifecycleLabel } from "../content/types.ts";
import type { Layout } from "./layout.ts";
import { escape } from "./html.ts";
import { list } from "./topics.ts";

export function projects(layout: Layout, entries: Entry[]) {
  return layout(
    "/projects/",
    "Dolfo Codes",
    `<h1>Dolfo Codes</h1>${list(entries)}`,
  );
}

export function projectDetails(e: Extract<Entry, { type: "project" }>) {
  const links = [
    ["Repository", e.repository],
    ["Documentation", e.documentation],
    [
      e.websitePurpose === "waitlist" ? "Join the waitlist" : "Website",
      e.website,
    ],
  ]
    .map(([label, url]) => url ? `<a href="${escape(url)}">${label}</a>` : "")
    .filter(Boolean);
  return `<p class="lifecycle">Project status · ${
    escape(lifecycleLabel(e.lifecycle))
  }</p>${links.length ? `<p class="artifacts">${links.join(" ")}</p>` : ""}`;
}
