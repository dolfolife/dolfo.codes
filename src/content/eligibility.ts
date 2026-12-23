import { checkCollection } from "./collection.ts";
import { draftAssets, publicAssets } from "./assets.ts";
import { ensure, instant } from "./validate.ts";
import { type Entry, groups } from "./types.ts";

export async function selectPublic(entries: readonly Entry[], clock: Date) {
  const now = clock.getTime();
  ensure(Number.isFinite(now), "Invalid build clock");
  checkCollection(entries);
  for (const e of entries) {
    ensure(
      e.type !== "article" || e.status !== "published" || e.group,
      `Article ${e.id} is published without a group. Set "group" to ` +
        Object.keys(groups).map((id) => `"${id}"`).join(" or "),
    );
  }
  const time = (e: Entry) => e.publishedAt ? instant(e.publishedAt) : -Infinity;
  const records = entries.filter((e) =>
    e.status === "published" && e.visibility === "public" && time(e) <= now &&
    (!e.updatedAt || instant(e.updatedAt) <= now) &&
    (!e.expiresAt || now < instant(e.expiresAt))
  )
    .sort((a, b) => time(b) - time(a) || (a.id < b.id ? -1 : 1));
  checkCollection(records);
  return {
    mode: "public" as const,
    records,
    assets: await publicAssets(records),
  };
}
export function selectDraft(entries: readonly Entry[], id: string) {
  const draft = entries.find((e) =>
    e.id === id && e.status === "draft" && e.visibility === "private"
  );
  ensure(draft, "Expected a private draft");
  return { mode: "local-draft" as const, draft };
}

export async function selectPreview(
  entries: readonly Entry[],
  clock: Date,
  id: string,
) {
  const { draft } = selectDraft(entries, id);
  const published = await selectPublic(entries, clock);
  const records = [draft, ...published.records];
  checkCollection(records);
  const media = await draftAssets(draft, records, published.assets);
  return { draft, records, media, published };
}
