import { external } from "../content/routes.ts";
import { ensure } from "../content/validate.ts";

async function pandoc(input: string, from: string, to: string) {
  const child = new Deno.Command("pandoc", {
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
  const output = child.output();
  await new Blob([input]).stream().pipeTo(child.stdin);
  const result = await output;
  const decode = new TextDecoder();
  ensure(result.success, "Pandoc failed: " + decode.decode(result.stderr));
  return decode.decode(result.stdout).trim();
}

// Inspect the exact parsed tree used by both writers, including links inside tables.
export async function markdown(
  id: string,
  body: string,
  assets: readonly string[],
) {
  if (id === "tdd") {
    body = body.replaceAll("\r\n", "\n").replace(
      '<div align="center">\n    <img src="/absolutes.jpg">\n</div>',
      "![Only a Sith deals in absolutes.](/absolutes.jpg)",
    );
  }
  const tree: unknown = JSON.parse(
    await pandoc(
      body,
      "commonmark-raw_html+pipe_tables+gfm_auto_identifiers",
      "json",
    ),
  );
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    ensure(
      !("t" in node) || (node.t !== "RawBlock" && node.t !== "RawInline"),
      "Raw markup is unsupported",
    );
    if (
      "t" in node && node.t === "Header" && "c" in node &&
      Array.isArray(node.c) && node.c[0] === 1
    ) node.c[0] = 2;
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
  const html = await pandoc(json, "json", "html5");
  const content = await pandoc(json, "json", "plain");
  ensure(content && html, "Empty article " + id);
  return { html, content };
}
