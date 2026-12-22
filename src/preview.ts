import { generate } from "./build.ts";
import { aliases } from "./content/routes.ts";

const types: Record<string, string> = {
  md: "text/markdown; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  html: "text/html; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  json: "application/json",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  ico: "image/x-icon",
};
export function preview(files: Map<string, Uint8Array>, request: Request) {
  const { pathname: path, search } = new URL(request.url);
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const target = aliases.get(path.endsWith("/") ? path : path + "/");
  if (target && files.has(target + "index.html")) {
    return new Response(null, {
      status: 308,
      headers: { ...headers, Location: target + search },
    });
  }
  if (!path.endsWith("/") && files.has(path + "/index.html")) {
    return new Response(null, {
      status: 308,
      headers: { ...headers, Location: path + "/" + search },
    });
  }
  const file = path.endsWith("/") ? path + "index.html" : path;
  const bytes = files.get(file);
  if (!bytes || path === "/404.html") {
    return new Response(files.get("/404.html")?.slice() ?? "Not found", {
      status: 404,
      headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return new Response(bytes.slice(), {
    headers: {
      ...headers,
      "Content-Type": file === "/sitemap.xml"
        ? "application/xml; charset=utf-8"
        : file.endsWith("/index.xml")
        ? "application/rss+xml; charset=utf-8"
        : types[file.split(".").pop()!] ??
          "application/octet-stream",
    },
  });
}
if (import.meta.main) {
  const { files } = await generate(new Date());
  Deno.serve(
    { hostname: "127.0.0.1", port: 8000 },
    (request) => preview(files, request),
  );
}
