import { markdown } from "../src/render/markdown.ts";
import { layout } from "../src/render/layout.ts";
import { ensure } from "../src/content/validate.ts";

Deno.test("templates and Pandoc preserve text without enabling markup", async () => {
  const { html, content } = await markdown(
    "example",
    `## What's next?

\`<script>alert(1)</script>\`

| a | b |
|---|---|
| c | d |

\`\`\`js
const x = 1;
\`\`\`

[Post](/posts/example#section)`,
    [],
  );
  ensure(
    !html.includes("<script>") && html.includes("&lt;script&gt;") &&
      html.includes("<table") && html.includes("sourceCode") &&
      html.includes('id="whats-next"') &&
      html.includes("/posts/example/#section") && content.includes("const x"),
    html,
  );
  ensure(
    layout("/", '<img src="x">', "").includes("&lt;img src=&quot;x&quot;&gt;"),
    "escape title",
  );
});
Deno.test("reject unsafe destinations including references", async () => {
  for (
    const body of [
      "<script>alert(1)</script>",
      "inline <img src=x onerror=alert(1)>",
      "[click](javascript:alert)",
      "[x](//example.org)",
      "![alt][a]\n\n[a]: /private.png",
      "[x](data:text/html,test)",
    ]
  ) {
    let rejected = false;
    try {
      await markdown("example", body, []);
    } catch {
      rejected = true;
    }
    ensure(rejected, body);
  }
});
