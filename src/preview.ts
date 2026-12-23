import { draftPreview, generate } from "./build.ts";
import {
  aliases,
  contentType,
  responseHeaders as headers,
} from "./content/routes.ts";

export function preview(files: Map<string, Uint8Array>, request: Request) {
  const { pathname: path, search } = new URL(request.url);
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
      "Content-Type": contentType(file),
    },
  });
}
export function previewOptions(args: string[]) {
  const hostname = "127.0.0.1";
  if (args.length === 1 && args[0] === "--public") {
    return { hostname, port: 8000 };
  }
  if (
    args.length === 2 && args[0] === "--draft" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(args[1])
  ) {
    return { hostname, port: 8001, id: args[1] };
  }
  throw Error(
    "Use preview with no arguments or preview:draft with one draft ID",
  );
}

export function draftResponse(
  files: Map<string, Uint8Array>,
  request: Request,
) {
  return privateResponse(files, request, "127.0.0.1:8001");
}

export const homepageBinding = { hostname: "127.0.0.1", port: 8002 } as const;

export function homepageResponse(
  files: Map<string, Uint8Array>,
  request: Request,
) {
  const { hostname, port } = homepageBinding;
  return privateResponse(files, request, hostname + ":" + port);
}

function privateResponse(
  files: Map<string, Uint8Array>,
  request: Request,
  host: string,
) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (
    url.origin !== "http://" + host ||
    (request.headers.get("host") ?? url.host) !== host ||
    (origin !== null && origin !== url.origin) ||
    !["none", "same-origin", null].includes(
      request.headers.get("sec-fetch-site"),
    )
  ) {
    return new Response(null, { status: 403, headers });
  }
  const response = preview(files, request);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" +
      (url.pathname.endsWith(".svg") ? "; sandbox; script-src 'none'" : ""),
  );
  return response;
}

if (import.meta.main) {
  const { hostname, port, id } = previewOptions(Deno.args);
  const clock = new Date();
  const files = id
    ? await draftPreview(clock, id)
    : (await generate(clock)).files;
  const respond = id ? draftResponse : preview;
  Deno.serve({ hostname, port }, (request) => respond(files, request));
}
