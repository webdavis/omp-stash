import type { DraftRanker } from "./draft-ranker.ts";
import type { Draft } from "../stash/draft.ts";

export class SubsequenceDraftRanker implements DraftRanker {
  rank(drafts: Draft[], query: string): Draft[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return drafts
      .map((draft) => ({ draft, score: scoreOf(draft.text.toLowerCase(), words) }))
      .filter((ranked): ranked is { draft: Draft; score: number } => ranked.score !== undefined)
      .sort((a, b) => a.score - b.score)
      .map((ranked) => ranked.draft);
  }
}

function spanOf(text: string, word: string): number | undefined {
  let from = 0;
  let start = -1;
  for (const letter of word) {
    const at = text.indexOf(letter, from);
    if (at < 0) return undefined;
    if (start < 0) start = at;
    from = at + 1;
  }
  return from - start;
}

function scoreOf(text: string, words: string[]): number | undefined {
  let total = 0;
  for (const word of words) {
    const span = spanOf(text, word);
    if (span === undefined) return undefined;
    total += span;
  }
  return total;
}
