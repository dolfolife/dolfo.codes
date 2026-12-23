import { checkHomepage } from "../scripts/check_pages.ts";
import { generate } from "../src/build.ts";
import { ensure } from "../src/content/validate.ts";

Deno.test("homepage check accepts the build and rejects broken structure", async () => {
  const { files } = await generate(new Date("2026-12-23"));
  checkHomepage(files);
  for (
    const [html, message] of [
      ["<p>Text</p>", "Missing main heading"],
      ["<h2>Second</h2>", "Invalid heading order"],
      ["<h1>One</h1><h3>Three</h3>", "Invalid heading order"],
      ["<h1>One</h1><h1>Two</h1>", "Invalid heading order"],
      ['<h1 id="a">One</h1><p id="a">Two</p>', "Duplicate link target"],
      [null, "Missing homepage"],
    ] as const
  ) {
    const copy = new Map(files);
    if (html === null) copy.delete("/index.html");
    else copy.set("/index.html", new TextEncoder().encode(html));
    let error = "";
    try {
      checkHomepage(copy);
    } catch (caught) {
      error = String(caught);
    }
    ensure(error.includes(message), "Accepted " + message);
  }
});
