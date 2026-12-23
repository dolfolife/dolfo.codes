import { selectPublic } from "../content/eligibility.ts";
import type { Entry } from "../content/types.ts";

function utcDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function writingWindow(clock: Date) {
  const start = new Date(clock);
  // Day zero of the following month gives the target month's last day.
  start.setUTCMonth(clock.getUTCMonth() - 5, 0);
  start.setUTCDate(Math.min(clock.getUTCDate(), start.getUTCDate()));
  return { start: utcDay(start), end: utcDay(clock) };
}

const projectOrder = ["workchoir", "monara", "ai-hub-house"];

export async function homepageInventory(
  entries: readonly Entry[],
  clock: Date,
) {
  const { records } = await selectPublic(entries, clock);
  const eligible = new Set(records.map((entry) => entry.id));
  const window = writingWindow(clock);

  function describe(entry: Entry) {
    const { id, title, status, visibility, publishedAt, summary } = entry;
    return {
      id,
      title,
      status,
      visibility,
      eligible: eligible.has(id),
      publishedAt: publishedAt ?? null,
      summary: summary ?? null,
      missingDate: !publishedAt,
      missingSummary: !summary,
    };
  }

  const projects = entries.filter((entry) => entry.type === "project")
    .map((entry) => ({
      ...describe(entry),
      needsClassification: !projectOrder.includes(entry.id),
    }))
    .sort((a, b) =>
      Number(a.needsClassification) - Number(b.needsClassification) ||
      projectOrder.indexOf(a.id) - projectOrder.indexOf(b.id)
    );

  const articles = records.filter((entry) => entry.type === "article");
  const cutoff = Date.parse(window.start);
  // Public selection already excludes timestamps after the exact review instant.
  const recent = articles.filter((entry) =>
    Date.parse(entry.publishedAt!) >= cutoff
  );
  const older = articles.filter((entry) =>
    Date.parse(entry.publishedAt!) < cutoff
  );
  const ineligible = entries.filter((entry) =>
    entry.type === "article" && !eligible.has(entry.id)
  );
  return {
    privateReview: true,
    reviewedAt: clock.toISOString(),
    window,
    projects,
    articles: {
      recent: recent.map(describe),
      older: older.map(describe),
      ineligible: ineligible.map(describe),
    },
  };
}
