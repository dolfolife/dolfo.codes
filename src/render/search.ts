import type { Entry } from "../content/types.ts";
import { asset } from "./assets.ts";
import { escape } from "./html.ts";
import type { Layout } from "./layout.ts";

// Without scripts the box stays hidden and the page is a plain list.
export function search(layout: Layout, entry: Entry, entries: Entry[]) {
  return layout(
    entry.route,
    entry.title,
    `<h1 class="name">${escape(entry.title)}</h1>
<form role="search" hidden><label>Search articles and projects<input type="search" name="q" autocomplete="off"></label></form>
<p role="status">Showing everything</p>
<ul class="list" id="results">${
      entries.map((e) =>
        `<li><h2><a href="${escape(e.route)}">${escape(e.title)}</a></h2><p>${
          e.type[0].toUpperCase() + e.type.slice(1)
        }</p>${e.summary ? `<p>${escape(e.summary)}</p>` : ""}</li>`
      ).join("")
    }</ul>
<script type="module" src="${asset("search.js")}"></script>`,
    entry.language,
  );
}
