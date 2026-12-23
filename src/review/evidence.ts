import type { PublicEvidence } from "../content/types.ts";
import { instant } from "../content/validate.ts";
import { EvidenceQuestion } from "../render/evidence_question.ts";

export function decisionDate(value?: string | null): value is string {
  if (!value || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  try {
    instant(value);
    return true;
  } catch {
    return false;
  }
}

interface EvidenceRecord {
  destination: string;
  expectedBehavior: string;
  observedResult: string;
  developerAuthorizedOn: string;
  feasibility: "feasible" | "infeasible";
  findings: string;
  ownerDecision: "repair" | "remove";
  reviewedOn: string;
}

export function evidenceReview(
  evidence: PublicEvidence,
  record: Partial<EvidenceRecord> = {},
) {
  const ownerObservation = {
    destination: record.destination ?? null,
    expectedBehavior: record.expectedBehavior ?? null,
    observedResult: record.observedResult ?? null,
  };
  const needsOwnerCheck = !Object.values(ownerObservation).every((s) =>
    s?.trim()
  );
  const { developerAuthorizedOn, reviewedOn } = record;
  const authorized = decisionDate(developerAuthorizedOn);
  const assessed = !needsOwnerCheck && authorized && record.findings?.trim();
  const recommendation = !assessed
    ? null
    : record.feasibility === "feasible"
    ? "repair"
    : record.feasibility === "infeasible"
    ? "remove"
    : null;
  const reviewed = recommendation && recommendation === record.ownerDecision &&
    authorized && decisionDate(reviewedOn) &&
    reviewedOn >= developerAuthorizedOn;

  return {
    localDisclosure: {
      location: "/#question",
      interaction: "Expand or collapse Ask about this evidence in place",
      revision: evidence.revision,
      articleCount: evidence.articles.length,
      renderedHtml: EvidenceQuestion(evidence),
    },
    ownerObservation,
    needsOwnerCheck,
    developerReview: {
      requiresSeparateApproval: true,
      authorizedOn: record.developerAuthorizedOn ?? null,
      feasibility: record.feasibility ?? null,
      findings: record.findings ?? null,
      recommendation,
    },
    ownerDecision: record.ownerDecision ?? null,
    reviewedOn: record.reviewedOn ?? null,
    outcome: reviewed ? recommendation : "pending",
  };
}
