import { loadCollection } from "./content/collection.ts";
import { selectPublic } from "./content/eligibility.ts";
import { ensure } from "./content/validate.ts";
import { markdown } from "./render/markdown.ts";
import { hubs, topicIndex, topicPage } from "./render/topics.ts";
import { archive, article, home, search, writing } from "./render/pages.ts";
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
  for (const name of ["site.css", "reading.js"]) {
    const path = "assets/" + name;
    ensure(Deno.lstatSync(path).isFile, "Invalid presentation asset");
    write("/" + path, Deno.readTextFileSync(path));
  }
  write("/posts/archive/index.html", archive(posts));
  const groups = hubs(posts);
  write("/topics/index.html", topicIndex(groups));
  for (const group of groups) {
    write(group.route + "index.html", topicPage(group));
  }
  write("/index.html", home(posts));
  write("/posts/index.html", writing(posts));
  write("/search/index.html", search(page, posts));
  const index = [];
  for (const post of posts) {
    const rendered = await markdown(post.id, post.body, assets);
    write(post.route + "index.html", article(post, rendered, posts));
    index.push(searchRecord(post, rendered.content));
  }
  write("/index.json", JSON.stringify(index) + "\n");
  for (const asset of assets) {
    files.set(asset, Deno.readFileSync("static" + asset));
  }
  const articles = posts.map(({ id, title, route, topics, publishedAt }) => ({
    id,
    title,
    route,
    topics,
    publishedAt,
  }));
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
