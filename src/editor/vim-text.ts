const WORD = /\w+/g;
const LINE_BREAK = /\n/g;
const LEADING_BLANKS = /^[ \t]*/;

export function matchOf(text: string, query: string, forward: boolean, from: number): number {
  if (query === "") return -1;
  const lower = text.toLowerCase();
  const wanted = query.toLowerCase();
  if (forward) {
    const after = lower.indexOf(wanted, from + 1);
    return after >= 0 ? after : lower.indexOf(wanted);
  }
  const before = from > 0 ? lower.lastIndexOf(wanted, from - 1) : -1;
  return before >= 0 ? before : lower.lastIndexOf(wanted);
}

export function wordAt(text: string, cursor: number): string | undefined {
  const words = [...text.matchAll(WORD)];
  const word =
    words.find((match) => match.index <= cursor && cursor < match.index + match[0].length) ??
    words.find((match) => match.index > cursor);
  return word?.[0];
}

export function lineStartsOf(text: string): number[] {
  return [0, ...[...text.matchAll(LINE_BREAK)].map((match) => match.index + 1)];
}

export function firstNonBlankOf(text: string, lineStart: number): number {
  return lineStart + (LEADING_BLANKS.exec(text.slice(lineStart))?.[0].length ?? 0);
}
