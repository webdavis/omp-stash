import type { DraftRanker, Ranked } from "./draft-ranker.ts";
import type { Draft } from "../draft/draft.ts";

type Match = { span: number; hits: number[] };
type Scored = Ranked & { score: number };

export class SubsequenceDraftRanker implements DraftRanker {
  rank(drafts: Draft[], query: string): Ranked[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return drafts
      .map((draft) => scoredOf(draft, words))
      .filter((scored): scored is Scored => scored !== undefined)
      .sort((a, b) => a.score - b.score)
      .map(({ draft, hits }) => ({ draft, hits }));
  }
}

function matchOf(text: string, word: string): Match | undefined {
  const hits: number[] = [];
  let at = 0;
  for (const letter of word) {
    while (at < text.length && text[at].toLowerCase() !== letter) at++;
    if (at === text.length) return undefined;
    hits.push(at++);
  }
  return { span: at - hits[0], hits };
}

function scoredOf(draft: Draft, words: string[]): Scored | undefined {
  let score = 0;
  const hits = new Set<number>();
  for (const word of words) {
    const match = matchOf(draft.text, word);
    if (match === undefined) return undefined;
    score += match.span;
    for (const hit of match.hits) hits.add(hit);
  }
  return { draft, score, hits: [...hits].sort((a, b) => a - b) };
}
