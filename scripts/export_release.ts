import { ensure, instant } from "../src/content/validate.ts";
import { fingerprint, readTree, verifyRelease } from "./check_release.ts";

export function validateRevision(revision: string, clock: string) {
  ensure(
    typeof revision === "string" && /^[0-9a-f]{40}$/.test(revision),
    "Expected full commit SHA",
  );
  ensure(
    typeof clock === "string" && clock.endsWith("Z"),
    "Expected UTC clock",
  );
  instant(clock);
}

export async function exportRelease(
  build: string,
  verifiedDigest: string,
  revision: string,
  clock: string,
  stagingParent = ".build",
) {
  validateRevision(revision, clock);
  ensure(Deno.lstatSync(stagingParent).isDirectory, "Invalid staging parent");
  // Copy from the same snapshot we hash, even if the build changes later.
  const snapshot = readTree(build);
  ensure(await fingerprint(snapshot) === verifiedDigest, "Unverified build");
  const files = new Map<string, Uint8Array>();
  for (const [path, bytes] of snapshot) {
    if (path === "/manifest.json") continue;
    ensure(path.startsWith("/www/"), "Unexpected build path " + path);
    const relative = path.slice("/www".length);
    ensure(relative !== "/manifest.json", "Private manifest in public tree");
    files.set(relative, bytes);
  }
  ensure(files.size > 0, "Empty public tree");

  const dir = Deno.makeTempDirSync({ dir: stagingParent, prefix: "release-" });
  try {
    const root = dir + "/www";
    for (const [path, bytes] of files) {
      const file = root + path;
      Deno.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
      Deno.writeFileSync(file, bytes, { createNew: true });
    }
    const publicSha256 = await verifyRelease(readTree(root), files);
    Deno.writeTextFileSync(
      dir + "/release.json",
      JSON.stringify({ revision, clock, publicSha256 }, null, 2) + "\n",
      { createNew: true },
    );
    return dir;
  } catch (error) {
    Deno.removeSync(dir, { recursive: true });
    throw error;
  }
}

if (import.meta.main) {
  const [build, digest, revision, clock] = Deno.args;
  console.log(await exportRelease(build, digest, revision, clock));
}
