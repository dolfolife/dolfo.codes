import { generate } from "../src/build.ts";
import { ensure, instant } from "../src/content/validate.ts";

type Files = ReadonlyMap<string, Uint8Array>;

export function readTree(root: string) {
  ensure(Deno.lstatSync(root).isDirectory, "Expected build directory");
  const files = new Map<string, Uint8Array>();
  function visit(dir: string) {
    for (const entry of Deno.readDirSync(root + dir)) {
      const path = dir + "/" + entry.name;
      if (entry.isDirectory) visit(path);
      else {
        ensure(entry.isFile, "Expected regular file " + path);
        files.set(path, Deno.readFileSync(root + path));
      }
    }
  }
  visit("");
  return files;
}

async function sha256(bytes: Uint8Array) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.slice()))
    .toHex();
}

export async function fingerprint(files: Files) {
  const rows = [];
  for (const path of [...files.keys()].sort()) {
    const bytes = files.get(path)!;
    rows.push([path, bytes.length, await sha256(bytes)]);
  }
  return sha256(new TextEncoder().encode(JSON.stringify(rows)));
}

export async function verifyRelease(actual: Files, expected: Files) {
  for (const path of actual.keys()) {
    ensure(expected.has(path), "Unexpected file " + path);
  }
  for (const [path, bytes] of expected) {
    const file = actual.get(path);
    ensure(file, "Missing file " + path);
    ensure(
      file.length === bytes.length && file.every((b, i) => b === bytes[i]),
      "Changed bytes " + path,
    );
  }
  return await fingerprint(actual);
}

if (import.meta.main) {
  const digestOnly = Deno.args[0] === "--digest-only";
  const [timestamp, ...builds] = Deno.args.slice(digestOnly ? 1 : 0);
  ensure(
    timestamp?.endsWith("Z") && builds.length,
    "Expected UTC instant and build directories",
  );
  const { files, manifest } = await generate(new Date(instant(timestamp)));
  const expected = new Map<string, Uint8Array>();
  for (const [path, bytes] of files) expected.set("/www" + path, bytes);
  expected.set(
    "/manifest.json",
    new TextEncoder().encode(JSON.stringify(manifest, null, 2) + "\n"),
  );
  const reference = await fingerprint(expected);
  for (const build of builds) {
    const digest = await verifyRelease(readTree(build), expected);
    ensure(digest === reference, "Release fingerprint mismatch");
    if (!digestOnly) console.log(timestamp, build, "SHA-256", digest);
  }
  if (digestOnly) console.log(reference);
}
