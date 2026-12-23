// PROTOTYPE, throwaway. Theme, contents highlight, copy, search and the switcher bar.
const root = document.documentElement;
const q = new URLSearchParams(location.search);
const keep = (key, fallback) => q.get(key) ?? sessionStorage.getItem(key) ?? fallback;
let theme = keep("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const kind = location.pathname.includes("writes") ? "alt-writes" : "alt-article";
let alt = (q.get("alt") ?? sessionStorage.getItem(kind) ?? "0") === "1";
const embedded = self !== top;
function apply() {
  root.dataset.t = theme;
  root.classList.toggle("alt", alt);
  sessionStorage.setItem("theme", theme);
  sessionStorage.setItem(kind, alt ? "1" : "0");
  document.querySelector("#theme")?.setAttribute("aria-pressed", String(theme === "dark"));
}
apply();
addEventListener("DOMContentLoaded", () => {
  apply();
  document.querySelector("#theme").onclick = () => {
    theme = theme === "dark" ? "light" : "dark";
    apply();
  };

  // Highlight the section being read.
  const links = [...document.querySelectorAll(".rail a")];
  const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  const mark = () => {
    let now = -1;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .3) now = i; });
    links.forEach((a, i) => i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  if (links.length) { addEventListener("scroll", mark, { passive: true }); mark(); }

  for (const b of document.querySelectorAll(".code button")) {
    b.onclick = async () => {
      await navigator.clipboard.writeText(b.previousElementSibling.textContent);
      b.textContent = "Copied";
      setTimeout(() => b.textContent = "Copy", 2000);
    };
  }

  const input = document.querySelector("#q");
  if (input) {
    const items = [...document.querySelectorAll("#results li")];
    input.oninput = () => {
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      let n = 0;
      for (const li of items) {
        li.hidden = !words.every((w) => li.textContent.toLowerCase().includes(w));
        if (!li.hidden) n++;
      }
      document.querySelector(".count").textContent = !words.length
        ? "Showing everything"
        : n ? `${n} ${n === 1 ? "result" : "results"}` : "No matches. Try fewer or different words.";
    };
  }

  if (embedded || q.has("bare")) return;
  const pages = {
    index: "Homepage", writes: "Dolfo Writes", codes: "Dolfo Codes", about: "Dolfo About", search: "Search",
    "article-team-modes": "Article: tables, long", "article-introducing-workchoir": "Article: code, images", "article-weakness": "Article: short, no headings",
    "project-workchoir": "Project: WorkChoir", "project-ai-hub-house": "Project: no link or articles",
  };
  const here = location.pathname.split("/").pop().replace(".html", "") || "index";
  const names = here === "writes" ? ["Groups stacked", "Groups side by side"] : here.startsWith("article") ? ["Contents beside", "Contents on top"] : null;
  const bar = document.createElement("div");
  bar.id = "bar";
  bar.innerHTML = `<select aria-label="Prototype page">${pages[here] ? "" : "<option>Other page</option>"}${Object.entries(pages).map(([k, n]) => `<option value="${k}"${k === here ? " selected" : ""}>${n}</option>`).join("")}</select>${names ? `<button id="flip"></button>` : ""}<button id="phone">Phone width</button>`;
  document.body.append(bar);
  bar.querySelector("select").onchange = (e) => location.href = e.target.value + ".html";
  const flip = bar.querySelector("#flip");
  const label = () => { if (flip) flip.textContent = `${alt ? "B" : "A"}: ${names[+alt]} ⇄`; };
  if (flip) flip.onclick = () => { alt = !alt; apply(); label(); };
  label();
  bar.querySelector("#phone").onclick = (e) => {
    const old = document.querySelector("#frame");
    if (old) old.remove();
    else {
      const f = document.createElement("div");
      f.id = "frame";
      f.innerHTML = `<iframe title="Phone width" src="${location.pathname}"></iframe>`;
      document.body.append(f);
    }
    e.target.textContent = old ? "Phone width" : "Full width";
  };
});
