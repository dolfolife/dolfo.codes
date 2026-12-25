import type { Heading } from "./reading.ts";
import { external } from "../content/routes.ts";
import { ensure } from "../content/validate.ts";
import { escape } from "./html.ts";

async function pandoc(input: string, from: string, to: string) {
  const child = new Deno.Command("pandoc", {
    args: [
      "--sandbox",
      "--fail-if-warnings",
      "--wrap=none",
      "--syntax-highlighting=none",
      "--from=" + from,
      "--to=" + to,
    ],
    stdin: "piped",
    stdout: "piped",
    stderr: "piped",
  }).spawn();
  const output = child.output();
  await new Blob([input]).stream().pipeTo(child.stdin);
  const result = await output;
  const decode = new TextDecoder();
  ensure(result.success, "Pandoc failed: " + decode.decode(result.stderr));
  return decode.decode(result.stdout).trim();
}

// Read inline text without copying links or formatting into the TOC.
function label(node: unknown): string {
  if (Array.isArray(node)) return node.map(label).join("");
  if (!node || typeof node !== "object" || !("t" in node)) return "";
  if (["Space", "SoftBreak", "LineBreak"].includes(String(node.t))) return " ";
  if (!("c" in node)) return "";
  if (node.t === "Str") return String(node.c);
  if (Array.isArray(node.c)) {
    if (node.t === "Code") return String(node.c[1]);
    if (node.t === "Link" || node.t === "Image") return label(node.c[1]);
  }
  return label(node.c);
}

// A first column of bold cells holds the names of its rows.
function namesRows(rows: unknown) {
  return Array.isArray(rows) && rows.length > 0 && rows.every((row) => {
    const blocks = row[1]?.[0]?.[4];
    return blocks?.length === 1 && blocks[0].c?.length === 1 &&
      blocks[0].c[0].t === "Strong";
  });
}

// Inspect the exact parsed tree used by both writers, including links inside tables.
export async function markdown(
  id: string,
  body: string,
  assets: readonly string[],
) {
  const tree: unknown = JSON.parse(
    await pandoc(
      body,
      "commonmark+pipe_tables+gfm_auto_identifiers",
      "json",
    ),
  );
  const headings: Heading[] = [];
  let hasCode = false;
  // Names each table and code block after its heading, and numbers repeats.
  const names: Record<"Table" | "Code", string[]> = { Table: [], Code: [] };
  function name(kind: keyof typeof names) {
    const base = kind + (headings.length ? ": " + headings.at(-1)!.label : "");
    const repeats =
      names[kind].filter((used) =>
        used === base || used.startsWith(base + " (")
      ).length;
    names[kind].push(repeats ? `${base} (${repeats + 1})` : base);
  }
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    ensure(
      !("t" in node) || (node.t !== "RawBlock" && node.t !== "RawInline"),
      "Raw markup is unsupported",
    );
    if ("t" in node && node.t === "CodeBlock") {
      hasCode = true;
      name("Code");
    }
    if (
      "t" in node && node.t === "Table" && "c" in node && Array.isArray(node.c)
    ) {
      name("Table");
      for (const body of node.c[4]) if (namesRows(body[3])) body[1] = 1;
    }
    if (
      "t" in node && node.t === "Header" && "c" in node &&
      Array.isArray(node.c)
    ) {
      const [level, attrs, inlines] = node.c;
      node.c[0] = Math.max(2, level);
      if (!attrs[0]) attrs[0] = "section:" + headings.length;
      headings.push({
        id: attrs[0],
        level: node.c[0],
        label: label(inlines).trim() || attrs[0],
      });
    }
    if ("t" in node && (node.t === "Image" || node.t === "Link")) {
      ensure(
        "c" in node && Array.isArray(node.c) && Array.isArray(node.c[2]),
        "Invalid destination",
      );
      const target = node.c[2];
      const url: unknown = target[0];
      ensure(typeof url === "string", "Expected URL");
      if (!assets.includes(url)) {
        ensure(node.t !== "Image", "Unapproved image");
        if (url.startsWith("https://")) external(url);
        else {
          ensure(
            /^(?:\/(?:[a-z0-9-]+\/)*[a-z0-9-]*)?(?:#[^\s\\]*)?$/.test(url) &&
              url.length > 0,
            "Unsafe link",
          );
          const path = url.split("#")[0];
          if (path && !path.endsWith("/")) {
            target[0] = path + "/" + url.slice(path.length);
          }
        }
      }
    }
    for (const value of Object.values(node)) visit(value);
  }
  visit(tree);
  const json = JSON.stringify(tree);
  // Make horizontal overflow reachable by keyboard, including without JS.
  const html = (await pandoc(json, "json", "html5"))
    .replaceAll(
      /<table(?=[ >])/g,
      () =>
        `<div class="scroll" role="group" aria-label="${
          escape(names.Table.shift()!)
        }" tabindex="0"><table`,
    ).replaceAll("<th></th>", "<td></td>")
    .replaceAll(
      /<tbody>[^]*?<\/tbody>/g,
      (body) => body.replaceAll("<th>", '<th scope="row">'),
    ).replaceAll("</table>", "</table></div>")
    .replaceAll(
      /<pre(?=[ >])/g,
      () =>
        `<div class="code"><pre tabindex="0" role="group" aria-label="${
          escape(names.Code.shift()!)
        }"`,
    )
    .replaceAll("</pre>", "</pre></div>");
  const content = await pandoc(json, "json", "plain");
  ensure(content && html, "Empty article " + id);
  return { html, content, headings, hasCode };
}
