import assets from "../data/assets.json" with { type: "json" };
import topics from "../data/topics.json" with { type: "json" };
import inventory from "../docs/migration-map.json" with { type: "json" };
import {
  aliases,
  contentType,
  responseHeaders,
} from "../src/content/routes.ts";
import { ensure } from "../src/content/validate.ts";
import { reconcile } from "./check_compatibility.ts";
import { fingerprint, readTree, verifyRelease } from "./check_release.ts";
import { validateRevision } from "./export_release.ts";

const marker = "/revision.json";
const decoder = new TextDecoder();
const encoder = new TextEncoder();
const published = inventory.sources.filter((source) =>
  source.status === "published" && source.visibility === "public"
);
const publicPaths = new Set([
  ...assets.site,
  ...assets.content,
  ...published.map((source) => source.route + "index.html"),
  ...Object.keys(topics).map((topic) => "/topics/" + topic + "/index.html"),
  "/index.html",
  "/posts/index.html",
  "/posts/archive/index.html",
  "/projects/index.html",
  "/lab/index.html",
  "/agents/index.html",
  "/topics/index.html",
  "/categories/index.html",
  "/categories/index.xml",
  "/index.xml",
  "/posts/index.xml",
  "/index.json",
  "/404.html",
  "/llms.txt",
  "/sitemap.xml",
  "/knowledge/index.json",
  "/knowledge/topics.json",
  "/knowledge/projects.json",
  "/knowledge/markdown.json",
  "/assets/site.css",
  "/assets/reading.js",
  "/assets/search.js",
  "/assets/theme.js",
]);

function checkPublic(path: string, bytes: Uint8Array) {
  ensure(
    publicPaths.has(path) ||
      /^\/tags\/(?:[a-z0-9-]+\/)?index\.(?:html|xml)$/.test(path) ||
      published.some((source) =>
        source.id && path === "/knowledge/content/" + source.id + ".md"
      ),
    "Unexpected public path " + path,
  );
  ensure(
    !/\blocalhost\b|\b127\.\d+\.\d+\.\d+\b|\[::1\]|Private local preview/i.test(
      decoder.decode(bytes),
    ),
    "Local reference in " + path,
  );
}

function config(files: Map<string, Uint8Array>) {
  const paths = [...files.keys()].sort();
  const redirects = [...aliases].map(([from, to]) => ({
    src: "^" + RegExp.escape(from) + "?$",
    status: 308,
    headers: { Location: to },
  }));
  const directories = paths.filter((path) => path.endsWith("/index.html")).map(
    (path) => path.slice(0, -"index.html".length),
  );
  const error = {
    status: 404,
    dest: "/404.html",
    headers: { "Content-Type": contentType("/404.html") },
  };
  return {
    version: 3,
    routes: [
      { src: "^/.*$", headers: responseHeaders, continue: true },
      ...redirects,
      ...directories.filter((dir) => dir !== "/").map((dir) => ({
        src: "^" + RegExp.escape(dir.slice(0, -1)) + "$",
        status: 308,
        headers: { Location: dir },
      })),
      ...directories.map((dir) => ({
        src: "^" + RegExp.escape(dir) + "$",
        dest: dir + "index.html",
      })),
      { src: "^/404\\.html$", ...error },
      { handle: "filesystem" },
      { src: "^/.*$", ...error },
    ],
    overrides: Object.fromEntries(
      paths.map((path) => [path.slice(1), { contentType: contentType(path) }]),
    ),
  };
}

export async function packageVercel(release: string, parent = ".build") {
  ensure(Deno.lstatSync(parent).isDirectory, "Invalid package parent");
  const snapshot = readTree(release);
  const metadata = snapshot.get("/release.json");
  ensure(metadata, "Missing release evidence");
  const { revision, clock, publicSha256 } = JSON.parse(
    decoder.decode(metadata),
  );
  validateRevision(revision, clock);
  const files = new Map<string, Uint8Array>();
  for (const [path, bytes] of snapshot) {
    if (path === "/release.json") continue;
    ensure(path.startsWith("/www/"), "Unexpected release file " + path);
    files.set(path.slice(4), bytes);
  }
  ensure(await fingerprint(files) === publicSha256, "Public digest mismatch");
  for (const [path, bytes] of files) checkPublic(path, bytes);
  reconcile(files);
  files.set(marker, encoder.encode(JSON.stringify({ revision }) + "\n"));

  const output = new Map<string, Uint8Array>();
  output.set(
    "/config.json",
    encoder.encode(JSON.stringify(config(files), null, 2) + "\n"),
  );
  for (const [path, bytes] of files) output.set("/static" + path, bytes);
  const dir = Deno.makeTempDirSync({ dir: parent, prefix: "vercel-" });
  try {
    const root = dir + "/.vercel/output";
    for (const [path, bytes] of output) {
      const file = root + path;
      Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
      Deno.writeFileSync(file, bytes, { createNew: true });
    }
    await verifyRelease(readTree(root), output);
    return root;
  } catch (error) {
    Deno.removeSync(dir, { recursive: true });
    throw error;
  }
}

if (import.meta.main) {
  ensure(
    Deno.args.length === 1 &&
      /^\.build\/release-[a-zA-Z0-9_-]+$/.test(Deno.args[0]),
    "Expected one .build/release-<suffix> directory",
  );
  console.log(await packageVercel(Deno.args[0]));
}
