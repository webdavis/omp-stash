import type { Span } from "./span.ts";

const INDENT: Span = { t: "  " };

export function countRowOf(shown: number, total: number, marked = 0): Span[] {
  return [INDENT, { t: `${shown}/${total}${marked > 0 ? ` (${marked})` : ""}`, s: "count" }];
}
