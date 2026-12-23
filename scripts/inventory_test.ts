import { inventory, serialize } from "./inventory.ts";

import edits from "../docs/migration-edits.json" with { type: "json" };
import baseline from "../docs/migration-baseline.json" with { type: "json" };
import removed from "../docs/migration-removed.json" with { type: "json" };
import retired from "../docs/migration-retired.json" with { type: "json" };
import { redirects } from "../src/content/routes.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("map matches the local inventory byte for byte", async () => {
  assert(
    await serialize() === Deno.readTextFileSync("docs/migration-map.json"),
    "Review changes and regenerate the map",
  );
});

Deno.test("legacy corpus and snapshot discrepancies", async () => {
  const { sources, saved, assets, routes } = baseline;
  const bytes = Deno.readFileSync("docs/migration-baseline.json");
  assert(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex() ===
      "ceb541122af13cad5e61ff46f3a38862dca47acdc2494c41b3acba84767e7532",
    "Frozen evidence changed",
  );
  assert(routes.length === 60, "historical paths");
  const current = await inventory();
  assert(
    edits.map((e) => e.id).sort().join() ===
        "cohesion,delegation,delivery-modes,hiring,mentoring,tdd,weakness" &&
      edits.every((e) =>
        e.beforeSha256 === sources.find((s) => s.id === e.id)?.bodySha256 &&
        e.edits.length && e.edits.every((edit) => edit.reason.trim())
      ),
    "Expected only the reviewed article edits, each with a reason",
  );
  assert(
    retired.map((r) => r.id).join() === "hello" &&
      retired.every((r) =>
        r.reason.trim() && r.from !== r.to &&
        redirects(new Map()).get(r.from) === r.to &&
        sources.some((s) => s.id === r.id && s.route === r.from)
      ),
    "Expected only the approved retired article, with its redirect",
  );
  for (const old of sources) {
    const now = current.sources.find((s) => s.id === old.id);
    assert(
      now && now.slug === old.slug && now.route === old.route &&
        now.author === old.author &&
        now.title === old.title && now.date === old.date &&
        now.bodySha256 ===
          (edits.find((e) => e.id === old.id)?.afterSha256 ??
            old.bodySha256) &&
        now.status ===
          (old.draft
            ? "draft"
            : retired.some((r) => r.id === old.id)
            ? "archived"
            : "published") &&
        now.kind === (old.kind === "search" ? "page" : old.kind),
      old.path,
    );
  }
  assert(
    removed.map((r) => r.route).join() === "/absolutes.jpg" &&
      removed.every((r) =>
        r.reason.trim() && assets.some((a) => a.route === r.route)
      ),
    "Expected only the approved removed image",
  );
  for (const old of assets) {
    const gone = removed.some((r) => r.route === old.route);
    assert(
      current.assets.some((a) =>
        a.path === old.path && a.draftAssociated === old.draftAssociated
      ) !== gone,
      old.path,
    );
  }
  for (const row of routes) {
    const moved = retired.some((r) => r.from === row.from) ||
      /^\/(?:tags|categories)\/(?:[a-z0-9-]+\/)?$/.test(row.from);
    const gone = removed.some((r) => r.route === row.from);
    assert(
      current.routes.some((r) =>
        r.from === row.from &&
        r.to === (moved ? "/posts/" : gone ? null : row.to) &&
        r.decision ===
          (moved ? "alias" : gone ? "exclude-removed" : row.decision)
      ),
      row.from,
    );
  }
  for (
    const entry of [...current.sources, ...current.assets, ...current.saved]
  ) {
    assert(
      current.routes.filter((r) => r.from === entry.route).length === 1,
      entry.path,
    );
  }
  const articles = sources.filter((s) => s.kind === "article");
  assert(
    articles.length === 11 && sources.length === 12 &&
      sources.some((s) => s.route === "/search/" && s.status === "support"),
    "source count",
  );
  const candidates = articles.filter((s) => s.status === "dated-candidate");
  assert(candidates.length === 10, "dated count");
  assert(
    saved.length === 34 &&
      saved.filter((s) => /^\/posts\/[^/]+\/$/.test(s.route)).length === 8,
    "snapshot counts",
  );
  assert(
    assets.length === 19 &&
      assets.filter((a) => a.draftAssociated).length === 7,
    "asset counts",
  );
  assert(
    saved.reduce((n, s) => n + (s.headingIds?.length ?? 0), 0) === 82,
    "heading fragments",
  );
  for (const entry of [...sources, ...assets, ...saved]) {
    assert(
      routes.filter((r) => r.from === entry.route).length === 1,
      entry.path,
    );
  }
  for (const article of candidates) {
    const row = routes.find((r) => r.from === article.route);
    const missing = [
      "/posts/introducing-workchoir/",
      "/posts/building-my-personal-agentic-platform-with-docker-sandboxes/",
    ].includes(article.route);
    assert(
      row?.to === article.route && row.inSnapshot === !missing &&
        row.inSavedSitemap === !missing,
      article.path,
    );
  }
  const draft = articles.find((s) => s.draft);
  assert(
    draft?.date === null &&
      draft.route === "/posts/a-year-of-building-with-ai/",
    "draft",
  );
  for (const entry of [draft, ...assets.filter((a) => a.draftAssociated)]) {
    assert(
      routes.some((r) =>
        r.from === entry.route && r.to === null &&
        r.decision === "exclude-draft"
      ),
      entry.path,
    );
  }
  assert(
    routes.some((r) => r.from === "/posts/page/1/" && r.to === "/posts/"),
    "alias",
  );
  assert(
    routes.filter((r) => r.decision === "verify-taxonomy").length === 12,
    "tag projections",
  );
});

const path = "content/posts/weakness.md";
const date = "2024-02-17T10:10:43-06:00";
const metadata = {
  version: 1,
  id: "weakness",
  slug: "weakness",
  type: "article",
  author: "dolfo",
  language: "en",
  title: "Sample",
  topics: ["leadership"],
  tags: ["AI"],
  publishedAt: date,
  status: "published",
  visibility: "public",
  markdownApproved: false,
};
function input(header: string, file = path) {
  return { path: file, text: "---\n" + header + "\n---\nBody" };
}
function json(fields: Record<string, unknown> = {}, file = path) {
  return input(JSON.stringify({ ...metadata, ...fields }), file);
}
async function rejects(...inputs: ReturnType<typeof input>[]) {
  try {
    await inventory(inputs);
  } catch {
    return;
  }
  throw Error("Accepted invalid inventory " + JSON.stringify(inputs));
}
Deno.test("legacy and JSON metadata give identical observations", async () => {
  const header = 'title: "Sample"\ntags: [AI]\ndate: ' + date;
  const legacy = await inventory([input(header + "\ndraft: false")]);
  assert(
    JSON.stringify(legacy) === JSON.stringify(await inventory([json()])),
    "header drift",
  );
  const draft = await inventory([input(header + "\ndraft: true")]);
  assert(
    draft.sources[0].date === date && draft.sources[0].status === "draft" &&
      draft.routes.some((r) => r.from === "/posts/weakness/" && r.to === null),
    "dated draft",
  );
  for (
    const field of [
      "draft: maybe",
      "draft: true\ndraft: false",
      "slug: override",
    ]
  ) {
    await rejects(input(header + "\n" + field));
  }
  await rejects(input(header.replace(date, "unknown")));
  await rejects(input('title: "Sample"\ndraft: false'));
  await rejects(input(header, "content/posts/new.md"));
});
Deno.test("typed routes, private records and collection failures", async () => {
  const cases = [
    ["article", "/posts/new/"],
    ["project", "/projects/new/"],
    ["page", "/new/"],
    ["experiment", "/lab/new/"],
    ["playbook", "/lab/playbooks/new/"],
  ];
  const inputs = cases.map(([type], i) =>
    json({
      id: type,
      slug: "new",
      type,
      ...(type === "project" ? { lifecycle: "idea" } : {}),
      ...(i < 2
        ? {}
        : { visibility: "private", status: i === 2 ? "archived" : "draft" }),
    }, "content/resources/" + type + ".md")
  );
  const result = await inventory(inputs);
  for (const [type, route] of cases) {
    const entry = result.sources.find((s) => s.kind === type);
    const row = result.routes.find((r) => r.from === route);
    assert(
      entry?.route === route && row &&
        row.to === (entry.visibility === "private" ? null : route),
      route,
    );
  }
  for (
    const fields of [
      { extra: true },
      { related: ["missing"] },
      { publishedAt: "2026-02-30" },
      { visibility: "private" },
      { type: "page", slug: "posts" },
      { type: "page", slug: "assets" },
      { slug: "../bad" },
    ]
  ) await rejects(json(fields));
  await rejects(input("{"));
  await rejects(
    input('{"status":"draft",' + JSON.stringify(metadata).slice(1)),
  );
  await rejects(json(), json({ id: "other" }, "content/other.md"));
  await rejects(json(), json({ slug: "other" }, "content/other.md"));
});

Deno.test("manual production promotion follows recovery and staging checks", () => {
  const yaml = Deno.readTextFileSync(
    ".github/workflows/deploy-production.yaml",
  );
  assert(
    /^"on":\n {2}workflow_dispatch:\n {4}inputs:/m.test(yaml) &&
      !/^ {2}(?:push|pull_request|schedule|workflow_run):|self-hosted|: write|continue-on-error|always\(\).*promote/m
        .test(yaml) &&
      yaml.match(/vercel promote/g)?.length === 1,
    "unexpected production authority",
  );
  let offset = 0;
  for (
    const step of [
      "group: vercel-production",
      "cancel-in-progress: false",
      "environment: production",
      'test "$GITHUB_REF" = "refs/heads/$BRANCH"',
      "/runs/$GITHUB_RUN_ID/approvals",
      "/runs/$PREVIEW/artifacts",
      "scripts/verify_candidate.ts",
      '--production "$PREVIEW"',
      "sha256sum rollback.zip",
      "set -euo pipefail",
      'test "$latest" = "$PREVIEW"',
      'test "$(assigned)" = "$PREVIOUS"',
      '.readyState=="READY"',
      'inspect "$good"',
      'test "$target" = "$good"',
      'probe "$url"',
      'if [[ "$OPERATION" == release ]]',
      "vercel deploy --prebuilt --prod --skip-domain",
      'test "$url" = "$staged"',
      'probe "$url" "$REVISION" --staged "$root"\n          fi\n          fresh',
      'vercel promote "$target"',
      'test "$(assigned)" = "$target"',
      'probe https://dolfo.codes "$REVISION" --public',
      "actions/upload-artifact@",
    ]
  ) {
    offset = yaml.indexOf(step, offset);
    assert(offset >= 0, "missing or misplaced " + step);
    offset += step.length;
  }
});

Deno.test("preview requires manual approval and verified prebuilt output", () => {
  const yaml = Deno.readTextFileSync(".github/workflows/deploy-preview.yaml");
  assert(
    /^"on":\n {2}workflow_dispatch:\n {4}inputs:/m.test(yaml) &&
      !/^ {2}(?:push|pull_request|schedule|workflow_run):|--prod|--target|promote|alias |dolfo\.codes|self-hosted|: write/m
        .test(yaml),
    "unexpected preview trigger or authority",
  );
  let offset = 0;
  for (
    const step of [
      "runs-on: ubuntu-24.04",
      "environment: preview",
      'test "$GITHUB_REF" = "refs/heads/$BRANCH"',
      "/runs/$GITHUB_RUN_ID/approvals",
      '.state == "approved"',
      "vercel@48.10.2",
      "scripts/verify_candidate.ts",
      "secrets.VERCEL_TOKEN",
      "vercel deploy --prebuilt --skip-domain",
      ".target == null",
      "scripts/verify_deployment.ts",
      "--protected-preview",
      "actions/upload-artifact@",
    ]
  ) {
    offset = yaml.indexOf(step, offset);
    assert(offset >= 0, "missing or misplaced " + step);
  }
});

Deno.test("only ready production branch runs may upload a candidate", () => {
  const yaml = Deno.readTextFileSync(".github/workflows/build-release.yaml");
  const [policy, steps] = yaml.split("    steps:\n");
  assert(
    policy === `name: Build release candidate

"on":
  push:
    branches: ["**"]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  candidate:
    if: >-
      vars.OFFLINE_SITE_RUNNER_READY == 'true' &&
      vars.PRODUCTION_BRANCH != '' &&
      github.ref == format('refs/heads/{0}', vars.PRODUCTION_BRANCH) &&
      (github.event_name == 'workflow_dispatch' ||
       (github.event_name == 'push' && !github.event.deleted))
    runs-on: ubuntu-24.04
    timeout-minutes: 20
`,
    "Candidate trigger, permission or runner policy changed",
  );
  assert(
    !/secrets|environment:|continue-on-error|always\(|if:|pull_request/i.test(
      steps,
    ),
    "Unexpected authority or failure override",
  );
  const actions = [...steps.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
  assert(
    actions.join(" ") ===
      "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02",
    "Review action pins",
  );
  const runs = [...steps.matchAll(/run: (.+)/g)].map((m) => m[1]);
  assert(
    runs.length === 2 &&
      runs[0] === 'test "$GITHUB_REF" = "refs/heads/$PRODUCTION_BRANCH"' &&
      runs[1] === 'sh scripts/validate-isolated.sh --candidate "$GITHUB_SHA"' &&
      steps.indexOf(runs[0]) < steps.indexOf(actions[0]) &&
      steps.indexOf(actions[0]) < steps.indexOf(runs[1]) &&
      steps.indexOf(runs[1]) < steps.indexOf(actions[1]),
    "Validate exact revision before upload",
  );
  assert(
    steps.includes(
      "ref: ${{ github.sha }}\n          persist-credentials: false\n          submodules: false",
    ) &&
      steps.endsWith(
        `          name: site-\${{ github.sha }}-\${{ github.run_id }}-\${{ github.run_attempt }}
          path: .build/candidate/
          include-hidden-files: true
          if-no-files-found: error
          overwrite: false
`,
      ),
    "Candidate provenance and immutable upload",
  );
  const pr = Deno.readTextFileSync(".github/workflows/validate-site.yaml");
  assert(
    !/upload-artifact|secrets|environment:|--candidate|write|self-hosted|pull_request_target/i
      .test(pr) &&
      pr.includes("runs-on: ubuntu-24.04\n") &&
      pr.includes("persist-credentials: false") &&
      pr.endsWith("run: sh scripts/validate-isolated.sh\n"),
    "PR validation must remain isolated",
  );
  const isolated = Deno.readTextFileSync("scripts/validate-isolated.sh");
  assert(
    isolated.includes("docker run --rm --network none --cap-drop ALL") &&
      !/token|secret|docker\.sock|--privileged/i.test(isolated),
    "Validation must stay offline and without credentials",
  );
});
