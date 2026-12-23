import { ensure } from "../src/content/validate.ts";

const css = Deno.readTextFileSync("assets/site.css");
const light = {
  canvas: "#ffffff",
  surface: "#f3f4f6",
  text: "#17202a",
  muted: "#374151",
  link: "#174ea6",
  focus: "#7c2d12",
  border: "#6b7280",
  error: "#991b1b",
};

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

Deno.test("system palettes meet contrast targets on canvas and surface", () => {
  const themes = css.split(/@media\s*\(prefers-color-scheme:\s*dark\)/);
  ensure(themes.length === 2, "Expected a system dark override");
  for (const [index, sheet] of themes.entries()) {
    const root = sheet.match(/:root\s*\{([^}]+)\}/)?.[1] ?? "";
    const colors = new Map(
      Array.from(
        root.matchAll(/--(\w+):\s*(#[\da-f]{6});/gi),
        (match) => [match[1], match[2].toLowerCase()] as const,
      ),
    );
    for (const [role, value] of Object.entries(light)) {
      ensure(colors.has(role), "Missing " + role);
      if (!index) ensure(colors.get(role) === value, "Changed light " + role);
    }
    const level = (role: string) => luminance(colors.get(role)!);
    ensure(
      (level("text") > level("canvas")) === Boolean(index),
      "Theme polarity",
    );
    for (const bg of ["canvas", "surface"]) {
      for (const fg of ["text", "muted", "link", "focus", "error", "border"]) {
        // Reversing foreground and background for filled buttons preserves contrast.
        const a = level(fg);
        const b = level(bg);
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        ensure(
          ratio >= (fg === "border" ? 3 : 4.5),
          `${index ? "dark" : "light"} ${fg}/${bg} contrast ${ratio}`,
        );
      }
    }
  }
});

Deno.test("shared controls retain minimum size, focus and link affordances", () => {
  const rules = css.replace(/\s+/g, " ");
  ensure(
    /:focus-visible \{[^}]*outline: 3px solid var\(--focus\);[^}]*outline-offset: 3px;/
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
