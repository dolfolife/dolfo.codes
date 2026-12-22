import { origin } from "../content/routes.ts";
import { authors, type Entry, isSummaryOnlyProject } from "../content/types.ts";
import { ensure } from "../content/validate.ts";

export const mirrorCatalog = "/knowledge/markdown.json";

// Local review also renders a private draft. It never has a mirror.
export function mirrorPath(entry: Entry) {
  return entry.status === "published" && entry.visibility === "public" &&
      entry.markdownApproved === true && entry.type !== "page"
    ? "/knowledge/content/" + entry.id + ".md"
    : undefined;
}

async function convert(input: string, from: string, to: string) {
  const process = new Deno.Command("pandoc", {
    args: [
      "--sandbox",
      "--fail-if-warnings",
      "--wrap=none",
      "--from=" + from,
      "--to=" + to,
    ],
    stdin: "piped",
    stdout: "piped",
    stderr: "piped",
  }).spawn();
  const result = process.output();
  await new Blob([input]).stream().pipeTo(process.stdin);
  const output = await result;
  ensure(
    output.success,
    "Markdown conversion failed: " + new TextDecoder().decode(output.stderr),
  );
  return new TextDecoder().decode(output.stdout);
}

// The HTML renderer has validated this exact CommonMark input. Rewrite
// destinations on parsed nodes so examples and fenced code remain literal.
export async function mirror(entry: Entry) {
  ensure(mirrorPath(entry), "Missing Markdown permission");
  const tree = JSON.parse(
    await convert(
      entry.body,
      "commonmark+pipe_tables+gfm_auto_identifiers",
      "json",
    ),
  );
  if (isSummaryOnlyProject(entry)) {
    // Treat the plain-text summary as data even if it contains Markdown syntax.
    ensure(entry.summary, "Missing project summary");
    tree.blocks = [{ t: "Para", c: [{ t: "Str", c: entry.summary }] }];
  }
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    if ("t" in node && (node.t === "Link" || node.t === "Image")) {
      ensure("c" in node && Array.isArray(node.c), "Invalid link");
      const target = node.c[2];
      const url: string = target[0];
      if (url.startsWith("#")) target[0] = entry.canonical + url;
      else if (url.startsWith("/")) {
        const path = url.split("#")[0];
        target[0] = origin + path +
          (path.endsWith("/") || path.includes(".") ? "" : "/") +
          url.slice(path.length);
      }
    }
    for (const child of Object.values(node)) visit(child);
  }
  visit(tree);
  const body = await convert(
    JSON.stringify(tree),
    "json",
    "commonmark+pipe_tables",
  );
  const header = {
    version: 1,
    id: entry.id,
    type: entry.type,
    title: entry.title,
    language: entry.language,
    author: { id: entry.author, name: authors[entry.author].name },
    canonical: entry.canonical,
    publishedAt: entry.publishedAt,
    updatedAt: entry.updatedAt,
    references: entry.references ?? [],
    ...(entry.type === "project" &&
      {
        lifecycle: entry.lifecycle,
        repository: entry.repository,
        documentation: entry.documentation,
        website: entry.website,
      }),
    ...(entry.type === "experiment" && { limitations: entry.limitations }),
  };
  return "---\n" + JSON.stringify(header) + "\n---\n\n" + body;
}
