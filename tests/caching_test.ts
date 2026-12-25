import { generate } from "../src/build.ts";
import { cacheControl, hashedName } from "../src/content/routes.ts";
import { ensure } from "../src/content/validate.ts";
import { asset } from "../src/render/assets.ts";
import { preview } from "../src/preview.ts";

const { files } = await generate(new Date("2026-12-23T00:00:00Z"));
const get = (path: string, from = files) =>
  preview(from, new Request("https://dolfo.codes" + path));
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

function loaded(html: string) {
  return [
    ...html.matchAll(
      /<(?:script|link rel="stylesheet")[^>]*? (?:src|href)="([^"]+)"/g,
    ),
  ].map((m) => m[1]);
}

Deno.test("a new page never loads an old stylesheet or script", async () => {
  // Every page asks for files named after exactly what they contain.
  for (const [path, bytes] of files) {
    if (!path.endsWith(".html")) continue;
    const used = loaded(text(bytes));
    ensure(used.length >= 2, "Missing styles or scripts in " + path);
    for (const file of used) {
      const plain = file.replace("/assets/", "").replace(/\.[0-9a-f]{16}/, "");
      const contents = files.get(file);
      ensure(
        contents &&
          file === hashedName(plain, contents),
        path + " loads " + file,
      );
    }
  }

  // A browser that kept everything it may keep from this release visits the
  // next one, where the stylesheet changed.
  const before = asset("site.css");
  const styles = new TextEncoder().encode(text(files.get(before)!) + "/**/");
  const after = hashedName("site.css", styles);
  const next = new Map(files);
  next.delete(before);
  next.set(after, styles);
  for (const [path, bytes] of files) {
    if (path.endsWith(".html")) {
      next.set(
        path,
        new TextEncoder().encode(text(bytes).replaceAll(before, after)),
      );
    }
  }
  const kept = new Map<string, Uint8Array>();
  for (const path of files.keys()) {
    const response = get(path);
    if (response.headers.get("cache-control") !== "no-cache") {
      kept.set(path, await response.bytes());
    }
  }
  ensure(kept.has(before), "The old stylesheet was not kept");
  const page = await get("/", next).text();
  const visit = async (path: string) =>
    kept.get(path) ?? await get(path, next).bytes();
  ensure(
    loaded(page).includes(after) &&
      text(await visit(after)) === text(styles),
    "New page with old styles",
  );
  ensure(get(before, next).status === 404, "Old stylesheet still served");
});

Deno.test("browsers keep files and check pages on every visit", () => {
  const year = "public, max-age=31536000, immutable";
  const day = "public, max-age=86400";
  for (const path of files.keys()) {
    const expected = /^\/assets\/[a-z]+\.[0-9a-f]{16}\.(css|js)$/.test(path)
      ? year
      : /\.(woff2|svg|png|jpg|webp|ico)$/.test(path)
      ? day
      : "no-cache";
    ensure(cacheControl(path) === expected, path);
    if (path !== "/404.html") {
      ensure(get(path).headers.get("cache-control") === expected, path);
    }
  }
  for (
    const path of ["/", "/posts", "/tags/", "/missing.png", "/assets/site.css"]
  ) {
    ensure(get(path).headers.get("cache-control") === "no-cache", path);
  }
});
