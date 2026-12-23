import {
  fingerprint,
  readTree,
  verifyRelease,
} from "../scripts/check_release.ts";
import { exportRelease } from "../scripts/export_release.ts";
import { packageVercel } from "../scripts/package_vercel.ts";
import { generate } from "../src/build.ts";
import { origin, redirects } from "../src/content/routes.ts";
import { asset } from "../src/render/assets.ts";
import { ensure } from "../src/content/validate.ts";
import { preview } from "../src/preview.ts";

const revision = "b".repeat(40);
const clock = "2026-12-24T00:00:00Z";
const encode = (s: string) => new TextEncoder().encode(s);

async function fixture(
  test: (
    parent: string,
    release: string,
    files: Map<string, Uint8Array>,
  ) => Promise<void>,
) {
  const base = ".build/export-tests";
  Deno.mkdirSync(base, { recursive: true });
  const parent = Deno.makeTempDirSync({ dir: base });
  try {
    const { files, manifest } = await generate(new Date(clock));
    const build = parent + "/site";
    for (const [path, bytes] of files) {
      const file = build + "/www" + path;
      Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
      Deno.writeFileSync(file, bytes);
    }
    Deno.writeTextFileSync(build + "/manifest.json", JSON.stringify(manifest));
    const release = await exportRelease(
      build,
      await fingerprint(readTree(build)),
      revision,
      clock,
      parent,
    );
    await test(parent, release, files);
  } finally {
    Deno.removeSync(parent, { recursive: true });
  }
}

type Rule = {
  src?: string;
  handle?: string;
  headers?: Record<string, string>;
  status?: number;
  dest?: string;
  continue?: boolean;
};

Deno.test("v3 package preserves public bytes and preview routing", () =>
  fixture(async (parent, release, files) => {
    const root = await packageVercel(release, parent);
    ensure(root.endsWith("/.vercel/output"), root);
    const second = await packageVercel(release, parent);
    await verifyRelease(readTree(second), readTree(root));
    const tree = readTree(root + "/static");
    const expected = new Map(files);
    expected.set("/revision.json", encode(JSON.stringify({ revision }) + "\n"));
    await verifyRelease(tree, expected);
    ensure(
      readTree(root).size === expected.size + 1,
      "Unexpected package files",
    );
    const { version, routes, overrides } = JSON.parse(
      Deno.readTextFileSync(root + "/config.json"),
    );
    ensure(
      version === 3 && Object.keys(overrides).length === tree.size,
      "Invalid v3 config",
    );
    // Model only the emitted route subset. Host query forwarding needs a live check.
    function resolve(url: URL) {
      const headers = new Headers();
      for (const rule of routes as Rule[]) {
        let file = url.pathname;
        if (rule.handle === "filesystem") {
          if (!tree.has(file)) continue;
        } else {
          ensure(rule.src, "Missing source");
          if (!new RegExp(rule.src).test(file)) continue;
          for (const [key, value] of Object.entries(rule.headers ?? {})) {
            ensure(
              key !== "Cache-Control" || !headers.has(key),
              "Two cache rules for " + file,
            );
            headers.set(key, value);
          }
          if (rule.continue) continue;
          if (rule.status === 308) {
            const location = headers.get("location");
            ensure(location && !location.includes("?"), "Query override");
            headers.set("location", location + url.search);
            return { status: 308, headers, file: undefined };
          }
          ensure(rule.dest, "Missing destination");
          file = rule.dest;
        }
        ensure(tree.has(file), file);
        headers.set("Content-Type", overrides[file.slice(1)].contentType);
        return { status: rule.status ?? 200, headers, file };
      }
      throw Error("No matching route");
    }
    for (
      const path of [
        ...tree.keys(),
        ...[...tree.keys()].filter((p) => p.endsWith("/index.html")).flatMap(
          (
            p,
          ) => [
            p.slice(0, -"index.html".length),
            p.slice(0, -"/index.html".length) || "/",
          ],
        ),
        "/posts/page/1",
        "/posts/page/1/",
        ...[...redirects(files).keys()].flatMap((p) => [p, p.slice(0, -1)]),
        "/posts/page/10/",
        "/missing",
        "/robots.txt",
        "/assets/site.css",
        "/assets/site.0000000000000000.css",
        "/images/missing.png",
        "/404Xhtml",
      ]
    ) {
      const url = new URL(path + "?tag=a%2Fb&tag=c", origin);
      const actual = resolve(url);
      const reference = preview(expected, new Request(url));
      ensure(actual.status === reference.status, path);
      for (
        const key of [
          "cache-control",
          "x-content-type-options",
          "content-type",
          "location",
        ]
      ) {
        ensure(
          actual.headers.get(key) === reference.headers.get(key),
          key + " " + path,
        );
      }
      if (actual.status === 308) {
        ensure(
          resolve(new URL(actual.headers.get("location")!, origin)).status ===
            200,
          "Redirect chain " + path,
        );
      } else {
        ensure(
          actual.file ===
            (actual.status === 404
              ? "/404.html"
              : path.endsWith("/")
              ? path + "index.html"
              : path),
          path,
        );
      }
    }
  }));

Deno.test("reject altered exports and forbidden files even with matching evidence", () =>
  fixture(async (parent, release, files) => {
    const before = [...Deno.readDirSync(parent)].length;
    for (
      const [path, contents, message] of [
        ["/index.html", "changed", "digest mismatch"],
        ["/manifest.json", "private", "Unexpected public path"],
        ["/revision.json", "collision", "Unexpected public path"],
        ["/assets/site.css", "body{}", "Unexpected public path"],
        [asset("site.css"), "body{}", "Name does not match contents"],
        ["/robots.txt", "User-agent: *", "Unexpected public path"],
        ["/drafts/index.html", "private", "Unexpected public path"],
        ["/private-project/index.html", "private", "Unexpected public path"],
        [
          "/knowledge/content/ai-retrospective.md",
          "private",
          "Unexpected public path",
        ],
        ["/index.html", "http://LOCALHOST:8000", "Local reference"],
        ["/index.json", "http://127.0.0.1", "Local reference"],
      ]
    ) {
      const file = release + "/www" + path;
      Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
      Deno.writeTextFileSync(file, contents);
      const publicSha256 = await fingerprint(
        contents === "changed" ? files : readTree(release + "/www"),
      );
      Deno.writeTextFileSync(
        release + "/release.json",
        JSON.stringify({ revision, clock, publicSha256 }),
      );
      try {
        await packageVercel(release, parent);
        throw Error("Accepted " + path);
      } catch (error) {
        ensure(String(error).includes(message), String(error));
      }
      if (files.has(path)) Deno.writeFileSync(file, files.get(path)!);
      else Deno.removeSync(file);
      ensure([...Deno.readDirSync(parent)].length === before, "Left package");
    }
  }));
