import type { Span } from "./span.ts";

const INDENT: Span = { t: "  " };

export function countRowOf(shown: number, total: number): Span[] {
  return [INDENT, { t: `${shown}/${total}`, s: "count" }];
}
