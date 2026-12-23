import type { homepageInventory } from "./inventory.ts";

type Inventory = Awaited<ReturnType<typeof homepageInventory>>;

interface OwnerObservation {
  viewedPage: string | null;
  observedAt: string | null;
  missingNames: readonly string[] | null;
}

interface DeveloperComparison {
  sourceRevision: string | null;
  eligibilityEvidence: string | null;
  generatedRevision: string | null;
  generatedRoutes: readonly string[] | null;
  deployedRevision: string | null;
  deploymentEvidence: string | null;
}

// Collect evidence for a separate Case. Even matching revisions cannot
// establish what appeared on the observed page.
export function visibilityReview(
  { reviewedAt, projects }: Pick<Inventory, "reviewedAt" | "projects">,
  ownerObservation: OwnerObservation = {
    viewedPage: null,
    observedAt: null,
    missingNames: null,
  },
  comparison: DeveloperComparison = {
    sourceRevision: null,
    eligibilityEvidence: null,
    generatedRevision: null,
    generatedRoutes: null,
    deployedRevision: null,
    deploymentEvidence: null,
  },
) {
  const { viewedPage, observedAt, missingNames } = ownerObservation;
  const revisions = [
    comparison.sourceRevision,
    comparison.generatedRevision,
    comparison.deployedRevision,
  ].map((value) => value?.trim()).filter(Boolean);

  return {
    localEligibility: {
      reviewedAt,
      eligible: projects.filter((p) => p.eligible).map((p) => p.id),
      excluded: projects.filter((p) => !p.eligible).map((p) => p.id),
    },
    ownerObservation,
    needsOwnerCheck: !viewedPage?.trim() || !observedAt?.trim() ||
      !missingNames?.some((name) => name.trim()),
    developerReview: {
      requiresSeparateApproval: true,
      comparison,
      revisionStatus: new Set(revisions).size > 1
        ? "conflicting"
        : revisions.length === 3
        ? "matching"
        : "incomplete",
    },
    productionStatus: "unresolved",
  };
}
