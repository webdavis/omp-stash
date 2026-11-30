import type { DraftRanker } from "./draft-ranker.ts";
import type { Draft } from "./draft.ts";

export class SubsequenceDraftRanker implements DraftRanker {
  rank(drafts: Draft[], query: string): Draft[] {
    return drafts.filter((draft) => inOrder(draft.text.toLowerCase(), query.toLowerCase()));
  }
}

function inOrder(text: string, word: string): boolean {
  let from = 0;
  for (const letter of word) {
    const at = text.indexOf(letter, from);
    if (at < 0) return false;
    from = at + 1;
  }
  return true;
}
