import type { Entry } from "../content/types.ts";
import { words } from "../../assets/search.js";

export function searchRecord(entry: Entry, content: string) {
  const summary = entry.summary || content.slice(0, 180);
  // Each term contributes only its strongest field, regardless of repetition.
  const terms: Record<string, number> = Object.create(null);
  for (const word of words(content)) terms[word] = 1;
  for (const word of words(summary)) terms[word] = 4;
  for (const word of words(entry.title)) terms[word] = 8;
  return {
    title: entry.title,
    permalink: entry.canonical,
    summary,
    content,
    type: entry.type,
    topics: entry.topics,
    language: entry.language,
    terms,
  };
}
