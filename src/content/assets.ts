import manifest from "../../data/assets.json" with { type: "json" };
import { ensure } from "./validate.ts";
import { external, generatedRoutes } from "./routes.ts";
import type { Entry } from "./types.ts";

function verifyAsset(path: string) {
  ensure(
    /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|svg|ico|jpg|webp|webmanifest)$/
      .test(
        path,
      ) &&
      !path.startsWith("/images/year-building-ai/") &&
      !path.startsWith("/drafts/"),
    "Unsafe asset " + path,
  );
  verifyFile(path);
}

function verifyFile(path: string) {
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
    args: [
      "--sandbox",
      "--from=commonmark+pipe_tables+gfm_auto_identifiers",
      "--to=json",
    ],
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
  const routes = destinationsFor(entries);
  for (const entry of entries) await scan(entry, routes, selected);
  for (const path of selected) verifyAsset(path);
  return [...selected].sort();
}

function destinationsFor(entries: readonly Entry[]) {
  const routes = generatedRoutes(entries);
  for (const e of entries) routes.add(e.route);
  return routes;
}

async function scan(
  e: Entry,
  routes: ReadonlySet<string>,
  selected: Set<string>,
  local?: Set<string>,
) {
  function check(url: string, image: boolean) {
    if (manifest.content.includes(url)) {
      selected.add(url);
      return;
    }
    if (local && privateAsset(e.id, url)) {
      ensure(!image || !url.endsWith(".mmd"), "Expected an image");
      local.add(url);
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
  if (e.cover) check(e.cover.image, true);
  await destinations(e.body, check);
}

function privateAsset(id: string, url: string) {
  if (
    id === "ai-retrospective" &&
    /^\/images\/year-building-ai\/(?:(?:workbench|practice-map|ecosystem)\.svg|(?:conversation-loop|home-lab-loop)\.(?:svg|mmd))$/
      .test(url)
  ) return true;
  const prefix = "/drafts/" + id + "/";
  return url.startsWith(prefix) &&
    /^[a-z0-9-]+\.(?:svg|png|jpg)$/.test(url.slice(prefix.length));
}

// Inspect the same bytes we serve, using the independent build validator.
export async function inspectSvg(bytes: Uint8Array) {
  const child = new Deno.Command("python3", {
    args: [
      "-IB",
      "-c",
      `import runpy, sys, types
check = runpy.run_path("scripts/check_generated.py")["check_svg"]
sys.exit(check(types.SimpleNamespace(read_bytes=sys.stdin.buffer.read)))`,
    ],
    stdin: "piped",
    stdout: "null",
    stderr: "piped",
  }).spawn();
  const result = child.output();
  await new Blob([bytes.slice()]).stream().pipeTo(child.stdin);
  ensure((await result).success, "Unsafe or invalid preview SVG");
}

export async function draftAssets(
  draft: Entry,
  records: Entry[],
  approved: string[],
) {
  const selected = new Set(approved);
  const local = new Set<string>();
  await scan(draft, destinationsFor(records), selected, local);
  for (const path of selected) verifyAsset(path);
  const files = new Map<string, Uint8Array>();
  for (const path of [...selected, ...local]) {
    if (local.has(path)) verifyFile(path);
    const bytes = Deno.readFileSync("static" + path);
    if (path.endsWith(".svg")) await inspectSvg(bytes);
    files.set(path, bytes);
  }
  return files;
}
