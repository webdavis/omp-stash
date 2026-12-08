import { markedTextOf } from "./marked-text.ts";
import type { PickerRow, PickerSnapshot } from "./picker.ts";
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
const SHEET_CHROME = 6;
const NARROWEST_DRAFT = 20;
const GAP = "  ";
const SELECTED_DRAFT_STYLE = "strong";
const SELECTED_ROW_BACKGROUND = "statusLineBg";

export function draftRowsOf(rows: Row[], columns: number, cutter: TextCutter): Span[][] {
  const widest = (texts: string[]) => texts.reduce((width, text) => Math.max(width, cutter.widthOf(text)), 0);
  const drafts = rows.map((row) => firstLineOf(row.text));
  const details = DETAILS.map((detail) => ({ ...detail, width: widest(rows.map(detail.of)) })).filter(
    ({ width }) => width > 0,
  );
  const room = columns - SHEET_CHROME - details.reduce((sum, { width }) => sum + GAP.length + width, 0);
  const draftWidth = Math.min(widest(drafts), Math.max(NARROWEST_DRAFT, room));
  return rows.map((row, index) => {
    const spans: Span[] = [
      { t: cutter.pad(cutter.cut(drafts[index], draftWidth), draftWidth) },
      ...details.map(({ of, style, width }) => ({ t: GAP + cutter.pad(of(row), width), s: style })),
    ];
    return row.selected ? spans.map(onSelection) : spans;
  });
}

function onSelection(span: Span): Span {
  return { t: span.t, s: `${span.s ?? SELECTED_DRAFT_STYLE} ${SELECTED_ROW_BACKGROUND}` };
}

type Column = { of: (row: PickerRow) => string; width: number };
type Measured = { widest: number; columns: Column[] };

const COLUMNS: Column["of"][] = [(row) => row.age, (row) => row.place, (row) => row.branch ?? ""];
const LEAD_CELLS = 2;
const FEWEST_TEXT_CELLS = 24;
const BAR: Span = { t: "▌ ", s: "bar" };
const NO_BAR: Span = { t: "  " };

export function draftListWidthOf(rows: PickerRow[], cutter: TextCutter): number {
  const { widest, columns } = measuredOf(rows, cutter);
  return LEAD_CELLS + widest + tailOf(columns);
}

export function draftListOf(rows: PickerRow[], width: number, undoKey: string, cutter: TextCutter): Span[][] {
  const { widest, columns } = measuredOf(rows, cutter);
  const roomBeside = (kept: Column[]) => width - LEAD_CELLS - tailOf(kept);
  let kept = columns;
  while (kept.length > 1 && roomBeside(kept) < Math.min(widest, FEWEST_TEXT_CELLS)) kept = kept.slice(0, -1);
  const textWidth = Math.max(0, Math.min(widest, roomBeside(kept)));
  return rows.map((row) => {
    const spans = row.deleted
      ? deletedRowOf(row, width, undoKey, cutter)
      : [
          ...draftTextOf(row, textWidth, cutter),
          ...(kept.length > 0
            ? [{ t: kept.map(({ of, width }) => GAP + cutter.pad(of(row), width)).join(""), s: "muted" }]
            : []),
          ...padding(width - LEAD_CELLS - textWidth - tailOf(kept)),
        ];
    const drawn = [row.selected ? BAR : NO_BAR, ...spans];
    return row.selected ? drawn.map(onSelectedRow) : drawn;
  });
}

function draftTextOf(row: PickerRow, width: number, cutter: TextCutter): Span[] {
  const first = firstLineOf(row.text);
  const text = cutter.cut(first, width);
  const shownHits = row.hits.filter((hit) => hit < (text === first ? text.length : text.length - 1));
  return [
    ...markedTextOf(text, shownHits, row.selected ? "strong bold" : "text"),
    ...padding(width - cutter.widthOf(text)),
  ];
}

function deletedRowOf(row: PickerRow, width: number, undoKey: string, cutter: TextCutter): Span[] {
  const undo = [{ t: GAP }, { t: undoKey, s: "undoKey italic" }, { t: " undo", s: "label italic" }];
  const room = width - LEAD_CELLS - undo.reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
  const gone = `deleted "${cutter.cut(firstLineOf(row.text), room - cutter.widthOf('deleted ""'))}"`;
  return [{ t: gone, s: "label italic" }, ...undo, ...padding(room - cutter.widthOf(gone))];
}

function measuredOf(rows: PickerRow[], cutter: TextCutter): Measured {
  const widest = (texts: string[]) => texts.reduce((most, text) => Math.max(most, cutter.widthOf(text)), 0);
  return {
    widest: widest(rows.map((row) => firstLineOf(row.text))),
    columns: COLUMNS.map((of) => ({ of, width: widest(rows.map(of)) })).filter(({ width }) => width > 0),
  };
}

function tailOf(columns: Column[]): number {
  return columns.reduce((sum, { width }) => sum + GAP.length + width, 0);
}

function padding(cells: number): Span[] {
  return cells > 0 ? [{ t: " ".repeat(cells) }] : [];
}

function onSelectedRow(span: Span): Span {
  return { t: span.t, s: span.s ? `${span.s} bg:selected` : "bg:selected" };
}
