import manifest from "../../data/assets.json" with { type: "json" };
import { ensure } from "./validate.ts";
import { external } from "./routes.ts";
import type { Entry } from "./types.ts";

function verifyAsset(path: string) {
  ensure(
    /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|svg|ico|jpg|webmanifest)$/.test(
      path,
    ) && !path.startsWith("/images/year-building-ai/"),
    "Unsafe asset " + path,
  );
  let parent = "static";
  for (const part of path.slice(1).split("/")) {
    ensure(Deno.lstatSync(parent).isDirectory, "Invalid asset directory");
    parent += "/" + part;
  }
  ensure(Deno.lstatSync(parent).isFile, "Expected regular file " + path);
}

// Inspect parsed destinations, including reference-style Markdown links.
async function destinations(
  body: string,
  check: (url: string, image: boolean) => void,
) {
  const child = new Deno.Command("pandoc", {
    args: ["--sandbox", "--from=commonmark", "--to=json"],
    stdin: "piped",
    stdout: "piped",
    stderr: "piped",
  }).spawn();
  const output = child.output();
  await new Blob([body]).stream().pipeTo(child.stdin);
  const result = await output;
  ensure(result.success, "Pandoc reference scan failed");
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    ensure(
      !("t" in node) || (node.t !== "RawBlock" && node.t !== "RawInline"),
      "Raw markup is unsupported",
    );
    if ("t" in node && (node.t === "Link" || node.t === "Image")) {
      ensure("c" in node && Array.isArray(node.c), "Invalid Pandoc node");
      const { c } = node;
      ensure(
        Array.isArray(c[2]) && typeof c[2][0] === "string",
        "Invalid Pandoc target",
      );
      check(c[2][0], node.t === "Image");
    }
    for (const value of Object.values(node)) visit(value);
  }
  visit(JSON.parse(new TextDecoder().decode(result.stdout)));
}
export async function publicAssets(entries: readonly Entry[]) {
  const selected = new Set(manifest.site);
  const routes = new Set([
    "/",
    "/posts/",
    "/projects/",
    "/lab/",
    "/topics/",
    ...entries.map((e) => e.route),
  ]);
  function check(url: string, image: boolean) {
    if (manifest.content.includes(url)) {
      selected.add(url);
      return;
    }
    ensure(!image, "Unapproved image " + url);
    if (url.startsWith("https://")) return external(url);
    const [path] = url.split("#");
    if (!path && url.startsWith("#")) return;
    ensure(
      path.startsWith("/") &&
        routes.has(path.endsWith("/") ? path : path + "/"),
      "Unknown internal link " + url,
    );
  }
  for (const e of entries) {
    if (e.cover) check(e.cover.image, true);
    // Account for the one legacy HTML image without enabling raw HTML rendering.
    const legacyImage =
      '<div align="center">\n    <img src="/absolutes.jpg">\n</div>';
    const body = e.id === "tdd"
      ? e.body.replaceAll("\r\n", "\n").replace(
        legacyImage,
        "![](/absolutes.jpg)",
      )
      : e.body;
    await destinations(body, check);
  }
  for (const path of selected) verifyAsset(path);
  return [...selected].sort();
}
