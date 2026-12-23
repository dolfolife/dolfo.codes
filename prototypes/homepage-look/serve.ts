// PROTOTYPE, throwaway. Serves this folder only, on this machine only.
const types: Record<string, string> = {
  html: "text/html; charset=utf-8",
  woff2: "font/woff2",
};
Deno.serve({ hostname: "127.0.0.1", port: 8003 }, async (request) => {
  const name = new URL(request.url).pathname.slice(1) || "index.html";
  if (!/^[a-z]+\.(html|woff2)$/.test(name)) {
    return new Response("Not found", { status: 404 });
  }
  const bytes = await Deno.readFile(new URL(name, import.meta.url))
    .catch(() => null);
  return bytes
    ? new Response(bytes, {
      headers: {
        "Content-Type": types[name.split(".")[1]],
        "Cache-Control": "no-store",
      },
    })
    : new Response("Not found", { status: 404 });
});
