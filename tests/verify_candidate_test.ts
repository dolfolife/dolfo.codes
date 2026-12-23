import { verifyCandidate } from "../scripts/verify_candidate.ts";
import { verifyProtectedPreview } from "../scripts/verify_deployment.ts";
import { ensure } from "../src/content/validate.ts";

const revision = "a".repeat(40);
const digest = "b".repeat(64);
const repository = { full_name: "owner/site" };
const source = { head_branch: "main", head_sha: revision, id: 21 };
const selection = {
  repository: repository.full_name,
  branch: "main",
  ref: "refs/heads/main",
  revision,
  artifactId: "45",
  digest,
  attempt: "1",
};
const run = {
  ...source,
  repository,
  head_repository: repository,
  run_attempt: 2,
  path: ".github/workflows/build-release.yaml",
  event: "push",
  status: "completed",
  conclusion: "success",
};
const artifact = {
  id: 45,
  name: `site-${revision}-21-2`,
  expired: false,
  workflow_run: source,
  digest: "sha256:" + digest,
};
const reviews = [{ state: "approved", environments: [{ name: "preview" }] }];

function rejects(check: () => void) {
  try {
    check();
  } catch {
    return;
  }
  throw Error("Unexpected candidate acceptance");
}

Deno.test("only successful same-repository release runs on the approved branch qualify", () => {
  const check = (change: Partial<typeof run>) =>
    verifyCandidate(
      selection,
      { ...run, ...change },
      artifact,
      reviews,
      digest,
    );
  check({});
  check({ event: "workflow_dispatch" });
  for (
    const change of [
      { event: "pull_request" },
      { path: ".github/workflows/validate-site.yaml" },
      { head_repository: { full_name: "fork/site" } },
      { repository: { full_name: "other/site" } },
      { head_sha: "c".repeat(40) },
      { head_branch: "Main" },
      { status: "queued" },
      { conclusion: "failure" },
      { run_attempt: 3 },
      { id: 22 },
    ]
  ) rejects(() => check(change));
});

Deno.test("selection binds approval, immutable artifact and downloaded archive", () => {
  for (
    const change of [
      { attempt: "2" },
      { branch: "" },
      { ref: "refs/tags/main" },
      { artifactId: "46" },
      { digest: "c".repeat(64) },
    ]
  ) {
    rejects(() =>
      verifyCandidate(
        { ...selection, ...change },
        run,
        artifact,
        reviews,
        digest,
      )
    );
  }
  for (
    const change of [{ expired: true }, { name: "review" }, { digest: "" }, {
      workflow_run: { ...source, id: 22 },
    }]
  ) {
    rejects(() =>
      verifyCandidate(
        selection,
        run,
        { ...artifact, ...change },
        reviews,
        digest,
      )
    );
  }
  for (
    const approval of [[], [{
      state: "rejected",
      environments: [{ name: "preview" }],
    }], [{ state: "approved", environments: [{ name: "production" }] }]]
  ) {
    rejects(() => verifyCandidate(selection, run, artifact, approval, digest));
  }
  rejects(() =>
    verifyCandidate(selection, run, artifact, reviews, "f".repeat(64))
  );
});

Deno.test("preview probes require protection before sending a bypass header", async () => {
  for (const status of [200, 401]) {
    let calls = 0;
    try {
      await verifyProtectedPreview(
        "https://site.vercel.app",
        revision,
        new Map(),
        "test",
        (_, init) => {
          calls++;
          ensure(
            init.redirect === "manual" &&
              new Headers(init.headers).get("x-vercel-protection-bypass") ===
                (calls === 1 ? null : "test"),
            "unsafe probe",
          );
          return Promise.resolve(new Response(null, { status }));
        },
      );
    } catch (error) {
      ensure(
        error instanceof Error &&
          error.message.includes(
            status === 200 ? "protection not confirmed" : "expected HTTP 200",
          ),
        "unexpected failure",
      );
    }
    ensure(calls === (status === 200 ? 1 : 2), "unexpected requests");
  }
});
