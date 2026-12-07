import type { Span } from "./span.ts";

const PROMPT: Span = { t: "> ", s: "accent" };
const CARET_STYLE = "inverse";

export function searchRowOf(query: string, _cursor: number): Span[] {
  return [PROMPT, { t: query }, { t: " ", s: CARET_STYLE }];
}
