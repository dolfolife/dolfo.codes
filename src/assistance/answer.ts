import type { EvidenceClaim, PublicEvidence } from "../content/types.ts";
import { escape } from "../render/html.ts";

export const question = "How does Rodolfo approach platform engineering?";

// The adapter can select visible claims, never supply prose, markup or URLs.
export type Selection = { revision: string; claimIds: string[] };

export function citedAnswer(evidence: PublicEvidence, selection: Selection) {
  const { revision, profile, articles: [article], sources } = evidence;
  if (
    !profile || profile.revision !== revision ||
    article?.revision !== revision ||
    article.verification !== "article-verified" || !article.canonicalUrl ||
    selection.revision !== revision || !Array.isArray(selection.claimIds)
  ) return null;

  const approach = profile.approachClaims.find((c) =>
    c.id === selection.claimIds[0] && c.sourceIds.includes(article.sourceId)
  );
  const alternative = article.alternatives.find((c) =>
    c.id === selection.claimIds[2]
  );
  if (!approach || !article.decision) return null;
  const rows: [string, EvidenceClaim][] = [
    ["Approach", approach],
    ["Decision", article.decision],
  ];
  if (alternative) rows.push(["Alternative", alternative]);
  else if (article.benefit && article.cost) {
    rows.push(["Benefit", article.benefit], ["Cost", article.cost]);
  } else return null;

  if (selection.claimIds.length !== rows.length) return null;
  const paragraphs = [];
  for (const [i, [label, claim]] of rows.entries()) {
    if (
      claim.id !== selection.claimIds[i] || claim.revision !== revision ||
      claim.status !== "verified-from-source" || !claim.supportLocator.trim() ||
      !claim.sourceIds.includes(article.sourceId)
    ) return null;
    const citations = [];
    for (const id of claim.sourceIds) {
      const source = sources.find((s) => s.id === id);
      if (
        source?.revision !== revision || source.kind !== "original-article" ||
        source.verification !== "article-text-checked" ||
        (id === article.sourceId && (source.url !== article.canonicalUrl ||
          source.entryId !== article.id))
      ) return null;
      const locator = claim.supportLocator;
      const href = source.url + (locator.startsWith("#") ? locator : "");
      citations.push(
        `<a data-source="${escape(id)}" href="${escape(href)}">${
          escape(source.title)
        }</a> · ${escape(locator)}`,
      );
    }
    const attribution = claim.attribution === "author-assertion"
      ? "Author’s account"
      : "Editorial interpretation";
    paragraphs.push(
      `<p><a href="#claim-${
        escape(claim.id)
      }">${label}</a> (${attribution}) · ${escape(claim.text)} ${
        citations.join(" · ")
      }</p>`,
    );
  }
  return paragraphs.join("");
}
