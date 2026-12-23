import type {
  EvidenceClaim,
  PublicEvidence,
  ResolvedArticle,
} from "../content/types.ts";
import { escape } from "./html.ts";
import { date } from "./topics.ts";

type Source = PublicEvidence["sources"][number];

function source(evidence: PublicEvidence, id: string) {
  return evidence.sources.find((s) => s.id === id)!;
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
    return `<a href="${escape(s.url + (heading ? locator : ""))}">${
      escape(s.title)
    }</a> · Observed ${date(s.observedAt)} · ${
      heading ? escape(locator) : "“" + escape(locator) + "”"
    }`;
  });
  return `<div id="claim-${
    escape(claim.id)
  }" tabindex="-1" role="group" aria-labelledby="text-${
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

function ApproachIntro(evidence: PublicEvidence, example?: ResolvedArticle) {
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
  <h1 id="approach" tabindex="-1">${
    claims ? "How I approach platform engineering" : "Platform engineering"
  }</h1>
  ${claims}
  ${
    !example && !claims
      ? "<p>Browse the writing index for articles on platform engineering and software delivery.</p>"
      : ""
  }
  <div class="topics">${
    example ? '<a class="primary" href="#example">Explore example ↓</a>' : ""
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
  return `<aside aria-label="Example source"><strong>${label}</strong>
  <p>${escape(s.supportScope)}</p>
  ${
    unavailable
      ? '<a href="/posts/">Browse other writing</a>'
      : `<a href="${escape(s.url)}">Source · ${escape(s.title)}</a>`
  }
  <div>Observed ${date(s.observedAt)}</div></aside>`;
}

function EvidenceCard(article: ResolvedArticle, s: Source) {
  const title = escape(article.title);
  return `<section class="feature"><div>
  <h2 class="eyebrow" id="example" tabindex="-1">Featured example</h2>
  <h3>${
    article.canonicalUrl
      ? `<a href="${escape(article.canonicalUrl)}">${title}</a>`
      : title
  }</h3>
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
  <dl class="decision">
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

function ProfileSummary({ profile }: PublicEvidence) {
  if (!profile) return "";
  return `<h2>About ${escape(profile.displayName)}</h2><p>${
    escape(profile.role)
  }</p>
  ${profile.bio ? `<p>${escape(profile.bio)}</p>` : ""}
  ${profile.reviewedAt ? "Reviewed " + date(profile.reviewedAt) : ""}`;
}

export function approach(evidence: PublicEvidence) {
  const [example] = evidence.articles;
  const related =
    example?.relatedEvidenceIds.map((id) => source(evidence, id)) ?? [];
  const used = new Set(related.map((s) => s.entryId));
  if (example) used.add(example.id);
  const links = related.map((s) =>
    `<li><a href="${escape(s.url)}">${escape(s.title)}</a></li>`
  ).join("");
  return {
    used,
    html: `<div class="journey">${ApproachIntro(evidence, example)}
    ${example ? EvidenceCard(example, source(evidence, example.sourceId)) : ""}
    ${example ? DecisionSummary(evidence, example) : ""}
    ${links ? `<h2>Related writing</h2><ul>${links}</ul>` : ""}
    ${ProfileSummary(evidence)}</div>`,
  };
}
