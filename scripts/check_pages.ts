import { ensure } from "../src/content/validate.ts";
import { readTree } from "./check_release.ts";

type Files = ReadonlyMap<string, Uint8Array>;
const decoder = new TextDecoder();

export function checkIsolation(files: Files) {
  const forbidden =
    /private local preview|ai-retrospective|a-year-of-building-with-ai|private_fixture|approvalRef|fingerprint"\s*:|Fixture &lt;choice&gt;|Test scope &lt;only&gt;/i;
  for (const [path, bytes] of files) {
    ensure(
      !forbidden.test(path) && !forbidden.test(decoder.decode(bytes)),
      "Private or review material in " + path,
    );
  }
}

export function checkHomepage(files: Files) {
  const bytes = files.get("/index.html");
  ensure(bytes, "Missing homepage");
  const home = decoder.decode(bytes);
  let previous = 0;
  for (const [, level] of home.matchAll(/<h([1-6])\b/g)) {
    ensure(
      +level <= previous + 1 && (+level !== 1 || previous === 0),
      "Invalid heading order",
    );
    previous = +level;
  }
  ensure(previous > 0, "Missing main heading");
  const ids = [...home.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  ensure(new Set(ids).size === ids.length, "Duplicate link target");
}

if (import.meta.main) {
  ensure(Deno.args.length === 1, "Expected build directory");
  const root = Deno.args[0];
  const files = readTree(root + "/www");
  checkIsolation(files);
  checkIsolation(
    new Map([["/manifest.json", Deno.readFileSync(root + "/manifest.json")]]),
  );
  checkHomepage(files);
  console.log("Checked privacy and homepage structure in", files.size, "files");
}
