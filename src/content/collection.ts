import { parseSource } from "./metadata.ts";
import type { Entry } from "./types.ts";
import { origin, routeFor } from "./routes.ts";
import { ensure, validate } from "./validate.ts";

export function checkCollection(entries: readonly Entry[]) {
  const ids = new Map(entries.map((e) => [e.id, e]));
  ensure(ids.size === entries.length, "Duplicate ID");
  ensure(
    new Set(entries.map((e) => e.route)).size === entries.length,
    "Duplicate route",
  );
  const languages = new Set<string>();
  for (const e of entries) {
    const { body, route, canonical, ...metadata } = e;
    validate(metadata);
    ensure(
      typeof body === "string" && route === routeFor(metadata) &&
        canonical === origin + route,
      "Invalid entry route or body",
    );
    for (const id of e.related ?? []) {
      ensure(id !== e.id && ids.has(id), "Invalid relationship " + id);
    }
    for (const id of e.projects ?? []) {
      ensure(
        id !== e.id && ids.get(id)?.type === "project",
        "Invalid project " + id,
      );
    }
    if (e.translationOf) {
      const original = ids.get(e.translationOf);
      const key = e.translationOf + "/" + e.language;
      ensure(
        original && !original.translationOf && original.type === e.type &&
          original.language !== e.language && !languages.has(key),
        "Invalid translation " + key,
      );
      languages.add(key);
    }
  }
}
export function parseLiveSource(path: string, source: string): Entry {
  ensure(/^---\r?\n\s*\{/.test(source), "Expected JSON front matter");
  return parseSource(path, source);
}

export function loadCollection() {
  const entries: Entry[] = [];
  function visit(dir: string) {
    ensure(Deno.lstatSync(dir).isDirectory, "Expected source directory");
    for (const file of Deno.readDirSync(dir)) {
      const path = dir + "/" + file.name;
      ensure(!file.isSymlink, "Symlink in content");
      if (file.isDirectory) visit(path);
      else if (file.isFile && path.endsWith(".md")) {
        try {
          entries.push(parseLiveSource(path, Deno.readTextFileSync(path)));
        } catch (error) {
          throw Error(path + ": " + error);
        }
      }
    }
  }
  visit("content");
  checkCollection(entries);
  return entries.sort((a, b) => a.id < b.id ? -1 : 1);
}
