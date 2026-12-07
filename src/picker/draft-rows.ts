import type { PickerSnapshot } from "./picker.ts";
import { firstLineOf } from "../place/row-text.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

type Row = PickerSnapshot["rows"][number];
type Detail = { of: (row: Row) => string; style: string };

const DETAILS: Detail[] = [
  { of: (row) => row.age, style: "warning" },
  { of: (row) => row.place, style: "accent" },
  { of: (row) => row.branch ?? "", style: "success" },
];
const GAP = "  ";
const SELECTED_DRAFT_STYLE = "strong";
const SELECTED_ROW_BACKGROUND = "statusLineBg";

export function draftRowsOf(rows: Row[], _columns: number, cutter: TextCutter): Span[][] {
  const widest = (texts: string[]) => texts.reduce((width, text) => Math.max(width, cutter.widthOf(text)), 0);
  const drafts = rows.map((row) => firstLineOf(row.text));
  const details = DETAILS.map((detail) => ({ ...detail, width: widest(rows.map(detail.of)) })).filter(
    ({ width }) => width > 0,
  );
  const draftWidth = widest(drafts);
  return rows.map((row, index) => {
    const spans: Span[] = [
      { t: cutter.pad(drafts[index], draftWidth) },
      ...details.map(({ of, style, width }) => ({ t: GAP + cutter.pad(of(row), width), s: style })),
    ];
    return row.selected ? spans.map(onSelection) : spans;
  });
}

function onSelection(span: Span): Span {
  return { t: span.t, s: `${span.s ?? SELECTED_DRAFT_STYLE} ${SELECTED_ROW_BACKGROUND}` };
}
