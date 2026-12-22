import { authors, type Entry } from "../content/types.ts";
import { escape } from "./html.ts";
import { layout } from "./layout.ts";
import { contents, related } from "./reading.ts";
import { date, hubs, list, topicLinks } from "./topics.ts";
import type { markdown } from "./markdown.ts";

function picks(posts: Entry[], ids: string[]) {
  return ids.flatMap((id) => posts.filter((e) => e.id === id));
}
export function home(posts: Entry[]) {
  const selected = picks(posts, ["workchoir-origin", "docker-sandboxes"]);
  const recent = posts.filter((e) => !selected.includes(e)).slice(0, 3);
  return layout(
    "/",
    "Home",
    `<p class="eyebrow">Dolfo / Engineering notes</p>
 <h1>Building software and leading teams</h1>
 <p class="lead">I’m Dolfo. I write about the way teams deliver software, from coaching engineers to coordinating work with AI agents.</p>
 ${selected.length ? `<h2>What I’m building</h2>${list(selected)}` : ""}
 ${recent.length ? `<h2>Recent writing</h2>${list(recent, true)}` : ""}
 <a href="/posts/">Explore writing →</a>`,
  );
}
export function writing(posts: Entry[]) {
  const selected = picks(posts, [
    "delivery-modes",
    "workchoir-origin",
    "mentoring",
    "tdd",
  ]);
  return layout(
    "/posts/",
    "Writing",
    `<h1>Writing</h1>
 <p><a href="/posts/archive/">Chronological archive →</a></p>
 <h2>Start here</h2>${list(selected.length ? selected : posts.slice(0, 3))}
 <h2>Browse by topic</h2>${topicLinks(hubs(posts).map((g) => g.id))}`,
  );
}
export function archive(posts: Entry[]) {
  return layout(
    "/posts/archive/",
    "Writing archive",
    `<a href="/posts/">Writing</a><h1>Writing archive</h1>${list(posts, true)}`,
  );
}
export function article(
  e: Entry,
  rendered: Awaited<ReturnType<typeof markdown>>,
  posts: Entry[],
) {
  const { html, headings, content, hasCode } = rendered;
  const minutes = Math.ceil(content.trim().split(/\s+/).length / 220);
  const more = related(e, posts);
  const cover = e.cover;
  return layout(
    e.route,
    e.title,
    `<article><header><a href="/posts/">Writing</a>
 <h1>${escape(e.title)}</h1>${
      e.summary ? `<p class="lead">${escape(e.summary)}</p>` : ""
    }
 <p class="meta">By ${escape(authors[e.author].name)} · Published ${
      date(e.publishedAt!)
    }${
      e.updatedAt ? " · Updated " + date(e.updatedAt) : ""
    } · ${minutes} min read</p>
 ${topicLinks(e.topics)}</header>
 ${
      cover
        ? `<figure><img src="${escape(cover.image)}" alt="${
          escape(cover.alt)
        }">${
          cover.caption
            ? `<figcaption>${escape(cover.caption)}</figcaption>`
            : ""
        }</figure>`
        : ""
    }
 ${contents(headings)}
 <section class="prose">${html}</section>
 ${
      e.references?.length
        ? `<h2>References</h2><ul>${
          e.references.map((url) =>
            `<li><a href="${escape(url)}">${escape(url)}</a></li>`
          ).join("")
        }</ul>`
        : ""
    }
 </article>
 ${
      more.length
        ? `<aside><h2>Related writing</h2>${list(more, true)}</aside>`
        : ""
    }
 ${hasCode ? '<script type="module" src="/assets/reading.js"></script>' : ""}`,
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
