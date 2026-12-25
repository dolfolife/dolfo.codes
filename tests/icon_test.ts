import { generate } from "../src/build.ts";
import { ensure } from "../src/content/validate.ts";

const { files } = await generate(new Date("2026-12-23T00:00:00Z"));
const read = (path: string) => new TextDecoder().decode(files.get(path));

function pngSize(path: string) {
  const bytes = files.get(path)!;
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return view.getUint32(16) + "x" + view.getUint32(20);
}

Deno.test("the site icon is a small vector drawing", () => {
  const icon = read("/favicon.svg");
  ensure(
    icon.includes('viewBox="0 0 548 548"') && icon.includes("<path") &&
      !/<image|data:|<script|<style/.test(icon) && icon.length < 1000,
    "Expected shapes only",
  );
});

Deno.test("the site icon is white on the light theme's accent", () => {
  const accent = Deno.readTextFileSync("assets/site.css").match(
    /:root\[data-theme="light"\][^}]*--accent:(#[0-9a-f]{6})/,
  )?.[1];
  const fills = [...read("/favicon.svg").matchAll(/fill="([^"]+)"/g)];
  ensure(
    accent && fills.map((m) => m[1]).join() === accent + ",#fff",
    "Expected white on " + accent,
  );
});

Deno.test("every page links the icon and a manifest named Dolfo", () => {
  for (const path of files.keys()) {
    if (!path.endsWith(".html")) continue;
    const links = [
      ...read(path).matchAll(
        /<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g,
      ),
    ].map((m) => m[1]);
    ensure(
      links.join() ===
          "/favicon.ico,/favicon.svg,/apple-touch-icon.png,/site.webmanifest" &&
        links.every((link) => files.has(link)),
      path + " links " + links,
    );
  }
  const manifest = JSON.parse(read("/site.webmanifest"));
  ensure(
    manifest.name === "Dolfo" && manifest.short_name === "Dolfo",
    "Manifest name",
  );
  for (const { src, sizes } of manifest.icons) {
    ensure(pngSize(src) === sizes, src);
  }
  ensure(pngSize("/apple-touch-icon.png") === "180x180", "Apple icon");
  ensure(pngSize("/favicon-96x96.png") === "96x96", "Small icon");
});
