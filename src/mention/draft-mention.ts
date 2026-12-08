import type { Ranked } from "../picker/draft-ranker.ts";
import { relativeAgeOf } from "../picker/relative-age.ts";
import type { TextCutter } from "../picker/text-cutter.ts";
import { projectContextOf } from "../place/project-context.ts";

export const MENTION_TOKEN = "@st:";
const MENTION = new RegExp(`(?:^|\\s)(${MENTION_TOKEN}(\\S*))$`);
const LABEL_CELLS = 70;

export type Mention = { prefix: string; query: string };
export type MentionRow = { value: string; label: string; description: string };
export type MentionApplied = { lines: string[]; cursorLine: number; cursorCol: number };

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

export function mentionApplied(
  lines: readonly string[],
  line: number,
  col: number,
  text: string,
  prefix: string,
): MentionApplied {
  const current = lines[line] ?? "";
  const inserted = (current.slice(0, col - prefix.length) + text).split("\n");
  const last = inserted.length - 1;
  const cursorCol = inserted[last]!.length;
  inserted[last] += current.slice(col);
  return {
    lines: [...lines.slice(0, line), ...inserted, ...lines.slice(line + 1)],
    cursorLine: line + last,
    cursorCol,
  };
}
