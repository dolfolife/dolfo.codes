/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/** @typedef {{title:string, summary:string, content:string, permalink:string, type:string, topics:readonly string[], language:string, terms:Record<string,number>}} Row */
/** @typedef {{q:string,type:string,topic:string,language:string}} State */

/** @param {string} text */
export function words(text) {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
}

/** @param {URLSearchParams|FormData} params */
export function readState(params) {
  return {
    q: String(params.get("q") ?? ""),
    type: String(params.get("type") ?? ""),
    topic: String(params.get("topic") ?? ""),
    language: String(params.get("language") ?? ""),
  };
}

/** @param {URL} url @param {State} state */
export function writeState(url, state) {
  for (const [key, value] of Object.entries(state)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return url;
}

/** @param {Row[]} rows @param {State} state */
export function rank(rows, { q, type, topic, language }) {
  const query = words(q);
  if (q.trim() && !query.size) return [];
  return rows.flatMap((row, index) => {
    if (
      type && type !== row.type || topic && !row.topics.includes(topic) ||
      language && language !== row.language
    ) return [];
    let score = 0;
    for (const word of query) {
      if (!Object.hasOwn(row.terms, word)) return [];
      score += row.terms[word];
    }
    return [{ index, score }];
  }).sort((a, b) => b.score - a.score || a.index - b.index);
}

/** @param {Row} row @param {Set<string>} query */
export function excerpt(row, query) {
  if (!query.size || [...words(row.summary)].some((w) => query.has(w))) {
    return row.summary;
  }
  for (const match of row.content.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (query.has(match[0].toLowerCase())) {
      const start = Math.max(0, match.index - 65);
      return (start ? "…" : "") + row.content.slice(start, start + 180).trim() +
        (start + 180 < row.content.length ? "…" : "");
    }
  }
  return row.summary;
}

/** @param {Response} response @param {string[]} routes @returns {Promise<Row[]>} */
export async function loadIndex(response, routes) {
  if (!response.ok) throw Error("Search unavailable");
  const rows = await response.json();
  if (
    !Array.isArray(rows) || rows.length !== routes.length ||
    !rows.every((row, i) =>
      row?.permalink === "https://dolfo.codes" + routes[i] &&
      ["title", "summary", "content", "type", "language"].every((k) =>
        typeof row[k] === "string" && row[k]
      ) &&
      Array.isArray(row.topics) &&
      row.topics.every((/** @type {unknown} */ t) => typeof t === "string") &&
      row.terms && typeof row.terms === "object" && !Array.isArray(row.terms) &&
      Object.keys(row.terms).length &&
      Object.values(row.terms).every((weight) =>
        weight === 1 || weight === 4 || weight === 8
      )
    )
  ) throw Error("Incompatible search index");
  return rows;
}

async function enhance() {
  const form = document.querySelector("form");
  const status = document.querySelector('[role="status"]');
  const list = document.querySelector("ol");
  if (!form || !list || !status) return;
  const items = [...list.querySelectorAll("li")];
  try {
    const rows = await loadIndex(
      await fetch("/index.json"),
      items.map((item) => item.querySelector("a")?.getAttribute("href") ?? ""),
    );
    const controls = form.querySelectorAll("input,select");
    const update = () => {
      const state = readState(new FormData(form));
      const hits = rank(rows, state);
      const query = words(state.q);
      list.replaceChildren(...hits.map(({ index }) => {
        const item = items[index];
        const box = item.querySelector("div");
        if (box) {
          const preview = box.querySelector("p") ?? document.createElement("p");
          preview.textContent = excerpt(rows[index], query);
          box.append(preview);
        }
        return item;
      }));
      status.textContent = hits.length
        ? hits.length + (hits.length === 1 ? " result" : " results")
        : "No results. Try different words or clear the filters.";
      const url = writeState(new URL(location.href), state);
      if (url.href !== location.href) {
        history.replaceState(history.state, "", url);
      }
    };
    const restore = (params = new URLSearchParams(location.search)) => {
      for (const control of controls) {
        if (
          control instanceof HTMLInputElement ||
          control instanceof HTMLSelectElement
        ) {
          control.value = params.get(control.name) ?? "";
          if (
            control instanceof HTMLSelectElement && control.selectedIndex < 0
          ) control.selectedIndex = 0;
        }
      }
      update();
    };
    restore();
    addEventListener("popstate", () => restore());
    form.addEventListener("input", update);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      (list.querySelector("a") ?? document.getElementById("search-writing"))
        ?.focus();
    });
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      restore(new URLSearchParams());
      form.querySelector("input")?.focus();
    });
    form.hidden = false;
  } catch {
    list.replaceChildren(...items);
    status.textContent = "Search unavailable. Browse all entries below.";
  }
}
if (typeof document !== "undefined") enhance();
