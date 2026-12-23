import { type Entry, topics } from "../content/types.ts";
import { escape } from "./html.ts";
import type { Layout } from "./layout.ts";
import { hubs, list } from "./topics.ts";

function option(value: string, label = value) {
  return `<option value="${escape(value)}">${escape(label)}</option>`;
}

export function search(layout: Layout, entry: Entry, entries: Entry[]) {
  const types = [...new Set(entries.map((e) => e.type))].sort();
  const languages = [...new Set(entries.map((e) => e.language))].sort();
  return layout(
    entry.route,
    entry.title,
    `<h1>${escape(entry.title)}</h1>
<form role="search" hidden>
<label>Search all words<input type="search" name="q"></label>
<label>Type<select name="type"><option value="">All types</option>${
      types.map((t) => option(t, t[0].toUpperCase() + t.slice(1))).join("")
    }</select></label>
<label>Topic<select name="topic"><option value="">All topics</option>${
      hubs(entries).map((g) => option(g.id, topics[g.id])).join("")
    }</select></label>
<label>Language<select name="language"><option value="">All languages</option>${
      languages.map((l) => option(l)).join("")
    }</select></label>
<button type="reset">Clear all</button>
</form>
<p role="status">Browse all entries below.</p>
<div class="topics"><a id="search-writing" href="/posts/">Browse writing</a></div>
${list(entries)}
<script type="module" src="/assets/search.js"></script>`,
    entry.language,
  );
}
