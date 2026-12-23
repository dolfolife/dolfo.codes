import { ensure } from "../src/content/validate.ts";
import { candidateFiles } from "./verify_deployment.ts";

type Source = {
  head_branch: string;
  head_sha: string;
};
type Run = Source & {
  id: number;
  run_attempt: number;
  path: string;
  event: string;
  status: string;
  conclusion: string;
  repository: { full_name: string };
  head_repository: { full_name: string };
};
type Artifact = {
  id: number;
  name: string;
  expired: boolean;
  digest: string;
  workflow_run: Source & { id: number };
};
type Review = {
  user?: { login: string };
  state: string;
  environments: { name: string }[];
};

export function verifyCandidate(
  selection: {
    repository: string;
    branch: string;
    ref: string;
    revision: string;
    artifactId: string;
    digest: string;
    attempt: string;
  },
  run: Run,
  artifact: Artifact,
  reviews: Review[],
  archiveDigest: string,
) {
  const { repository, branch, revision, digest } = selection;
  ensure(
    selection.attempt === "1" &&
      reviews.some((review) =>
        review.state === "approved" &&
        review.environments.some((env) => env.name === "preview")
      ),
    "A fresh preview approval is required",
  );
  ensure(
    branch && selection.ref === "refs/heads/" + branch &&
      run.head_branch === branch &&
      artifact.workflow_run.head_branch === branch,
    "Unexpected release branch",
  );
  ensure(
    /^[a-f0-9]{40}$/.test(revision) && run.head_sha === revision &&
      artifact.workflow_run.head_sha === revision &&
      run.repository.full_name === repository &&
      run.head_repository.full_name === repository &&
      run.path === ".github/workflows/build-release.yaml" &&
      ["push", "workflow_dispatch"].includes(run.event) &&
      run.status === "completed" && run.conclusion === "success",
    "Untrusted candidate run",
  );
  ensure(
    String(artifact.id) === selection.artifactId &&
      artifact.workflow_run.id === run.id && artifact.expired === false &&
      artifact.name === `site-${revision}-${run.id}-${run.run_attempt}`,
    "Unexpected candidate artifact",
  );
  ensure(
    /^[a-f0-9]{64}$/.test(digest) && artifact.digest === "sha256:" + digest &&
      archiveDigest === digest,
    "Archive digest mismatch",
  );
}

type Release = {
  operation: string;
  owner: string;
  reviews: Review[];
  crawler: string;
  attempt: string;
  head: string;
  dispatch: string;
  revision: string;
  digest: string;
  artifactId: string;
  previous: string;
  rollback: {
    id: string;
    revision: string;
    digest: string;
    artifactId: string;
  };
};

export function verifyRelease(r: Release) {
  ensure(
    r.owner && r.attempt === "1" &&
      r.reviews.some((review) =>
        review.state === "approved" && review.user?.login === r.owner &&
        review.environments.some((env) => env.name === "production")
      ),
    "Missing production owner approval",
  );
  ensure(r.crawler === "approved-omit-robots.txt", "Unresolved crawler policy");
  ensure(
    r.head === r.dispatch && /^[a-f0-9]{40}$/.test(r.head),
    "Stale dispatch",
  );
  const target = r.rollback;
  ensure(
    /^dpl_[A-Za-z0-9]+$/.test(target.id) &&
      /^[a-f0-9]{40}$/.test(target.revision) &&
      /^[a-f0-9]{64}$/.test(target.digest) &&
      /^[1-9][0-9]*$/.test(target.artifactId) &&
      /^dpl_[A-Za-z0-9]+$/.test(r.previous),
    "Missing rollback or current deployment",
  );
  if (r.operation === "rollback") {
    ensure(
      r.revision === target.revision && r.digest === target.digest &&
        r.artifactId === target.artifactId && r.previous !== target.id,
      "Unrecorded rollback",
    );
  } else {
    ensure(
      r.operation === "release" && r.revision === r.head &&
        r.previous === target.id,
      "Stale candidate or unrecorded current deployment",
    );
  }
}

export function verifyPreview(
  candidate: {
    repository: string;
    branch: string;
    revision: string;
    artifactId: string;
    digest: string;
  },
  preview: Run,
  expectedRun: string,
  evidence: Record<string, unknown>,
  deployment: { url: string; deploymentId: string },
  checks: string,
) {
  ensure(
    String(preview.id) === expectedRun && preview.run_attempt === 1 &&
      preview.path === ".github/workflows/deploy-preview.yaml" &&
      preview.event === "workflow_dispatch" && preview.status === "completed" &&
      preview.conclusion === "success" &&
      preview.head_sha === candidate.revision &&
      preview.head_branch === candidate.branch &&
      preview.repository.full_name === candidate.repository &&
      preview.head_repository.full_name === candidate.repository,
    "Missing successful preview run",
  );
  ensure(
    Object.entries(candidate).every(([key, value]) =>
      evidence[key] === value
    ) &&
      /^dpl_[A-Za-z0-9]+$/.test(deployment.deploymentId) &&
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(deployment.url) &&
      checks.trim().split(" ").slice(1, 3).join(" ") ===
        deployment.url + " " + candidate.revision &&
      /^\S+ \S+ \S+ [1-9]\d* hosting checks passed$/.test(checks.trim()),
    "Incomplete or mismatched preview evidence",
  );
}

if (import.meta.main) {
  const [repository, branch, ref, revision, artifactId, digest, attempt] =
    Deno.args;
  const read = (file: string) =>
    JSON.parse(Deno.readTextFileSync(".build/" + file));
  if (Deno.args[7] === "--production") {
    const release: Release = read("release.json");
    verifyRelease(release);
    if (release.operation === "rollback") Deno.exit(0);
  }
  const run: Run = read("run.json");
  const artifact: Artifact = read("artifact.json");
  const bytes = Deno.readFileSync(".build/site.zip");
  verifyCandidate(
    { repository, branch, ref, revision, artifactId, digest, attempt },
    run,
    artifact,
    read("reviews.json"),
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex(),
  );
  const unzip = new Deno.Command("unzip", {
    args: ["-q", ".build/site.zip", "-d", ".build/candidate"],
  }).outputSync();
  ensure(unzip.success, "Cannot extract candidate");
  await candidateFiles(".build/candidate", revision);
  const { clock, publicSha256, outputSha256 } = read(
    "candidate/candidate.json",
  );
  const evidence = {
    repository,
    branch,
    revision,
    artifactId,
    digest,
    run: run.id,
    attempt: run.run_attempt,
    clock,
    publicSha256,
    outputSha256,
  };
  if (Deno.args[7] === "--production") {
    verifyPreview(
      evidence,
      read("preview.json"),
      Deno.args[8],
      read("preview-evidence.json"),
      read("preview-deployment.json"),
      Deno.readTextFileSync(".build/preview-checks.txt"),
    );
  }
  console.log(JSON.stringify(evidence));
}
