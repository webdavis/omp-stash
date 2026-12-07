import { lineEdited } from "./line-edit.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export const FILTER_PLACEHOLDER = "type to filter";
const PROMPT: Span = { t: "> ", s: "accent" };
const CARET_STYLE = "inverse";
const PLACEHOLDER: Span = { t: ` ${FILTER_PLACEHOLDER}`, s: "muted" };

export function searchRowOf(query: string, cursor: number, width: number, cutter: TextCutter): Span[] {
  const pastCaret = lineEdited({ text: query, cursor }, { to: "right" }).cursor;
  const caret = query.slice(cursor, pastCaret) || " ";
  const room = width - cutter.widthOf(PROMPT.t) - cutter.widthOf(caret);
  const before = cutter.cutStart(query.slice(0, cursor), room);
  const roomAfter = room - cutter.widthOf(before);
  const after = roomAfter > 0 ? cutter.cut(query.slice(pastCaret), roomAfter) : "";
  const filter: Span[] = [{ t: before }, { t: caret, s: CARET_STYLE }, { t: after }];
  return [PROMPT, ...filter.filter((span) => span.t !== ""), ...(query === "" ? [PLACEHOLDER] : [])];
}
