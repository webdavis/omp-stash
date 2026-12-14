import type { MatchingLine } from "./picker.ts";

export function matchingLineOf(text: string, hits: number[]): MatchingLine | undefined {
  const first = hits[0];
  const start = first === undefined ? -1 : text.lastIndexOf("\n", first - 1) + 1;
  if (first === undefined || start === 0) return undefined;
  const end = text.indexOf("\n", first);
  const to = end === -1 ? text.length : end;
  return {
    number: text.slice(0, start).split("\n").length,
    text: text.slice(start, to),
    hits: hits.filter((hit) => hit >= start && hit < to).map((hit) => hit - start),
  };
}
