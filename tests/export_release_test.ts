import {
  fingerprint,
  readTree,
  verifyRelease,
} from "../scripts/check_release.ts";
import { exportRelease } from "../scripts/export_release.ts";
import { ensure } from "../src/content/validate.ts";

const revision = "a".repeat(40);
const clock = "2026-12-23T00:00:00Z";

async function fixture(
  test: (parent: string, first: string, digest: string) => Promise<void>,
) {
  const base = ".build/export-tests";
  Deno.mkdirSync(base, { recursive: true });
  const parent = Deno.makeTempDirSync({ dir: base });
  try {
    const first = parent + "/site-first";
    Deno.mkdirSync(first + "/www/posts", { recursive: true });
    Deno.writeFileSync(
      first + "/www/posts/index.html",
      new Uint8Array([0, 255]),
    );
    Deno.writeTextFileSync(first + "/manifest.json", "private");
    const digest = await fingerprint(readTree(first));
    await test(parent, first, digest);
  } finally {
    Deno.removeSync(parent, { recursive: true });
  }
}

Deno.test("export stages only verified public bytes beside independent evidence", () =>
  fixture(async (parent, first, digest) => {
    const stale = parent + "/site-stale";
    Deno.mkdirSync(stale + "/www", { recursive: true });
    Deno.writeTextFileSync(stale + "/www/extra", "stale");
    const dir = await exportRelease(first, digest, revision, clock, parent);
    const files = readTree(first + "/www");
    const hash = await verifyRelease(readTree(dir + "/www"), files);
    const evidence = JSON.parse(Deno.readTextFileSync(dir + "/release.json"));
    ensure(
      evidence.clock === clock && evidence.revision === revision &&
        evidence.publicSha256 === hash && hash !== digest,
      "Incorrect evidence",
    );
    ensure(readTree(dir).size === files.size + 1, "Unexpected private file");
  }));

for (
  const mutation of [
    "changed bytes",
    "extra file",
    "symlink",
    "failed verification",
  ]
) {
  Deno.test(
    "no export after " + mutation,
    () =>
      fixture(async (parent, first, digest) => {
        const file = first + "/www/posts/index.html";
        if (mutation === "changed bytes") {
          Deno.writeFileSync(file, new Uint8Array([0, 254]));
        }
        if (mutation === "extra file") {
          Deno.writeTextFileSync(first + "/www/extra", "");
        }
        if (mutation === "failed verification") {
          digest = "";
        }
        if (mutation === "symlink") {
          // Deno.symlinkSync requires unrestricted filesystem permissions.
          const result = new Deno.Command("python3", {
            args: [
              "-B",
              "-c",
              "import os, sys; os.symlink('index.html', sys.argv[1])",
              file + ".link",
            ],
          }).outputSync();
          ensure(result.success, "Cannot create symlink fixture");
        }
        try {
          await exportRelease(first, digest, revision, clock, parent);
        } catch (error) {
          const message = mutation === "symlink"
            ? "Expected regular file"
            : "Unverified build";
          ensure(String(error).includes(message), String(error));
          ensure(
            [...Deno.readDirSync(parent)].length === 1,
            "Left staging output",
          );
          return;
        }
        throw Error("Accepted " + mutation);
      }),
  );
}
