import { type Host, publish, uploadProblem } from "../scripts/publish.ts";
import { generate } from "../src/build.ts";
import { origin } from "../src/content/routes.ts";
import { ensure } from "../src/content/validate.ts";
import { preview } from "../src/preview.ts";

const encode = (text: string) => new TextEncoder().encode(text);
const older = "a".repeat(40);
const revision = "b".repeat(40);
const { files } = await generate(new Date("2026-12-23T00:00:00Z"));
const edited = new Map(files).set("/about/index.html", encode("Old About"));

function site(pages: ReadonlyMap<string, Uint8Array>, sha: string) {
  return new Map(pages).set(
    "/revision.json",
    encode(JSON.stringify({ revision: sha }) + "\n"),
  );
}

/** Vercel in memory: two deployments, and a domain that points at one. */
function fake(
  before: ReadonlyMap<string, Uint8Array>,
  changes: Partial<Host> = {},
) {
  const deployed = new Map([
    ["dpl_old", site(before, older)],
    ["dpl_new", site(files, revision)],
  ]);
  const state = { live: "dpl_old", calls: [] as string[] };
  const staged = "https://site-new.vercel.app";
  const host: Host = {
    live: () => Promise.resolve(state.live),
    newest: () => Promise.resolve(revision),
    upload: () => {
      state.calls.push("upload");
      return Promise.resolve({ id: "dpl_new", url: staged });
    },
    promote: (id) => {
      state.calls.push("promote");
      state.live = id;
      return Promise.resolve();
    },
    restore: (id) => {
      state.calls.push("restore");
      state.live = id;
      return Promise.resolve();
    },
    request: (address) => {
      const url = new URL(address);
      const id = url.origin === origin ? state.live : "dpl_new";
      return Promise.resolve(preview(deployed.get(id)!, new Request(address)));
    },
    wait: () => Promise.resolve(),
    log: () => {},
    ...changes,
  };
  return { host, state, deployed };
}

async function fails(run: Promise<unknown>, expected: string) {
  const error = await run.then(() => undefined, (e) => e);
  ensure(
    error instanceof Error && error.message.includes(expected),
    `Expected "${expected}", got "${error?.message}"`,
  );
}

function calls(state: { calls: string[] }, expected: string) {
  ensure(state.calls.join() === expected, "Calls: " + state.calls.join());
}

Deno.test("a changed site is uploaded, checked and switched on", async () => {
  const { host, state } = fake(edited);
  ensure(await publish(revision, files, host) === "published", "Result");
  calls(state, "upload,promote");
  ensure(state.live === "dpl_new", "Live version");
});

Deno.test("nothing is published when only the revision differs", async () => {
  const { host, state } = fake(files);
  ensure(await publish(revision, files, host) === "unchanged", "Result");
  calls(state, "");
});

Deno.test("a removed page or a changed header still counts as a change", async () => {
  const extra = new Map(files).set("/sitemap.xml", encode("<urlset/>"));
  const removed = fake(extra);
  ensure(
    await publish(revision, files, removed.host) === "published",
    "Removed page",
  );
  const header = fake(files);
  const request = header.host.request;
  header.host.request = async (url, init) => {
    const response = await request(url, init);
    if (header.state.live === "dpl_old" && url === origin + "/search/") {
      response.headers.set("Cache-Control", "public");
    }
    return response;
  };
  ensure(await publish(revision, files, header.host) === "published", "Header");
});

Deno.test("an older merge never replaces a newer one", async () => {
  const first = fake(edited, { newest: () => Promise.resolve(older) });
  ensure(await publish(revision, files, first.host) === "superseded", "Early");
  calls(first.state, "");
  let asked = 0;
  const later = fake(edited, {
    newest: () => Promise.resolve(asked++ ? older : revision),
  });
  ensure(await publish(revision, files, later.host) === "superseded", "Late");
  calls(later.state, "upload");
});

Deno.test("a bad upload never reaches the domain", async () => {
  const { host, state, deployed } = fake(edited);
  deployed.get("dpl_new")!.set("/index.html", encode("broken"));
  await fails(publish(revision, files, host), "/: body differs");
  calls(state, "upload");
  ensure(state.live === "dpl_old", "Live version");
});

Deno.test("another release in progress stops this one", async () => {
  const { host, state } = fake(edited);
  const upload = host.upload;
  host.upload = () => {
    state.live = "dpl_other";
    return upload();
  };
  await fails(publish(revision, files, host), "Something else published");
  calls(state, "upload");
});

Deno.test("short delays after the switch are not failures", async () => {
  const { host, state } = fake(edited);
  const request = host.request;
  let misses = 3;
  host.request = async (url, init) => {
    const response = await request(url, init);
    if (state.live === "dpl_new" && url === origin + "/" && misses-- > 0) {
      response.headers.delete("Cache-Control");
    }
    return response;
  };
  ensure(await publish(revision, files, host) === "published", "Result");
  calls(state, "upload,promote");
});

Deno.test("a live failure switches back to the previous version", async () => {
  const { host, state } = fake(edited);
  const request = host.request;
  host.request = (url, init) =>
    state.live === "dpl_new" && url === origin + "/"
      ? Promise.resolve(new Response("down", { status: 500 }))
      : request(url, init);
  await fails(
    publish(revision, files, host),
    "/: expected HTTP 200, got 500. The previous version is live",
  );
  calls(state, "upload,promote,restore");
  ensure(state.live === "dpl_old", "Live version");
});

Deno.test("the domain decides whether a switch worked", async () => {
  const lost = fake(edited);
  const promote = lost.host.promote;
  lost.host.promote = async (id) => {
    await promote(id);
    throw Error("Vercel did not answer");
  };
  ensure(await publish(revision, files, lost.host) === "published", "Lost");

  const refused = fake(edited, {
    promote: () => Promise.reject(Error("Vercel answered 500")),
  });
  await fails(
    publish(revision, files, refused.host),
    "did not switch. The previous version is live",
  );
  calls(refused.state, "upload");
});

Deno.test("a failed switch back asks for help", async () => {
  const { host, state } = fake(edited, {
    restore: () => Promise.reject(Error("Vercel answered 402")),
  });
  const request = host.request;
  host.request = (url, init) =>
    state.live === "dpl_new" && url === origin + "/"
      ? Promise.resolve(new Response("down", { status: 500 }))
      : request(url, init);
  await fails(
    publish(revision, files, host),
    "(Vercel answered 402). Restore it in Vercel now",
  );
});

Deno.test("a refused upload gives the reason without private values", () => {
  const reason = uploadProblem(
    "Vercel CLI\n\x1b[31mError:\x1b[39m No access to team_1 with SECRET, see https://vercel.com/a/SECRET\nInspect: https://vercel.com/owner/site\n",
    ["SECRET", "team_1"],
  );
  ensure(
    reason === "Error: No access to [hidden] with [hidden], see [address]",
    reason,
  );
  ensure(uploadProblem("", []) === "no reason given", "Empty");
});
