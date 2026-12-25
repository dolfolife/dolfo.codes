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
      html.includes(
        '<div class="scroll" role="group" aria-label="Table: What&#39;s next?" tabindex="0"><table',
      ) &&
      html.includes('<pre tabindex="0" role="group" aria-label="Code: What') &&
      html.includes("</pre></div>") &&
      !html.includes("sourceCode") &&
      html.includes('id="whats-next"') &&
      html.includes("/posts/example/#section") && content.includes("const x"),
    html,
  );
  ensure(
    layout("/search/", '<img src="x">', "").includes(
      "&lt;img src=&quot;x&quot;&gt;",
    ),
    "escape title",
  );
});
Deno.test("tables and code have distinct names, and bold first cells name rows", async () => {
  const table = "| | One |\n|---|---|\n| **Row** | cell |\n";
  const { html } = await markdown(
    "example",
    `${table}\n## A "b"\n\n${table}\n${table}\n| x | y |\n|---|---|\n| **z** w | v |\n`,
    [],
  );
  const names = [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]);
  ensure(
    names.join("|") ===
      "Table|Table: A &quot;b&quot;|Table: A &quot;b&quot; (2)|Table: A &quot;b&quot; (3)",
    names.join("|"),
  );
  ensure(
    html.split('<th scope="row"><strong>Row</strong></th>').length === 4 &&
      !html.includes("<th></th>") && html.includes("<td><strong>z</strong> w"),
    html,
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

Deno.test("highlighting preserves multiline code and TOCs use unique plain labels", async () => {
  const rendered = await markdown(
    "example",
    "## **Test** [link](/)\n\n## Test link\n\n```js\nconst x = 1;\n  x < 3 && x > 0;\n```",
    [],
  );
  const code = rendered.html.match(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code>/)
    ?.[1];
  ensure(
    rendered.hasCode && code !== undefined && !code.includes("<span") &&
      code.replaceAll(/<[^>]*>/g, "").replaceAll("&lt;", "<").replaceAll(
          "&gt;",
          ">",
        ).replaceAll("&amp;", "&") === "const x = 1;\n  x < 3 && x > 0;",
    rendered.html,
  );
  const [first, second] = rendered.headings;
  ensure(
    first.label === "Test link" && first.id !== second.id,
    "heading labels and IDs",
  );
});
