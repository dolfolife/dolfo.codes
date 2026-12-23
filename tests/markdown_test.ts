import edits from "../docs/migration-edits.json" with { type: "json" };
import { loadCollection } from "../src/content/collection.ts";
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
        '<div class="scroll" role="group" aria-label="Table" tabindex="0"><table',
      ) &&
      html.includes('<pre tabindex="0"') && html.includes("</pre></div>") &&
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

Deno.test("TDD renders the approved Markdown image and rejects the old HTML", async () => {
  const tdd = loadCollection().find((entry) => entry.id === "tdd");
  ensure(tdd, "Missing TDD article");
  const assets = ["/absolutes.jpg"];
  const { html } = await markdown(tdd.id, tdd.body, assets);
  ensure(
    html.includes(
      '<img src="/absolutes.jpg" alt="Only a Sith deals in absolutes."',
    ),
    "Missing TDD image or alternative text",
  );
  try {
    await markdown(tdd.id, edits[0].before, assets);
  } catch (error) {
    if (String(error).includes("Raw markup")) return;
    throw error;
  }
  throw Error("Accepted legacy TDD markup");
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
