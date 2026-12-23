import type {
  EvidenceClaim,
  PublicEvidence,
  ResolvedArticle,
} from "../content/types.ts";
import { EvidenceQuestion } from "./evidence_question.ts";
import { escape } from "./html.ts";
import { date } from "./topics.ts";

type Source = PublicEvidence["sources"][number];

function source(evidence: PublicEvidence, id: string) {
  return evidence.sources.find((s) => s.id === id)!;
}

export function featuredClaims(
  { profile, articles: [article] }: PublicEvidence,
) {
  return [
    ...profile?.approachClaims ?? [],
    ...article
      ? [
        article.situation,
        article.decision,
        ...article.alternatives,
        article.benefit,
        article.cost,
        article.outcome.claim,
      ]
      : [],
  ].filter((claim): claim is EvidenceClaim => claim !== null);
}

function citedClaim(
  evidence: PublicEvidence,
  claim: EvidenceClaim,
  intro = false,
) {
  const citations = claim.sourceIds.map((id) => {
    const s = source(evidence, id);
    const locator = claim.supportLocator;
    const heading = locator.startsWith("#");
    return `<a data-source="${escape(id)}" href="${
      escape(s.url + (heading ? locator : ""))
    }">${escape(s.title)}</a> · ${sourceLink(id)} · Observed ${
      date(s.observedAt)
    } · ${heading ? escape(locator) : "“" + escape(locator) + "”"}`;
  });
  return `<div id="claim-${
    escape(claim.id)
  }" tabindex="-1" role="group" data-attribution="${claim.attribution}" data-status="${claim.status}" aria-labelledby="text-${
    escape(claim.id)
  }"><p id="text-${escape(claim.id)}"${intro ? ' class="lead"' : ""}>${
    escape(claim.text)
  }</p>
    ${
    claim.attribution === "author-assertion"
      ? "Author’s account"
      : "Editorial interpretation"
  } · ${citations.join(" · ")}</div>`;
}

function ApproachIntro(
  evidence: PublicEvidence,
  example?: ResolvedArticle,
  exampleFirst = false,
) {
  const heading = exampleFirst ? "h2" : "h1";
  const { profile } = evidence;
  const claims =
    profile?.approachClaims.map((claim) => citedClaim(evidence, claim, true))
      .join("") ?? "";
  // This illustration describes one specific incident, never a generic workflow.
  const handoff = example?.verification === "article-verified" &&
    example.id === "docker-sandboxes" &&
    example.summary?.includes(
      "social drafts for an article nobody had been assigned to write",
    );
  return `<div class="intro"><div>
  ${
    profile
      ? `<p class="eyebrow">${escape(profile.displayName)} / ${
        escape(profile.role)
      }</p>`
      : ""
  }
  <${heading} id="approach" tabindex="-1">${
    claims ? "How I approach platform engineering" : "Platform engineering"
  }</${heading}>
  ${claims}
  ${
    !example && !claims
      ? "<p>Browse the writing index for articles on platform engineering and software delivery.</p>"
      : ""
  }
  <div class="topics">${
    example
      ? `<a class="primary" href="#example">Explore example ${
        exampleFirst ? "↑" : "↓"
      }</a>`
      : ""
  }
  <a href="/posts/">Browse writing</a></div></div>
  ${
    handoff
      ? '<div class="handoff" aria-hidden="true"><b>Research</b>↘<strong>Article owner<br>Unassigned</strong>↘<b>Social drafts</b></div>'
      : ""
  }
  </div>`;
}

function SourceNote(article: ResolvedArticle, s: Source) {
  const unavailable = article.verification === "unavailable";
  const label = unavailable
    ? "Original unavailable"
    : article.verification === "index-only"
    ? "Index only"
    : "Original article";
  return `<aside aria-label="Example source" data-source="${
    escape(s.id)
  }"><strong>${label}</strong>
  <p>${escape(s.supportScope)}</p>
  ${
    unavailable
      ? '<a href="/posts/">Browse other writing</a>'
      : `<a href="${escape(s.url)}">Source · ${escape(s.title)}</a>`
  }
  <div>Observed ${date(s.observedAt)} · ${sourceLink(s.id)}</div></aside>`;
}

function EvidenceCard(
  article: ResolvedArticle,
  s: Source,
  exampleFirst = false,
) {
  const label = exampleFirst ? "p" : "h2";
  const heading = exampleFirst ? "h1" : "h3";
  const title = escape(article.title);
  return `<section class="feature"><div>
  <${label} class="eyebrow" id="example" tabindex="-1">Featured example</${label}>
  <${heading}>${
    article.canonicalUrl
      ? `<a href="${escape(article.canonicalUrl)}">${title}</a>`
      : title
  }</${heading}>
  ${article.publishedAt ? "Published " + date(article.publishedAt) : ""}
  ${article.modifiedAt ? " Updated " + date(article.modifiedAt) : ""}
  ${article.summary ? `<p>${escape(article.summary)}</p>` : ""}
  ${
    article.verification === "index-only"
      ? `<a href="${escape(s.url)}">Find this title in the posts index</a>`
      : ""
  }
  <div><a href="#decision">View decision record ↓</a></div>
  </div>${SourceNote(article, s)}</section>`;
}

function DecisionSummary(evidence: PublicEvidence, article: ResolvedArticle) {
  const {
    situation,
    decision,
    alternatives,
    benefit,
    cost,
    outcome,
    canonicalUrl,
  } = article;
  function row(label: string, claims: EvidenceClaim[], missing = "Unknown") {
    return `<div><dt><strong>${label}</strong></dt><dd>${
      claims.map((claim) => citedClaim(evidence, claim)).join("") || missing
    }</dd></div>`;
  }
  return `<section>
  <h2 id="decision" tabindex="-1">Decision record</h2>
  <dl class="decision" data-outcome="${outcome.status}">
  ${row("Situation", situation ? [situation] : [])}
  ${row("Choice", decision ? [decision] : [])}
  ${row("Alternatives", alternatives)}
  ${row("Benefit", benefit ? [benefit] : [])}
  ${row("Cost", cost ? [cost] : [])}
  ${
    row(
      "Outcome",
      outcome.claim ? [outcome.claim] : [],
      outcome.status === "not-reported"
        ? "Not reported in the original article"
        : "Unknown",
    )
  }
  </dl>
  ${
    canonicalUrl
      ? `<a href="${escape(canonicalUrl)}">Read the original article · ${
        escape(article.title)
      }</a>`
      : ""
  }
  <div class="topics"><a href="#approach">Back to approach</a>
  <a href="/posts/">Browse writing</a></div>
  </section>`;
}

function ProfileSummary({ profile, revision }: PublicEvidence) {
  if (!profile) return "";
  return `<section id="profile-${escape(profile.id)}" tabindex="-1"><h2>About ${
    escape(profile.displayName)
  }</h2><p>${escape(profile.role)}</p>
  ${profile.bio ? `<p>${escape(profile.bio)}</p>` : ""}
  ${profile.reviewedAt ? "Reviewed " + date(profile.reviewedAt) : ""}
  <p>Evidence revision <code>${escape(revision)}</code> · Profile sources ${
    profile.evidenceIds.map(sourceLink).join(", ")
  }</p></section>`;
}

function sourceLink(id: string) {
  return `<a href="#source-${escape(id)}">${escape(id)}</a>`;
}

// Only include sources referenced by this page's profile and featured example.
function references(evidence: PublicEvidence, example?: ResolvedArticle) {
  const ids = new Set([
    ...evidence.profile?.evidenceIds ?? [],
    ...example ? [example.sourceId, ...example.relatedEvidenceIds] : [],
    ...featuredClaims(evidence).flatMap((c) => c.sourceIds),
  ]);
  if (!ids.size) return "";
  return `<h2>Sources</h2><ul>${
    [...ids].map((id) => {
      const s = source(evidence, id);
      const title = s.verification === "unavailable"
        ? escape(s.title)
        : `<a href="${escape(s.url)}">${escape(s.title)}</a>`;
      return `<li id="source-${
        escape(id)
      }" tabindex="-1" data-kind="${s.kind}" data-verification="${s.verification}"${
        s.entryId ? ` data-entry="${escape(s.entryId)}"` : ""
      }>
      <code>${escape(id)}</code> · ${title} · ${
        s.verification.replaceAll("-", " ")
      } · Observed ${date(s.observedAt)}
      <p>${escape(s.supportScope)}</p></li>`;
    }).join("")
  }</ul>`;
}

export function approach(
  evidence: PublicEvidence,
  order: "approach" | "example" = "approach",
) {
  const [example] = evidence.articles;
  const first = order === "example" && !!example;
  const intro = ApproachIntro(evidence, example, first);
  const related =
    example?.relatedEvidenceIds.map((id) => source(evidence, id)) ?? [];
  const used = new Set(related.map((s) => s.entryId));
  if (example) used.add(example.id);
  const links = related.map((s) =>
    `<li><a data-source="${escape(s.id)}" href="${escape(s.url)}">${
      escape(s.title)
    }</a></li>`
  ).join("");
  return {
    used,
    html: `<div class="journey"${
      evidence.profile ? ` data-revision="${escape(evidence.revision)}"` : ""
    }>${first ? "" : intro}
    ${
      example
        ? `<article id="article-${escape(example.id)}" data-author="${
          escape(example.authorId)
        }" data-verification="${example.verification}">
      ${EvidenceCard(example, source(evidence, example.sourceId), first)}${
          first ? intro : ""
        }
      ${DecisionSummary(evidence, example)}`
        : ""
    }
    ${EvidenceQuestion(evidence)}
    ${links ? `<h2>Related writing</h2><ul>${links}</ul>` : ""}
    ${example ? "</article>" : ""}
    ${ProfileSummary(evidence)}${references(evidence, example)}</div>`,
  };
}
