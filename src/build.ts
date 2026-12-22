import { loadCollection } from "./content/collection.ts";
import { selectPublic } from "./content/eligibility.ts";
import { ensure } from "./content/validate.ts";
import { markdown } from "./render/markdown.ts";
import { article, home, search, writing } from "./render/pages.ts";
import { searchRecord } from "./render/search_index.ts";

export async function generate(clock: Date) {
  const { records, assets } = await selectPublic(loadCollection(), clock);
  const posts = records.filter((e) => e.type === "article");
  const page = records.find((e) => e.route === "/search/" && e.type === "page");
  ensure(
    page && posts.length && records.length === posts.length + 1,
    "Missing search or articles, or unsupported public record",
  );
  const files = new Map<string, Uint8Array>();
  function write(path: string, value: string) {
    ensure(!files.has(path), "Duplicate output");
    files.set(path, new TextEncoder().encode(value));
  }
  write("/index.html", home(posts));
  write("/posts/index.html", writing(posts));
  write("/search/index.html", search(page, posts));
  const index = [];
  for (const post of posts) {
    const { html, content } = await markdown(post.id, post.body, assets);
    write(post.route + "index.html", article(post, html));
    index.push(searchRecord(post, content));
  }
  write("/index.json", JSON.stringify(index) + "\n");
  for (const asset of assets) {
    files.set(asset, Deno.readFileSync("static" + asset));
  }
  const articles = posts.map(({ id, title, route }) => ({ id, title, route }));
  return { files, manifest: { articles, assets } };
}

if (import.meta.main) {
  const clock = Deno.args.length ? new Date(Deno.args[0]) : new Date();
  const { files, manifest } = await generate(clock);
  Deno.mkdirSync(".build", { recursive: true });
  ensure(Deno.lstatSync(".build").isDirectory, "Invalid build directory");
  const dir = Deno.makeTempDirSync({ dir: ".build", prefix: "site-" });
  for (const [path, data] of files) {
    const file = dir + "/www" + path;
    Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
    Deno.writeFileSync(file, data, { createNew: true });
  }
  Deno.writeTextFileSync(
    dir + "/manifest.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(dir);
}
