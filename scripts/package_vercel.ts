import assets from "../data/assets.json" with { type: "json" };
import inventory from "../docs/migration-map.json" with { type: "json" };
import {
  cacheControl,
  checkAlways,
  contentType,
  fonts,
  hashedAsset,
  hashedName,
  redirects as redirectsFor,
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
  "/index.html",
  "/posts/index.html",
  "/projects/index.html",
  "/lab/index.html",
  "/agents/index.html",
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
  ...fonts,
]);

function checkPublic(path: string, bytes: Uint8Array) {
  const hashed = hashedAsset.exec(path);
  if (hashed) {
    ensure(
      path === hashedName(hashed[1] + "." + hashed[2], bytes),
      "Name does not match contents " + path,
    );
  }
  ensure(
    publicPaths.has(path) || hashed ||
      /^\/tags\/(?:[a-z0-9-]+\/)?index\.xml$/.test(path) ||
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
  const redirects = [...redirectsFor(files)].map(([from, to]) => ({
    src: "^" + RegExp.escape(from) + "?$",
    status: 308,
    headers: { Location: to },
  }));
  const directories = paths.filter((path) => path.endsWith("/index.html")).map(
    (path) => path.slice(0, -"index.html".length),
  );
  const kept = Map.groupBy(
    paths.filter((path) => cacheControl(path) !== checkAlways),
    cacheControl,
  );
  const others = "^(?!(?:" +
    [...kept.values()].flat().map(RegExp.escape).join("|") + ")$).*$";
  ensure(others.length <= 4096, "Too many files for one Vercel route");
  const { "Cache-Control": _, ...common } = responseHeaders();
  const error = {
    status: 404,
    dest: "/404.html",
    headers: { "Content-Type": contentType("/404.html") },
  };
  return {
    version: 3,
    routes: [
      { src: "^/.*$", headers: common, continue: true },
      // Each path matches exactly one of these rules. Vercel doesn't document
      // which rule wins when two set the same header.
      ...[...kept].map(([value, files]) => ({
        src: "^(?:" + files.map(RegExp.escape).join("|") + ")$",
        headers: { "Cache-Control": value },
        continue: true,
      })),
      {
        src: others,
        headers: { "Cache-Control": checkAlways },
        continue: true,
      },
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

export async function packageVercel(
  release: string,
  parent = ".build",
  candidate?: { revision: string; clock: string },
) {
  ensure(Deno.lstatSync(parent).isDirectory, "Invalid package parent");
  const snapshot = readTree(release);
  const metadata = snapshot.get("/release.json");
  ensure(metadata, "Missing release evidence");
  const { revision, clock, publicSha256 } = JSON.parse(
    decoder.decode(metadata),
  );
  validateRevision(revision, clock);
  if (candidate) {
    ensure(
      revision === candidate.revision && clock === candidate.clock,
      "Candidate provenance mismatch",
    );
  }
  const files = new Map<string, Uint8Array>();
  for (const [path, bytes] of snapshot) {
    if (path === "/release.json") continue;
    ensure(path.startsWith("/www/"), "Unexpected release file " + path);
    files.set(path.slice(4), bytes);
  }
  ensure(await fingerprint(files) === publicSha256, "Public digest mismatch");
  for (const [path, bytes] of files) {
    checkPublic(path, bytes);
  }
  reconcile(files);
  files.set(marker, encoder.encode(JSON.stringify({ revision }) + "\n"));

  const output = new Map<string, Uint8Array>();
  output.set(
    "/config.json",
    encoder.encode(JSON.stringify(config(files), null, 2) + "\n"),
  );
  for (const [path, bytes] of files) output.set("/static" + path, bytes);
  const dir = candidate
    ? parent + "/candidate"
    : Deno.makeTempDirSync({ dir: parent, prefix: "vercel-" });
  if (candidate) Deno.mkdirSync(dir);
  try {
    const root = dir + "/.vercel/output";
    for (const [path, bytes] of output) {
      const file = root + path;
      Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
      Deno.writeFileSync(file, bytes, { createNew: true });
    }
    const outputSha256 = await verifyRelease(readTree(root), output);
    if (candidate) {
      Deno.writeTextFileSync(
        dir + "/candidate.json",
        JSON.stringify(
          { revision, clock, publicSha256, outputSha256 },
          null,
          2,
        ) +
          "\n",
        { createNew: true },
      );
      return dir;
    }
    return root;
  } catch (error) {
    Deno.removeSync(dir, { recursive: true });
    throw error;
  }
}

if (import.meta.main) {
  ensure(
    (Deno.args.length === 1 ||
      (Deno.args.length === 4 && Deno.args[1] === "--candidate")) &&
      /^\.build\/release-[a-zA-Z0-9_-]+$/.test(Deno.args[0]),
    "Expected one .build/release-<suffix> directory",
  );
  const [release, mode, revision, clock] = Deno.args;
  console.log(
    await packageVercel(
      release,
      ".build",
      mode ? { revision, clock } : undefined,
    ),
  );
}
