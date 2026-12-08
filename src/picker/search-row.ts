import { lineEdited } from "../editor/line-edit.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export const FILTER_PLACEHOLDER = "type to filter";
const PROMPT: Span = { t: "> ", s: "accent" };
const CARET_STYLE = "fill bg:caret";
const QUERY_STYLE = "text";
const PLACEHOLDER: Span = { t: ` ${FILTER_PLACEHOLDER}`, s: "muted" };

export function searchRowOf(query: string, cursor: number, width: number, cutter: TextCutter): Span[] {
  const pastCaret = lineEdited({ text: query, cursor }, { to: "right" }).cursor;
  const caret = query.slice(cursor, pastCaret) || " ";
  const room = width - cutter.widthOf(PROMPT.t) - cutter.widthOf(caret);
  const before = cutter.cutStart(query.slice(0, cursor), room);
  const roomAfter = room - cutter.widthOf(before);
  const after = roomAfter > 0 ? cutter.cut(query.slice(pastCaret), roomAfter) : "";
  const filter: Span[] = [
    { t: before, s: QUERY_STYLE },
    { t: caret, s: CARET_STYLE },
    { t: after, s: QUERY_STYLE },
  ];
  return [PROMPT, ...filter.filter((span) => span.t !== ""), ...(query === "" ? [PLACEHOLDER] : [])];
}
