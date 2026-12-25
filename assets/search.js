/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/** @typedef {{title:string, summary:string, content:string, permalink:string, terms:Record<string,number>}} Row */

/** @param {string} text */
export function words(text) {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
}

// Browsers don't send the part of an address after "#", so searches stay
// private. Links made before that change have the search in "?q=".
/** @param {URL} url */
export function queryOf(url) {
  return new URLSearchParams(
    url.hash.startsWith("#q=") ? url.hash.slice(1) : url.search,
  )
    .get("q") ?? "";
}

/** @param {URL} url @param {string} q */
export function withQuery(url, q) {
  if (url.searchParams.has("q")) url.searchParams.delete("q");
  if (q) url.hash = "q=" + encodeURIComponent(q);
  else if (url.hash.startsWith("#q=")) url.hash = "";
  return url;
}

// A whole word counts double, so it beats a longer word that starts with it.
/** @param {Row["terms"]} terms @param {string} word */
function strength(terms, word) {
  let best = 0;
  for (const [term, weight] of Object.entries(terms)) {
    if (term.startsWith(word)) {
      best = Math.max(best, term === word ? weight * 2 : weight);
    }
  }
  return best;
}

/** @param {Pick<Row, "terms">[]} rows @param {string} q */
export function rank(rows, q) {
  const query = [...words(q)];
  if (q.trim() && !query.length) return [];
  return rows.flatMap(({ terms }, index) => {
    const scores = query.map((word) => strength(terms, word));
    return scores.includes(0)
      ? []
      : [{ index, score: scores.reduce((a, b) => a + b, 0) }];
  }).sort((a, b) => b.score - a.score || a.index - b.index);
}

/** @param {Pick<Row, "summary"|"content">} row @param {string} q */
export function excerpt(row, q) {
  const query = [...words(q)];
  const found = (/** @type {string} */ word) =>
    query.some((part) => word.startsWith(part));
  if (!query.length || [...words(row.summary)].some(found)) return row.summary;
  for (const match of row.content.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (found(match[0].toLowerCase())) {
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
      ["title", "summary", "content"].every((k) =>
        typeof row[k] === "string" && row[k]
      ) &&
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
  const input = form?.querySelector("input");
  const status = document.querySelector('[role="status"]');
  const list = document.getElementById("results");
  if (!form || !input || !list || !status) return;
  const items = [...list.children];
  try {
    const rows = await loadIndex(
      await fetch("/index.json"),
      items.map((item) => item.querySelector("a")?.getAttribute("href") ?? ""),
    );
    const update = () => {
      const q = input.value;
      const hits = rank(rows, q);
      list.replaceChildren(...hits.map(({ index }) => {
        const item = items[index];
        const text = item.querySelector("p + p") ??
          item.appendChild(document.createElement("p"));
        text.textContent = excerpt(rows[index], q);
        return item;
      }));
      status.textContent = !q.trim()
        ? "Showing everything"
        : hits.length
        ? hits.length + (hits.length === 1 ? " result" : " results")
        : "No matches. Try fewer or different words.";
      const url = withQuery(new URL(location.href), q);
      if (url.href !== location.href) {
        history.replaceState(history.state, "", url);
      }
    };
    const restore = () => {
      input.value = queryOf(new URL(location.href));
      update();
    };
    restore();
    addEventListener("popstate", () => {
      // The skip link also changes the address, but it isn't a new search.
      if (!location.hash || location.hash.startsWith("#q=")) restore();
    });
    form.addEventListener("input", update);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      list.querySelector("a")?.focus();
    });
    form.hidden = false;
  } catch {
    list.replaceChildren(...items);
    status.textContent = "Search isn’t working right now. Everything is below.";
  }
}
if (typeof document !== "undefined") enhance();
