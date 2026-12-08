import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export function fittedRow(row: Span[], width: number, cutter: TextCutter): Span[] {
  const kept: Span[] = [];
  let room = width;
  for (const span of row) {
    if (room <= 0) break;
    const t = cutter.cut(span.t, room);
    kept.push({ ...span, t });
    room -= cutter.widthOf(t);
  }
  return room > 0 ? [...kept, { t: " ".repeat(room) }] : kept;
}
