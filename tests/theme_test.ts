import { ensure } from "../src/content/validate.ts";

const run = new Function(
  "document",
  "matchMedia",
  "localStorage",
  Deno.readTextFileSync("assets/theme.js"),
);

function load(
  saved: string | null,
  matches: boolean,
  denyWrite = false,
) {
  const dataset: { theme?: string } = {};
  const document = Object.assign(new EventTarget(), {
    documentElement: { dataset },
    querySelector: (selector: string) => selector === "#theme" ? button : null,
  });
  let pressed = "";
  const button = Object.assign(new EventTarget(), {
    setAttribute(name: string, value: string) {
      ensure(name === "aria-pressed", "toggle state");
      pressed = value;
    },
  });
  const system = Object.assign(new EventTarget(), { matches });
  run(document, (query: string) => {
    ensure(query === "(prefers-color-scheme: dark)", "system query");
    return system;
  }, {
    getItem(key: string) {
      ensure(key === "pref-theme", "preference key");
      if (saved === null) throw Error("blocked");
      return saved || null;
    },
    setItem(key: string, value: string) {
      ensure(key === "pref-theme", "preference key");
      if (denyWrite) throw Error("blocked");
      saved = value;
    },
  });
  const initial = dataset.theme;
  document.dispatchEvent(new Event("DOMContentLoaded"));
  return {
    initial,
    saved: () => saved,
    check(dark: boolean) {
      ensure(
        pressed === String(dark),
        "announced state",
      );
      ensure(
        (dataset.theme ?? (system.matches ? "dark" : "light")) ===
          (dark ? "dark" : "light"),
        "palette",
      );
    },
    click: () => button.dispatchEvent(new Event("click")),
    change() {
      system.matches = !system.matches;
      system.dispatchEvent(new Event("change"));
    },
  };
}

Deno.test("valid preferences apply before DOM readiness and persist across pages", () => {
  for (const saved of ["light", "dark"]) {
    const dark = saved === "dark";
    const page = load(saved, !dark);
    ensure(page.initial === saved, "early override");
    page.check(dark);
    page.change();
    page.check(dark);
    page.change();
    page.check(dark);
    page.click();
    page.check(!dark);
    load(page.saved(), dark).check(!dark);
  }
});

Deno.test("absent, invalid and blocked storage follow system until a local choice", () => {
  for (const saved of ["", "Dark", "light ", null, "dark"]) {
    const page = load(saved, true, true);
    ensure(
      page.initial === (saved === "dark" ? saved : undefined),
      "validated override",
    );
    page.check(true);
    page.change();
    page.check(saved === "dark");
    page.click();
    page.check(saved !== "dark");
    page.change();
    page.check(saved !== "dark");
    page.change();
    page.check(saved !== "dark");
    page.click();
    page.check(saved === "dark");
    ensure(page.saved() === saved, "write denied");
  }
});

Deno.test("explicit dark colors stay identical to the contrast-tested system palette", () => {
  const css = Deno.readTextFileSync("assets/site.css");
  const [system, explicit] = css.split("@media (prefers-color-scheme:dark)")[1]
    .split(':root[data-theme="dark"]');
  const declarations = (rule: string) =>
    rule.match(/{([^{}]+)}/)![1].replace(/\s/g, "");
  ensure(declarations(system) === declarations(explicit), "dark palette drift");
});

Deno.test("toggle follows system and retains overrides with or without storage", () => {
  for (const blocked of [true, false]) {
    const page = load(blocked ? null : "", false, blocked);
    page.check(false);
    page.change();
    page.check(true);
    page.click();
    page.check(false);
    page.change();
    page.change();
    page.check(false);
    ensure(page.saved() === (blocked ? null : "light"), "saved choice");
    if (!blocked) load(page.saved(), true).check(false);
  }
});

Deno.test("the icon, color fade and page fade move only when motion is welcome", () => {
  const css = Deno.readTextFileSync("assets/site.css");
  const [still, moving] = css.split(
    "@media (prefers-reduced-motion:no-preference)",
  );
  ensure(
    !/transition:|animation|@view-transition/.test(still),
    "always moving",
  );
  ensure(
    moving.includes("@view-transition{navigation:auto}") &&
      moving.includes("animation-duration:.18s"),
    "page fade",
  );
  for (
    const color of ["canvas", "surface", "text", "muted", "accent", "line"]
  ) {
    ensure(
      moving.includes(`--${color} .3s`) &&
        still.includes(`@property --${color}{syntax:"<color>"`),
      "color fade " + color,
    );
  }
});
