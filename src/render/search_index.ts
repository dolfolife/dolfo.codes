import type { Entry } from "../content/types.ts";

export function searchRecord(entry: Entry, content: string) {
  return {
    title: entry.title,
    permalink: entry.canonical,
    summary: entry.summary || content.slice(0, 180),
    content,
  };
}
