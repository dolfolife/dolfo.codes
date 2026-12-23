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
type Review = { state: string; environments: { name: string }[] };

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

if (import.meta.main) {
  const [repository, branch, ref, revision, artifactId, digest, attempt] =
    Deno.args;
  const read = (file: string) =>
    JSON.parse(Deno.readTextFileSync(".build/" + file));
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
  console.log(JSON.stringify({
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
  }));
}
