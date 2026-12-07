import { lineEdited } from "./line-edit.ts";
import type { Span } from "./span.ts";

const PROMPT: Span = { t: "> ", s: "accent" };
const CARET_STYLE = "inverse";
const PLACEHOLDER: Span = { t: " type to filter", s: "muted" };

export function searchRowOf(query: string, cursor: number): Span[] {
  const pastCaret = lineEdited({ text: query, cursor }, { to: "right" }).cursor;
  const filter: Span[] = [
    { t: query.slice(0, cursor) },
    { t: query.slice(cursor, pastCaret) || " ", s: CARET_STYLE },
    { t: query.slice(pastCaret) },
  ];
  return [PROMPT, ...filter.filter((span) => span.t !== ""), ...(query === "" ? [PLACEHOLDER] : [])];
}
