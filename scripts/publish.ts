import { stripVTControlCharacters } from "node:util";
import { origin } from "../src/content/routes.ts";
import { ensure } from "../src/content/validate.ts";
import { candidateFiles, verifyDeployment } from "./verify_deployment.ts";

type Files = ReadonlyMap<string, Uint8Array>;

export type Host = {
  /** ID of the deployment that serves dolfo.codes. */
  live(): Promise<string>;
  /** Newest commit on the production branch. */
  newest(): Promise<string>;
  /** Uploads the package without assigning the domain. */
  upload(): Promise<{ id: string; url: string }>;
  promote(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  request: (url: string, init: RequestInit) => Promise<Response>;
  wait(): Promise<void>;
  log(message: string): void;
};

const message = (error: unknown) =>
  error instanceof Error ? error.message : "unknown error";

/** Repeats a check, because a switch takes a few seconds to reach every server. */
async function steady(host: Host, check: () => Promise<unknown>) {
  for (let attempt = 1;; attempt++) {
    try {
      await check();
      return;
    } catch (error) {
      if (attempt === 6) throw error;
      await host.wait();
    }
  }
}

function get(host: Host, path: string) {
  return host.request(origin + path, {
    redirect: "manual",
    credentials: "omit",
    signal: AbortSignal.timeout(15000),
  });
}

async function liveRevision(host: Host) {
  const { revision } = await (await get(host, "/revision.json")).json();
  ensure(/^[0-9a-f]{40}$/.test(revision), "No live revision");
  return revision as string;
}

/** Whether the live site already has every page, file, redirect and header. */
async function unchanged(files: Files, host: Host) {
  try {
    for (const [file, expected] of files) {
      if (file === "/404.html") continue;
      const response = await get(host, file.replace(/\/index\.html$/, "/"));
      const actual = new Uint8Array(await response.arrayBuffer());
      if (
        response.status !== 200 || actual.length !== expected.length ||
        !actual.every((byte, i) => byte === expected[i])
      ) return false;
    }
    await verifyDeployment(
      origin,
      await liveRevision(host),
      files,
      host.request,
    );
    return true;
  } catch {
    return false;
  }
}

export async function publish(revision: string, files: Files, host: Host) {
  const superseded = async () => await host.newest() !== revision;
  if (await superseded()) return "superseded";
  const previous = await host.live();
  if (await unchanged(files, host)) return "unchanged";

  const staged = await host.upload();
  ensure(staged.id !== previous, "Upload returned the live deployment");
  await steady(
    host,
    () => verifyDeployment(staged.url, revision, files, host.request),
  );
  host.log("The uploaded version passed its checks");
  if (await superseded()) return "superseded";
  ensure(
    await host.live() === previous,
    "Something else published during this release. Nothing was switched",
  );

  const serves = (id: string) => async () =>
    ensure(await host.live() === id, "dolfo.codes did not switch");
  try {
    // The domain decides whether the switch worked, not the reply to the request.
    await host.promote(staged.id).catch((error) => host.log(message(error)));
    await steady(host, serves(staged.id));
    await steady(
      host,
      () => verifyDeployment(origin, revision, files, host.request),
    );
    return "published";
  } catch (error) {
    const reason = message(error);
    try {
      if (await host.live() === staged.id) await host.restore(previous);
      await steady(host, serves(previous));
    } catch (failure) {
      throw Error(
        `${reason}. Could not confirm the previous version is back (${
          message(failure)
        }). Restore it in Vercel now`,
      );
    }
    throw Error(`${reason}. The previous version is live`);
  }
}

/** Vercel's own error lines, without addresses or private values. */
export function uploadProblem(stderr: string, hidden: string[]) {
  let text = stripVTControlCharacters(stderr);
  for (const value of hidden) text = text.replaceAll(value, "[hidden]");
  return text.replace(/https?:\/\/\S+/g, "[address]").split("\n")
    .map((line) => line.trim()).filter((line) => /^error/i.test(line))
    .join(" ").slice(0, 500) || "no reason given";
}

/** Talks to Vercel and GitHub. Messages never include addresses or credentials. */
function connect(site: string): Host {
  const env = (name: string) => {
    const value = Deno.env.get(name);
    ensure(value, "Missing " + name);
    return value;
  };
  const token = env("VERCEL_TOKEN");
  const team = env("VERCEL_ORG_ID");
  const project = env("VERCEL_PROJECT_ID");
  const repository = env("GITHUB_REPOSITORY");
  const branch = env("PRODUCTION_BRANCH");
  const github = env("GH_TOKEN");
  ensure(
    /^team_\w+$/.test(team) && /^prj_\w+$/.test(project),
    "Unexpected Vercel team or project",
  );
  async function vercel(name: string, path: string, method = "GET") {
    const response = await fetch(
      `https://api.vercel.com${path}?teamId=${team}`,
      {
        method,
        headers: { Authorization: "Bearer " + token },
        signal: AbortSignal.timeout(30000),
      },
    ).catch(() => {
      throw Error(name + ": Vercel did not answer");
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw Error(`${name}: Vercel answered ${response.status}`);
    }
    return response;
  }
  return {
    async live() {
      const alias = await (await vercel(
        "Look up the live version",
        "/v4/aliases/" + new URL(origin).hostname,
      )).json();
      ensure(/^dpl_\w+$/.test(alias.deploymentId), "No live version");
      return alias.deploymentId;
    },
    async newest() {
      const response = await fetch(
        `https://api.github.com/repos/${repository}/commits/${branch}`,
        {
          headers: {
            Accept: "application/vnd.github.sha",
            Authorization: "Bearer " + github,
          },
          signal: AbortSignal.timeout(30000),
        },
      );
      const sha = await response.text();
      ensure(
        response.ok && /^[0-9a-f]{40}$/.test(sha),
        "Cannot read the branch",
      );
      return sha;
    },
    async upload() {
      const { success, stdout, stderr } = await new Deno.Command("vercel", {
        args: [
          "deploy",
          "--prebuilt",
          "--prod",
          "--skip-domain",
          "--yes",
        ],
        cwd: site,
      }).output();
      const [url] = new TextDecoder().decode(stdout).match(
        /https:\/\/[a-z0-9-]+\.vercel\.app\b/,
      ) ?? [];
      if (!success || !url) {
        const reason = uploadProblem(
          new TextDecoder().decode(stderr),
          [token, team, project],
        );
        throw Error("Vercel refused the upload: " + reason);
      }
      const found = await (await vercel(
        "Look up the upload",
        "/v13/deployments/" + new URL(url).hostname,
      )).json();
      ensure(
        /^dpl_\w+$/.test(found.id) && found.projectId === project &&
          found.target === "production" && found.readyState === "READY",
        "Unexpected upload",
      );
      return { id: found.id, url };
    },
    async promote(id) {
      const path = `/v10/projects/${project}/promote/${id}`;
      await (await vercel("Switch dolfo.codes", path, "POST")).body?.cancel();
    },
    async restore(id) {
      const path = `/v1/projects/${project}/rollback/${id}`;
      await (await vercel("Switch back", path, "POST")).body?.cancel();
    },
    request: fetch,
    wait: () => new Promise((resolve) => setTimeout(resolve, 10000)),
    log: console.log,
  };
}

if (import.meta.main) {
  const [revision, site] = Deno.args;
  try {
    ensure(
      Deno.args.length === 2,
      "Usage: publish.ts <full-sha> <package-directory>",
    );
    const files = await candidateFiles(".build/candidate", revision);
    const result = await publish(revision, files, connect(site));
    console.log(
      {
        published: `dolfo.codes now serves ${revision}`,
        unchanged: "The site did not change, so nothing was published",
        superseded: "A newer merge will be published instead",
      }[result],
    );
  } catch (error) {
    console.error("::error::" + message(error));
    Deno.exitCode = 1;
  }
}
