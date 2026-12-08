import type { TextCutter } from "./text-cutter.ts";

export type WrappedRow = { from: number; to: number };

const GRAPHEMES = new Intl.Segmenter();

export function wrapRows(text: string, width: number, cutter: TextCutter): WrappedRow[] {
  let start = 0;
  return text.split("\n").flatMap((line) => {
    const offset = start;
    start += line.length + 1;
    return lineRows(line, width, cutter).map(([from, to]) => ({ from: offset + from, to: offset + to }));
  });
}

function lineRows(line: string, width: number, cutter: TextCutter): [number, number][] {
  const rows: [number, number][] = [];
  let from = 0;
  while (cutter.widthOf(line.slice(from)) > width) {
    const end = from + fittingLength(line.slice(from), width, cutter);
    const space = line.lastIndexOf(" ", end);
    const to = space > from ? space : end;
    rows.push([from, to]);
    from = to;
    while (line[from] === " ") from++;
  }
  return from < line.length || rows.length === 0 ? [...rows, [from, line.length]] : rows;
}

function fittingLength(text: string, width: number, cutter: TextCutter): number {
  let used = 0;
  for (const { segment, index } of GRAPHEMES.segment(text)) {
    used += cutter.widthOf(segment);
    if (used > width) return Math.max(index, segment.length);
  }
  return text.length;
}
