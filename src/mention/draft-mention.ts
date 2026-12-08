import type { Ranked } from "../picker/draft-ranker.ts";
import { relativeAgeOf } from "../picker/relative-age.ts";
import type { TextCutter } from "../picker/text-cutter.ts";
import { projectContextOf } from "../place/project-context.ts";

const MENTION = /(?:^|\s)(@st:(\S*))$/;
const LABEL_CELLS = 70;

export type Mention = { prefix: string; query: string };
export type MentionRow = { value: string; label: string; description: string };

export function mentionAt(line: string, col: number): Mention | undefined {
  const match = MENTION.exec(line.slice(0, col));
  return match ? { prefix: match[1]!, query: match[2]! } : undefined;
}

export function mentionRowsOf(
  ranked: readonly Ranked[],
  now: Date,
  home: string | undefined,
  cutter: Pick<TextCutter, "cut">,
): MentionRow[] {
  return ranked.map(({ draft }) => ({
    value: String(draft.id),
    label: cutter.cut(draft.text.split("\n", 1)[0]!, LABEL_CELLS),
    description: `${relativeAgeOf(draft.stashedAt, now)}  ${projectContextOf(draft.origin, home).place}`,
  }));
}
