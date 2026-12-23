import { readTree } from "./check_release.ts";
import { ensure } from "../src/content/validate.ts";

const budgets = {
  html: 220000,
  largestPage: 40000,
  css: 14000,
  fonts: 160000,
  javascript: 8000,
  search: 150000,
  media: 770000,
  largestMedia: 385000,
  total: 1200000,
};

export function measure(files: ReadonlyMap<string, Uint8Array>) {
  const sizes = {
    html: 0,
    largestPage: 0,
    css: 0,
    fonts: 0,
    javascript: 0,
    search: 0,
    media: 0,
    largestMedia: 0,
    total: 0,
  };
  for (const [path, bytes] of files) {
    const size = bytes.length;
    sizes.total += size;
    if (path.endsWith(".html")) {
      sizes.html += size;
      sizes.largestPage = Math.max(sizes.largestPage, size);
    } else if (path.endsWith(".css")) sizes.css += size;
    else if (path.endsWith(".js")) sizes.javascript += size;
    else if (/\.woff2?$/.test(path)) sizes.fonts += size;
    else if (path === "/index.json") sizes.search = size;
    else if (
      /\.(png|jpe?g|svg|ico|webp|gif|avif|mp4|webm)$/i.test(path)
    ) {
      sizes.media += size;
      sizes.largestMedia = Math.max(sizes.largestMedia, size);
    }
  }
  return sizes;
}

export function checkBudgets(sizes: ReturnType<typeof measure>) {
  for (const key of Object.keys(budgets) as (keyof typeof budgets)[]) {
    ensure(sizes[key] > 0, "Missing payload " + key);
    ensure(
      sizes[key] <= budgets[key],
      key + " exceeds byte budget " + budgets[key],
    );
  }
}

if (import.meta.main) {
  ensure(Deno.args.length === 1, "Expected a build directory");
  const sizes = measure(readTree(Deno.args[0] + "/www"));
  console.log(JSON.stringify({ bytes: sizes, budgets }));
  checkBudgets(sizes);
}
