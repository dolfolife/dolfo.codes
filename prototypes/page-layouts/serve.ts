// PROTOTYPE, throwaway. Serves the built pages on this machine only.
const types: Record<string, string> = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  woff2: "font/woff2",
};
Deno.serve({ hostname: "127.0.0.1", port: 8004 }, async (request) => {
  const path = new URL(request.url).pathname.slice(1) || "index.html";
  const match = /^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.([a-z0-9]+)$/.exec(path);
  const type = match && types[match[1]];
  const bytes = type &&
    await Deno.readFile(new URL("www/" + path, import.meta.url)).catch(() => null);
  return bytes
    ? new Response(bytes, { headers: { "Content-Type": type, "Cache-Control": "no-store" } })
    : new Response("Not found", { status: 404 });
});
