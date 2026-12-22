import { generate } from "./build.ts";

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
  const path = new URL(request.url).pathname;
  if (!path.endsWith("/") && files.has(path + "/index.html")) {
    return new Response(null, {
      status: 308,
      headers: { Location: path + "/" },
    });
  }
  const file = path.endsWith("/") ? path + "index.html" : path;
  const bytes = files.get(file);
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes.slice(), {
    headers: {
      "Content-Type": types[file.split(".").pop()!] ??
        "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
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
