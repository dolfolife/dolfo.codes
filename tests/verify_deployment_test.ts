import {
  candidateFiles,
  verifyDeployment,
  verifyProtectedPreview,
} from "../scripts/verify_deployment.ts";
import { fingerprint } from "../scripts/check_release.ts";
import { generate } from "../src/build.ts";
import { origin } from "../src/content/routes.ts";
import { asset } from "../src/render/assets.ts";
import { ensure } from "../src/content/validate.ts";
import { preview } from "../src/preview.ts";

const revision = "a".repeat(40);
const clock = "2026-12-23T00:00:00Z";
const encode = (text: string) => new TextEncoder().encode(text);

async function fails(run: () => Promise<unknown>, diagnostic: string) {
  try {
    await run();
  } catch (error) {
    ensure(
      error instanceof Error && error.message.includes(diagnostic) &&
        !error.message.includes("SECRET"),
      "Wrong or unsafe diagnostic for " + diagnostic,
    );
    return;
  }
  throw Error("Expected failure for " + diagnostic);
}

Deno.test("candidate evidence binds both digests and approved revision", async () => {
  const parent = ".build/export-tests";
  Deno.mkdirSync(parent, { recursive: true });
  const root = Deno.makeTempDirSync({ dir: parent });
  try {
    const output = new Map([
      ["/config.json", encode("{}")],
      ["/static/index.html", encode("Home")],
      ["/static/revision.json", encode(JSON.stringify({ revision }) + "\n")],
    ]);
    const dir = root + "/.vercel/output";
    Deno.mkdirSync(dir + "/static", { recursive: true });
    for (const [path, bytes] of output) Deno.writeFileSync(dir + path, bytes);
    const evidence = {
      revision,
      clock,
      outputSha256: await fingerprint(output),
      publicSha256: await fingerprint(
        new Map([["/index.html", encode("Home")]]),
      ),
    };
    const save = () =>
      Deno.writeTextFileSync(
        root + "/candidate.json",
        JSON.stringify(evidence),
      );
    save();
    const read = () => candidateFiles(root, revision);
    ensure((await read()).size === 1, "Expected public files only");
    await fails(
      () => candidateFiles(root, "b".repeat(40)),
      "revision mismatch",
    );
    evidence.publicSha256 = "";
    save();
    await fails(read, "public digest");
    Deno.writeTextFileSync(dir + "/config.json", "changed");
    await fails(read, "output digest");
  } finally {
    Deno.removeSync(root, { recursive: true });
  }
});

Deno.test("hosting checks use only injected HTTP responses", async (t) => {
  const { files } = await generate(new Date(clock));
  const hosted = new Map(files);
  hosted.set("/revision.json", encode(JSON.stringify({ revision }) + "\n"));
  type Change = (response: Response) => Response;
  function run(url: string, fault?: string, change?: Change) {
    return verifyDeployment(url, revision, files, (address, init) => {
      ensure(
        init.redirect === "manual" && init.credentials === "omit" &&
          new URL(address).origin === url,
        "Unsafe request",
      );
      const response = preview(hosted, new Request(address));
      return Promise.resolve(
        change && new URL(address).pathname === fault
          ? change(response)
          : response,
      );
    });
  }
  await run(origin);
  const staged = "https://site-abc.vercel.app";
  await run(staged);
  for (const status of [200, 401, 503]) {
    const probe = () =>
      verifyProtectedPreview(staged, revision, files, "test", (url, init) => {
        if (status !== 200 && !init.headers) {
          return Promise.resolve(new Response(null, { status }));
        }
        return Promise.resolve(preview(hosted, new Request(url)));
      }, true);
    if (status === 503) await fails(probe, "protection not confirmed");
    else await probe();
  }
  for (
    const url of [
      "https://dolfo.codes.example",
      "https://preview.vercel.app.example",
      "http://dolfo.codes",
      "https://SECRET@dolfo.codes",
      origin + "/?SECRET",
    ]
  ) {
    await fails(() => run(url), "credential-free");
  }
  const redirect = (location: string) => (r: Response) => {
    r.headers.set("Location", location);
    return r;
  };
  const faults: [string, Change, string][] = [
    [
      "/revision.json",
      (r) => new Response(JSON.stringify({ revision: "b".repeat(40) }), r),
      "expected revision",
    ],
    ["/", (r) => new Response("SECRET", r), "body differs"],
    [
      "/projects/workchoir/",
      () => new Response(null, { status: 404 }),
      "expected HTTP 200",
    ],
    ["/search/", (r) => {
      r.headers.delete("X-Content-Type-Options");
      return r;
    }, "expected X-Content-Type-Options nosniff"],
    ["/index.json", (r) => {
      r.headers.set("Content-Type", "text/html");
      return r;
    }, "expected Content-Type application/json"],
    [asset("site.css"), (r) => {
      r.headers.set("Cache-Control", "no-cache");
      return r;
    }, "expected Cache-Control public, max-age=31536000, immutable"],
    ["/assets/site.css", () => new Response("old"), "expected HTTP 404"],
    ["/sitemap.xml", (r) => new Response("<urlset/>", r), "body differs"],
    ["/posts/index.xml", (r) => {
      r.headers.set("Cache-Control", "public");
      return r;
    }, "expected Cache-Control no-cache"],
    ["/posts/page/1/", redirect("/posts/page/1/"), "expected one-hop"],
    [
      "/posts/page/1",
      redirect("https://elsewhere.example/posts/?SECRET"),
      "expected one-hop",
    ],
    ["/posts/", () => new Response(null, { status: 308 }), "expected HTTP 200"],
    ["/404.html", (r) => new Response("generic", r), "body differs"],
    [
      "/verification-missing/",
      () => new Response("soft 404"),
      "expected HTTP 404",
    ],
    ["/manifest.json", () => new Response("SECRET"), "expected HTTP 404"],
    [
      "/posts/a-year-of-building-with-ai/",
      () => new Response("draft"),
      "expected HTTP 404",
    ],
  ];
  for (const [path, change, diagnostic] of faults) {
    await t.step(
      path,
      async () => {
        for (const target of [origin, staged]) {
          await fails(
            () => run(target, path, change),
            path + ": " + diagnostic,
          );
        }
      },
    );
  }
  await fails(
    () =>
      verifyDeployment(
        origin,
        revision,
        files,
        () => Promise.reject(Error("SECRET")),
      ),
    "/revision.json: request failed",
  );
});
