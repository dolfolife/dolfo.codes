import {
  cacheControl,
  checkAlways,
  contentType,
  origin,
  redirects,
  responseHeaders,
} from "../src/content/routes.ts";
import { ensure } from "../src/content/validate.ts";
import { withheldPaths } from "./check_compatibility.ts";
import { fingerprint, readTree } from "./check_release.ts";
import { validateRevision } from "./export_release.ts";

const project = "/projects/workchoir/";
const missing = [
  "/404.html",
  "/assets/site.css",
  "/verification-missing/",
  "/robots.txt",
  "/manifest.json",
  "/release.json",
  "/candidate.json",
  "/.vercel/output/config.json",
  "/config.json",
  "/.build/manifest.json",
  "/review/",
  "/drafts/",
  "/content/projects/workchoir.md",
  "/public/index.html",
  ...withheldPaths,
];

function revisionMarker(revision: string) {
  return new TextEncoder().encode(JSON.stringify({ revision }) + "\n");
}

function matches(actual: Uint8Array | undefined, expected: Uint8Array) {
  return actual?.length === expected.length &&
    actual.every((byte, i) => byte === expected[i]);
}

export async function candidateFiles(root: string, revision: string) {
  const tree = readTree(root);
  const metadata = tree.get("/candidate.json");
  ensure(metadata, "Missing candidate.json");
  let evidence;
  try {
    evidence = JSON.parse(new TextDecoder().decode(metadata));
    validateRevision(revision, evidence.clock);
  } catch {
    throw Error("Check candidate.json, UTC clock and expected full SHA");
  }
  ensure(evidence.revision === revision, "Candidate revision mismatch");
  const output = new Map<string, Uint8Array>();
  const files = new Map<string, Uint8Array>();
  for (const [path, bytes] of tree) {
    if (path === "/candidate.json") continue;
    ensure(path.startsWith("/.vercel/output/"), "Unexpected candidate file");
    const key = path.slice("/.vercel/output".length);
    output.set(key, bytes);
    if (key.startsWith("/static/") && key !== "/static/revision.json") {
      files.set(key.slice("/static".length), bytes);
    }
  }
  ensure(
    output.has("/config.json") &&
      await fingerprint(output) === evidence.outputSha256,
    "Candidate output digest mismatch",
  );
  ensure(
    await fingerprint(files) === evidence.publicSha256,
    "Candidate public digest mismatch",
  );
  ensure(
    matches(output.get("/static/revision.json"), revisionMarker(revision)),
    "Candidate revision marker mismatch",
  );
  return files;
}

export async function verifyDeployment(
  url: string,
  revision: string,
  files: ReadonlyMap<string, Uint8Array>,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
) {
  ensure(/^[0-9a-f]{40}$/.test(revision), "Expected full commit SHA");
  const target = url.replace(/\/$/, "");
  ensure(
    target === origin ||
      /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.vercel\.app$/.test(
        target,
      ),
    "Expected https://dolfo.codes or a credential-free HTTPS Vercel deployment origin",
  );
  let checks = 0;
  async function check(path: string, status = 200, location?: string) {
    const file = status === 404
      ? "/404.html"
      : path.endsWith("/")
      ? path + "index.html"
      : path;
    const expected = path === "/revision.json"
      ? revisionMarker(revision)
      : files.get(file);
    ensure(location || expected?.length, path + ": missing candidate bytes");
    const address = target + path;
    const response = await request(address, {
      redirect: "manual",
      credentials: "omit",
      signal: AbortSignal.timeout(15000),
    }).catch(() => {
      throw Error(path + ": request failed or timed out");
    });
    try {
      ensure(
        !response.redirected && (!response.url || response.url === address),
        path + ": unexpected response URL",
      );
      ensure(
        response.status === status,
        path + ": expected HTTP " + status + ", got " + response.status,
      );
      for (
        const [name, value] of Object.entries(
          responseHeaders(location || status === 404 ? undefined : file),
        )
      ) {
        ensure(
          response.headers.get(name) === value,
          path + ": expected " + name + " " + value,
        );
      }
      checks++;
      if (location) {
        const actual = response.headers.get("location");
        ensure(
          actual === location || actual === target + location,
          path + ": expected one-hop redirect to " + location,
        );
        return;
      }
      const type = contentType(file);
      ensure(
        response.headers.get("content-type")?.toLowerCase() === type,
        path + ": expected Content-Type " + type,
      );
      const bytes = new Uint8Array(
        await response.arrayBuffer().catch(() => {
          throw Error(path + ": could not read response");
        }),
      );
      ensure(
        expected && matches(bytes, expected),
        path === "/revision.json"
          ? path + ": expected revision " + revision
          : path + ": body differs from candidate " + file,
      );
    } finally {
      if (!response.bodyUsed) await response.body?.cancel().catch(() => {});
    }
  }

  await check("/revision.json");
  for (
    const path of [
      "/",
      "/projects/",
      project,
      "/search/",
      ...[...files.keys()].filter((path) => cacheControl(path) !== checkAlways),
      "/index.json",
      "/sitemap.xml",
      "/index.xml",
      "/posts/index.xml",
      "/tags/index.xml",
      "/categories/index.xml",
    ]
  ) {
    await check(path);
  }
  for (const [from, to] of redirects(files)) {
    await check(from, 308, to);
    await check(from.slice(0, -1), 308, to);
    await check(to);
  }
  await check(project.slice(0, -1), 308, project);
  for (const path of missing) await check(path, 404);
  return checks;
}

export async function verifyProtectedPreview(
  url: string,
  revision: string,
  files: ReadonlyMap<string, Uint8Array>,
  secret: string | undefined,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
  allowPublic = false,
) {
  ensure(
    secret && /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(url),
    "Expected protected preview and automation secret",
  );
  const challenge = await request(url + "/revision.json", {
    redirect: "manual",
    credentials: "omit",
    signal: AbortSignal.timeout(15000),
  });
  await challenge.body?.cancel();
  if (allowPublic && challenge.status === 200) {
    return verifyDeployment(url, revision, files, request);
  }
  ensure(
    [401, 403].includes(challenge.status),
    "Preview protection not confirmed",
  );
  return verifyDeployment(
    url,
    revision,
    files,
    (address, init) =>
      request(address, {
        ...init,
        headers: { "x-vercel-protection-bypass": secret },
      }),
  );
}

if (import.meta.main) {
  const [url, revision, mode, root = ".build/candidate"] = Deno.args;
  try {
    ensure(
      Deno.args.length === 2 ||
        (Deno.args.length === 3 && mode === "--protected-preview") ||
        (Deno.args.length === 4 && ["--staged", "--public"].includes(mode) &&
          [".build/candidate", ".build/rollback"].includes(root)),
      "Usage: deno task deployment:verify <origin> <full-sha>",
    );
    const files = await candidateFiles(root, revision);
    const count = mode === "--protected-preview" || mode === "--staged"
      ? await verifyProtectedPreview(
        url,
        revision,
        files,
        Deno.env.get("VERCEL_AUTOMATION_BYPASS_SECRET"),
        fetch,
        mode === "--staged",
      )
      : await verifyDeployment(url, revision, files);
    console.log(
      new Date().toISOString(),
      url,
      revision,
      count,
      "hosting checks passed",
    );
  } catch (error) {
    console.error(
      error instanceof Error && !(error instanceof SyntaxError)
        ? error.message
        : "Invalid candidate evidence",
    );
    Deno.exitCode = 1;
  }
}
