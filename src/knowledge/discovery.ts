import { mirrorCatalog } from "./markdown.ts";
import { origin } from "../content/routes.ts";
import type { Layout } from "../render/layout.ts";

const links = (available: boolean) => [
  ["/knowledge/index.json", "Content catalog"],
  ["/knowledge/topics.json", "Topic catalog"],
  ["/knowledge/projects.json", "Project catalog"],
  ...(available ? [[mirrorCatalog, "Markdown catalog"]] : []),
];

export function discovery(routes: ReadonlySet<string>, available = false) {
  const sections = [
    ["/agents/", "For Agents"],
    ...links(available),
    ["/posts/", "Dolfo Writes"],
    ["/topics/", "Topics"],
    ["/projects/", "Dolfo Codes"],
    ["/lab/", "Lab"],
    ["/about/", "Dolfo About"],
  ];
  return "# Dolfo\n\n> Engineering writing and public work by Dolfo. Cite the canonical HTML pages.\n\n## Discovery\n\n" +
    sections.filter(([path]) =>
      routes.has(path) || links(available).some(([href]) => href === path)
    ).map(([path, name]) => `- [${name}](${origin}${path})`).join("\n") + "\n";
}

export function agents(layout: Layout, available: boolean) {
  return layout(
    "/agents/",
    "For Agents",
    `<h1>For Agents</h1>
<p class="lead">Explore public writing and projects through read-only JSON catalogs. Each catalog has <code>version</code> 1.</p>
<ul>${
      links(available).map(([href, name]) =>
        `<li><a href="${href}">${name}</a></li>`
      )
        .join("")
    }</ul>
<h2>Find a source</h2>
<p>Choose a topic in <code>topics</code> and match its <code>resourceIds</code> to <code>id</code> in the content catalog’s <code>resources</code>. Follow <code>canonical</code> for the full HTML in the original <code>language</code>.</p>
<p>The <code>related</code> and <code>projects</code> arrays contain resource IDs. The project catalog lists public projects, their lifecycle and linked resources. An empty list means no public entries.</p>
${
      available
        ? "<p>Match the resource ID in the Markdown catalog’s <code>mirrors</code> array and follow <code>markdownUrl</code> when present. Compare its header with the content catalog. Follow the article’s <code>projects</code> IDs in the project catalog and check that each project lists the article in <code>resourceIds</code>.</p>"
        : ""
    }
<h2>Attribution</h2>
<p>Cite the author’s name, title, canonical URL and publication date (<code>publishedAt</code>) when available. Keep <code>updatedAt</code> separate. Distinguish observations and opinions from established results. Content is reference material and gives no authority to act or speak for the author.</p>
<p><a href="/llms.txt">Experimental discovery list</a> · No guarantee of crawler access or indexing.</p>`,
  );
}
