import schema from "../schemas/knowledge-v1.schema.json" with { type: "json" };
import { ensure, instant } from "../src/content/validate.ts";

// Only the keywords used in the checked-in schema. Fail closed on new ones.
type Rule = {
  $ref?: string;
  type?: string;
  const?: unknown;
  enum?: unknown[];
  pattern?: string;
  properties?: Partial<Record<string, Rule>>;
  required?: string[];
  additionalProperties?: boolean;
  items?: Rule;
  minItems?: number;
  uniqueItems?: boolean;
  allOf?: Rule[];
  if?: Rule;
  then?: Rule;
  else?: Rule;
  not?: Rule;
};
const definitions: Record<string, Rule> = schema.$defs;
function matches(value: unknown, rule: Rule): boolean {
  for (const key of Object.keys(rule)) {
    ensure(
      [
        "$ref",
        "type",
        "const",
        "enum",
        "pattern",
        "properties",
        "required",
        "additionalProperties",
        "items",
        "minItems",
        "uniqueItems",
        "allOf",
        "if",
        "then",
        "else",
        "not",
      ].includes(key),
      "Unsupported schema keyword " + key,
    );
  }
  if (rule.$ref) {
    return matches(value, definitions[rule.$ref.slice("#/$defs/".length)]);
  }
  if (
    "const" in rule && value !== rule.const ||
    rule.enum && !rule.enum.includes(value)
  ) return false;
  if (rule.allOf && !rule.allOf.every((r) => matches(value, r))) return false;
  if (rule.not && matches(value, rule.not)) return false;
  if (rule.if) {
    const branch = matches(value, rule.if) ? rule.then : rule.else;
    if (branch && !matches(value, branch)) return false;
  }
  if (rule.type === "string") {
    return typeof value === "string" &&
      (!rule.pattern || new RegExp(rule.pattern).test(value));
  }
  if (rule.type === "array") {
    return Array.isArray(value) && value.length >= (rule.minItems ?? 0) &&
      (!rule.uniqueItems ||
        new Set(value.map((v) => JSON.stringify(v))).size === value.length) &&
      value.every((v) => matches(v, rule.items!));
  }
  if (rule.type === "object" || rule.required || rule.properties) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    if (rule.required?.some((k) => !Object.hasOwn(value, k))) return false;
    for (const [key, v] of Object.entries(value)) {
      if (!rule.properties || !Object.hasOwn(rule.properties, key)) {
        if (rule.additionalProperties === false) return false;
      } else if (!matches(v, rule.properties[key]!)) return false;
    }
  }
  return true;
}
export function checkCatalog(name: string, doc: unknown) {
  const rule = schema.oneOf.find((r) =>
    name !== "version" && Object.hasOwn(r.properties, name)
  );
  ensure(rule && matches(doc, rule), "Invalid v1 catalog: " + name);
  const rows = (doc as Record<string, Record<string, string>[]>)[name];
  ensure(
    new Set(rows.map((r) => r.id)).size === rows.length,
    "Duplicate catalog ID",
  );
  for (const row of rows) {
    if (row.publishedAt) instant(row.publishedAt);
    if (row.updatedAt) instant(row.updatedAt);
  }
}
if (import.meta.main) {
  for (const name of ["resources", "topics", "projects"]) {
    const path = Deno.args[0] + "/www/knowledge/" +
      (name === "resources" ? "index" : name) + ".json";
    checkCatalog(name, JSON.parse(Deno.readTextFileSync(path)));
  }
  console.log("Validated three v1 knowledge catalogs.");
}
