import type { Span } from "./span.ts";

const MATCH = "match bold";

export function markedTextOf(text: string, hits: readonly number[], style: string): Span[] {
  const marked = new Set(hits);
  const spans: Span[] = [];
  let from = 0;
  for (let at = 1; at <= text.length; at++) {
    if (at < text.length && marked.has(at) === marked.has(from)) continue;
    spans.push({ t: text.slice(from, at), s: marked.has(from) ? MATCH : style });
    from = at;
  }
  return spans;
}
