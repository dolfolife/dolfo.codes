import { citedAnswer, question } from "../assistance/answer.ts";
import type { PublicEvidence } from "../content/types.ts";
import { escape } from "./html.ts";

export function EvidenceQuestion(evidence: PublicEvidence) {
  const { articles: [article], profile, revision } = evidence;
  let fallback = "There is no cited decision here to support an answer.";
  if (article) {
    const title = escape(article.title);
    if (article.verification === "unavailable") {
      fallback =
        `The original article “${title}” is unavailable. Its decision cannot be verified here.`;
    } else if (article.verification === "index-only") {
      fallback = `The <a href="#source-${
        escape(article.sourceId)
      }">index</a> lists “${title}”. The listing alone cannot establish a decision or its trade-offs.`;
    } else {
      const approach = profile?.approachClaims.find((c) =>
        c.sourceIds.includes(article.sourceId)
      );
      const claims = [
        approach,
        article.decision,
        ...(article.benefit && article.cost
          ? [article.benefit, article.cost]
          : article.alternatives.slice(0, 1)),
      ];
      const answer = citedAnswer(evidence, {
        revision,
        claimIds: claims.map((c) => c?.id ?? ""),
      });
      if (answer) return disclosure(answer);
      fallback =
        `The evidence here is insufficient to explain the approach and its trade-offs. See the <a href="#decision">decision record</a> for <a href="${
          escape(article.canonicalUrl!)
        }">${title}</a>.`;
    }
  }
  return disclosure(`<p>${fallback}</p>`);
}

function disclosure(body: string) {
  return `<details><summary id="question">Ask about this evidence</summary>
  <div role="region" aria-labelledby="question">
  <p><strong>${question}</strong></p>${body}
  <a href="/posts/">Browse writing</a>
  </div></details>`;
}
