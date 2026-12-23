import { loadCollection } from "../src/content/collection.ts";
import { ensure } from "../src/content/validate.ts";
import { homepageInventory } from "../src/review/inventory.ts";
import { visibilityReview } from "../src/review/visibility.ts";

Deno.test("baseline separates local eligibility from the owner's partial report", async () => {
  const inventory = await homepageInventory(
    loadCollection(),
    new Date("2026-12-23"),
  );
  const review = visibilityReview(inventory, {
    viewedPage: null,
    observedAt: null,
    missingNames: ["Monara", "AI Hub"],
  });
  const local = review.localEligibility;
  ensure(
    local.reviewedAt === "2026-12-23T00:00:00.000Z" &&
      local.eligible.join() === "workchoir" &&
      local.excluded.join() === "monara,ai-hub-house",
    "Unexpected local selection",
  );
  ensure(
    review.needsOwnerCheck && review.ownerObservation.observedAt === null &&
      review.ownerObservation.missingNames?.[1] === "AI Hub" &&
      review.developerReview.requiresSeparateApproval &&
      review.developerReview.revisionStatus === "incomplete" &&
      review.productionStatus === "unresolved",
    "Partial report treated as evidence of publication",
  );
});

Deno.test("zero eligible projects and absent observations leave production unknown", async () => {
  const inventory = await homepageInventory(
    loadCollection().filter((entry) =>
      entry.type === "project" && entry.status === "draft"
    ),
    new Date("2026-12-23"),
  );
  const review = visibilityReview(inventory);
  ensure(
    review.localEligibility.eligible.length === 0 &&
      review.localEligibility.excluded.length === 2 &&
      review.needsOwnerCheck && review.ownerObservation.missingNames === null &&
      review.developerReview.comparison.generatedRoutes === null &&
      review.productionStatus === "unresolved",
    "Inferred an observation from local exclusions",
  );
});

Deno.test("conflicting revisions are flagged and matching versions alone prove no cause", () => {
  const inventory = { reviewedAt: "2026-12-23T00:00:00Z", projects: [] };
  const observation = {
    viewedPage: "/projects/",
    observedAt: "2026-12-22T12:00:00Z",
    missingNames: ["Example"],
  };
  const comparison = {
    sourceRevision: "a",
    eligibilityEvidence: null,
    generatedRevision: "a",
    generatedRoutes: ["/projects/"],
    deployedRevision: "b",
    deploymentEvidence: null,
  };
  const review = visibilityReview(inventory, observation, comparison);
  ensure(
    !review.needsOwnerCheck &&
      review.developerReview.revisionStatus === "conflicting" &&
      review.developerReview.comparison.deployedRevision === "b" &&
      review.productionStatus === "unresolved",
    "Lost version conflict",
  );
  const matching = visibilityReview(inventory, observation, {
    ...comparison,
    deployedRevision: "a",
  });
  ensure(
    matching.developerReview.revisionStatus === "matching" &&
      matching.productionStatus === "unresolved",
    "Revision agreement resolved production without supporting evidence",
  );
});
