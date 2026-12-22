if (Deno.version.deno !== "2.9.8" || Deno.version.typescript !== "6.0.3") {
  throw Error("Requires Deno 2.9.8 with TypeScript 6.0.3");
}
for (
  const [tool, expected] of [["pandoc", "pandoc 3.14"], [
    "python3",
    "Python 3.15.2",
  ]]
) {
  const result = new Deno.Command(tool, { args: ["--version"] }).outputSync();
  const actual = new TextDecoder().decode(result.stdout).split("\n")[0].trim();
  if (!result.success || actual !== expected) {
    throw Error("Expected " + expected + ", found " + actual);
  }
}
