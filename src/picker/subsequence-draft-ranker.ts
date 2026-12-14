import type { DraftRanker, Ranked } from "./draft-ranker.ts";
import type { Draft } from "../draft/draft.ts";
import { folderNameOf } from "../draft/folder-name.ts";

type Match = { span: number; hits: number[] };
type Scored = Ranked & { score: number; fieldWords: number };

export class SubsequenceDraftRanker implements DraftRanker {
  rank(drafts: Draft[], query: string): Ranked[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return drafts
      .map((draft) => scoredOf(draft, words))
      .filter((scored): scored is Scored => scored !== undefined)
      .sort((a, b) => Number(a.fieldWords > 0) - Number(b.fieldWords > 0) || a.score - b.score)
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

function fieldsOf(draft: Draft): string[] {
  const { project, path } = draft.origin;
  return [project?.name, project?.branch, path === undefined ? undefined : folderNameOf(path)].filter(
    (field): field is string => field !== undefined,
  );
}

function fieldSpanOf(draft: Draft, word: string): number | undefined {
  const spans = fieldsOf(draft).flatMap((field) => matchOf(field, word)?.span ?? []);
  return spans.length === 0 ? undefined : Math.min(...spans);
}

function scoredOf(draft: Draft, words: string[]): Scored | undefined {
  let textScore = 0;
  let fieldScore = 0;
  let fieldWords = 0;
  const hits = new Set<number>();
  for (const word of words) {
    const match = matchOf(draft.text, word);
    const fieldSpan = fieldSpanOf(draft, word);
    if (match === undefined && fieldSpan === undefined) return undefined;
    if (match === undefined) fieldWords++;
    for (const hit of match?.hits ?? []) hits.add(hit);
    textScore += match?.span ?? 0;
    fieldScore += Math.min(match?.span ?? Infinity, fieldSpan ?? Infinity);
  }
  const score = fieldWords === 0 ? textScore : fieldScore + fieldWords;
  return { draft, score, fieldWords, hits: [...hits].sort((a, b) => a - b) };
}
