import { ensure } from "../src/content/validate.ts";
import { evidenceReview } from "../src/review/evidence.ts";
import { complete, fixture } from "./fixtures/assistance.ts";

const populated = complete();
const empty = { ...populated, articles: [], sources: [], profile: null };
const repair = {
  destination: "Fixture homepage, no navigation",
  expectedBehavior: "Open the panel",
  observedResult: "Panel stayed closed",
  developerAuthorizedOn: "2026-12-22",
  feasibility: "feasible",
  findings: "Fixture fix restored keyboard activation",
  ownerDecision: "repair",
  reviewedOn: "2026-12-23",
} as const;

Deno.test("local disclosure and Case acceptance do not explain or approve an outcome", () => {
  for (const data of [empty, populated]) {
    const accepted = { acceptedCase: true, destination: "/" };
    const review = evidenceReview(data, accepted);
    const html = review.localDisclosure.renderedHtml;
    ensure(
      html.includes(
        '<details><summary id="question">Ask about this evidence',
      ) &&
        html.includes('href="/posts/"') &&
        html.includes(data === empty ? "no cited decision" : 'href="#claim-'),
      "Disclosure content",
    );
    ensure(
      review.needsOwnerCheck && !review.developerReview.authorizedOn &&
        !review.developerReview.findings &&
        !review.developerReview.recommendation &&
        review.outcome === "pending",
      "Unexpected inference",
    );
  }
});

Deno.test("repair requires observations, separate authorization, findings and dated review", () => {
  for (
    const field of [
      "destination",
      "expectedBehavior",
      "observedResult",
    ] as const
  ) {
    const result = evidenceReview(empty, { ...repair, [field]: " " });
    ensure(result.needsOwnerCheck && result.outcome === "pending", field);
  }
  for (
    const missing of [
      { developerAuthorizedOn: undefined },
      { findings: " " },
      { feasibility: undefined },
      { reviewedOn: "2026-02-30" },
      { reviewedOn: "2026-12-21" },
      { ownerDecision: undefined },
    ]
  ) {
    ensure(
      evidenceReview(empty, { ...repair, ...missing }).outcome === "pending",
      "Premature decision",
    );
  }
  ensure(
    evidenceReview(populated, repair).outcome === "repair",
    "Reviewed repair",
  );
});

Deno.test("infeasible repair proposes removal pending explicit matching review", () => {
  const record = {
    ...repair,
    feasibility: "infeasible",
    findings: "Fixture cannot support the intended interaction",
  } as const;
  const proposal = evidenceReview(empty, {
    ...record,
    ownerDecision: undefined,
    reviewedOn: undefined,
  });
  ensure(
    proposal.developerReview.recommendation === "remove" &&
      proposal.outcome === "pending" &&
      evidenceReview(empty, record).outcome === "pending",
    "Removal proposal",
  );
  ensure(
    evidenceReview(empty, { ...record, ownerDecision: "remove" }).outcome ===
      "remove",
    "Reviewed removal",
  );
});

Deno.test("verified article without a decision still displays a fallback", () => {
  const review = evidenceReview(fixture("article-verified"));
  ensure(
    review.localDisclosure.renderedHtml.includes("insufficient") &&
      review.outcome === "pending",
    "Incomplete claims",
  );
});
