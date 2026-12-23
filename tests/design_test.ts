import { fonts } from "../src/content/routes.ts";
import { generate } from "../src/build.ts";
import { preview } from "../src/preview.ts";
import { ensure } from "../src/content/validate.ts";

const css = Deno.readTextFileSync("assets/site.css");
const palettes = [
  {
    canvas: "#ffffff",
    surface: "#eaf3ee",
    text: "#10291f",
    muted: "#4a6157",
    accent: "#0a6b4a",
    line: "#cbdad2",
  },
  {
    canvas: "#0d1d17",
    surface: "#152a22",
    text: "#e6f1eb",
    muted: "#a3b9af",
    accent: "#7bdcb0",
    line: "#2c4439",
  },
];

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

Deno.test("both palettes match the spec and meet contrast targets", () => {
  const themes = css.split(/@media\s*\(prefers-color-scheme:\s*dark\)/);
  ensure(themes.length === 2, "Expected a system dark override");
  for (const [index, sheet] of themes.entries()) {
    const root = sheet.match(/:root\s*\{([^}]+)\}/)?.[1] ?? "";
    const colors = Object.fromEntries(
      Array.from(
        root.matchAll(/--(\w+):\s*(#[\da-f]{6});/gi),
        (match) => [match[1], match[2].toLowerCase()],
      ),
    );
    ensure(
      JSON.stringify(colors) === JSON.stringify(palettes[index]),
      "Changed palette " + JSON.stringify(colors),
    );
    // Dividers use the line color. They are decorative and exempt.
    for (const bg of ["canvas", "surface"]) {
      for (
        const [fg, target] of [
          ["text", 4.5],
          ["muted", 4.5],
          ["accent", 4.5],
        ] as const
      ) {
        const a = luminance(colors[fg]);
        const b = luminance(colors[bg]);
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        ensure(
          ratio >= target,
          `${index ? "dark" : "light"} ${fg}/${bg} contrast ${ratio}`,
        );
      }
    }
  }
  // Control borders need 3:1, so they use the muted text color checked above.
  ensure(
    /input,select,button\{[^}]*border:2px solid var\(--muted\)/.test(css),
    "Control border",
  );
});

Deno.test("shared controls retain minimum size, focus and link affordances", () => {
  const rules = css.replace(/\s+/g, " ");
  ensure(
    /:focus-visible \{[^}]*outline: 3px solid var\(--accent\);[^}]*outline-offset: 3px;/
      .test(rules),
    "Focus ring",
  );
  ensure(/a \{[^}]*text-decoration: underline;/.test(rules), "Link underline");
  for (const control of ["summary", "button", "input", "select"]) {
    const rule = rules.split("}").find((rule) =>
      rule.split("{")[0].split(",").some((selector) =>
        selector.trim() === control
      ) &&
      rule.includes("min-height: 44px;")
    );
    ensure(rule?.includes("min-width: 44px;"), control + " target");
  }
});

Deno.test("fonts are hosted with licenses and Literata is used only in articles", async () => {
  const { files, manifest } = await generate(new Date("2026-12-23"));
  for (const path of fonts) {
    const response = preview(
      files,
      new Request("http://127.0.0.1:8000" + path),
    );
    ensure(
      response.headers.get("content-type") ===
        (path.endsWith(".woff2") ? "font/woff2" : "text/plain; charset=utf-8"),
      "Font type " + path,
    );
    const bytes = new Uint8Array(await response.arrayBuffer());
    ensure(
      path.endsWith(".woff2")
        ? new TextDecoder().decode(bytes.slice(0, 4)) === "wOF2"
        : new TextDecoder().decode(bytes).includes("SIL OPEN FONT LICENSE"),
      "Font content " + path,
    );
  }
  const declared = [...css.matchAll(/src:url\(([^)]+)\)/g)].map((m) => m[1]);
  ensure(
    declared.sort().join() ===
      fonts.filter((path) => path.endsWith(".woff2")).sort().join(),
    "Declared fonts",
  );
  // Browsers download a font only for text that uses it.
  const users = [
    ...css.replace(/@font-face\{[^}]*\}/g, "").matchAll(
      /([^{}]+)\{[^}]*Literata/g,
    ),
  ].map((m) => m[1].trim());
  ensure(users.join() === ".serif :is(p,ul,ol)", "Literata selector " + users);
  const articles = new Set(
    manifest.resources.filter((e) => e.type === "article").map((e) =>
      e.route + "index.html"
    ),
  );
  for (const [path, bytes] of files) {
    if (!path.endsWith(".html")) continue;
    ensure(
      new TextDecoder().decode(bytes).includes('class="prose serif"') ===
        articles.has(path),
      "Reading font on " + path,
    );
  }
});
