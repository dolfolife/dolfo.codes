import { hashedName } from "../content/routes.ts";

export const names = [
  "site.css",
  "reading.js",
  "search.js",
  "theme.js",
] as const;
type Name = typeof names[number];
const paths = new Map<Name, string>();

export function assetBytes(name: Name) {
  return Deno.readFileSync("assets/" + name);
}

// The public address of a stylesheet or script. Read on first use, because
// release scripts import the renderer without access to these files.
export function asset(name: Name) {
  const path = paths.get(name) ?? hashedName(name, assetBytes(name));
  paths.set(name, path);
  return path;
}
