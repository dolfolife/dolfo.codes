import { authors, type Entry } from "../content/types.ts";
import { escape } from "./html.ts";
import { layout } from "./layout.ts";

function list(entries: Entry[]) {
  return `<ol>${
    entries.map((e) =>
      `<li><time>${escape(e.publishedAt!.slice(0, 10))}</time><a href="${
        escape(e.route)
      }">${escape(e.title)}</a>${e.summary ? escape(e.summary) : ""}</li>`
    ).join("")
  }</ol>`;
}
export function home(entries: Entry[]) {
  return layout(
    "/",
    "Home",
    `<h1>Building software and leading teams</h1><p>Dolfo’s notes on engineering leadership, delivery and building with AI.</p><h2>Recent writing</h2>${
      list(entries.slice(0, 3))
    }<a href="/posts/">All writing →</a>`,
  );
}
export function writing(entries: Entry[]) {
  return layout("/posts/", "Writing", "<h1>Writing</h1>" + list(entries));
}
export function article(e: Entry, html: string) {
  const cover = e.cover;
  return layout(
    e.route,
    e.title,
    `<article><header><h1>${escape(e.title)}</h1><small>${
      escape(authors[e.author].name)
    } · <time>${escape(e.publishedAt!.slice(0, 10))}</time></small></header>
${
      cover
        ? `<figure><img src="${escape(cover.image)}" alt="${
          escape(cover.alt)
        }"><figcaption>${escape(cover.caption ?? "")}</figcaption></figure>`
        : ""
    }
<section>${html}</section></article>`,
    e.language,
  );
}
export function search(entry: Entry, entries: Entry[]) {
  return layout(
    entry.route,
    entry.title,
    `<h1>${escape(entry.title)}</h1>
<label hidden>Search writing<input type="search"></label><p role="status"></p>${
      list(entries)
    }
<script type="module">
const input=document.querySelector("input"), status=document.querySelector('[role="status"]');
try {
 const response=await fetch("/index.json");
 const records=await response.json();
 const items=[...document.querySelectorAll("ol li")];
 input.parentElement.hidden=false;
 input.addEventListener("input",()=>{
 const query=input.value.trim().toLowerCase();
 let count=0;
 items.forEach((item,i)=>{
 const {title,summary,content}=records[i];
 item.hidden=![title,summary,content].join(" ").toLowerCase().includes(query);
 if(!item.hidden) count++;
 });
 status.textContent=query?(count?count+" matches":"No matches. Try another term."):"";
 });
} catch {status.textContent="Search unavailable. Browse all writing below."}
</script>`,
    entry.language,
  );
}
