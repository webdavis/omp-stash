import { markedTextOf } from "./marked-text.ts";
import type { MatchingLine, PickerRow, ScopedDraft } from "./picker.ts";
import { firstLineOf } from "../place/row-text.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

type Column = { of: (row: ScopedDraft) => string; width: number };
type Measured = { widest: number; columns: Column[] };

const COLUMNS: Column["of"][] = [(row) => row.age, (row) => row.place, (row) => row.branch ?? ""];
const GAP = "  ";
const LEAD_CELLS = 2;
const FEWEST_TEXT_CELLS = 24;
const BAR: Span = { t: "▌ ", s: "bar" };
const NO_BAR: Span = { t: "  " };
const MARKED_BAR: Span = { t: "▌•", s: "bar" };
const MARKED: Span = { t: " •", s: "bar" };
const ELLIPSIS = "…";
const LINE_LEAD_CELLS = LEAD_CELLS + "  ↳ 00 ".length;

export function draftListWidthOf(rows: ScopedDraft[], cutter: TextCutter): number {
  const { widest, columns } = measuredOf(rows, cutter);
  return LEAD_CELLS + widest + tailOf(columns);
}

export function draftRowCountOf(row: PickerRow): number {
  return row.line && !row.deleted ? 2 : 1;
}

export function draftListOf(rows: PickerRow[], width: number, undoKey: string, cutter: TextCutter): Span[][] {
  const { widest, columns } = measuredOf(rows, cutter);
  const roomBeside = (kept: Column[]) => width - LEAD_CELLS - tailOf(kept);
  let kept = columns;
  while (kept.length > 1 && roomBeside(kept) < Math.min(widest, FEWEST_TEXT_CELLS)) kept = kept.slice(0, -1);
  const textWidth = Math.max(0, Math.min(widest, roomBeside(kept)));
  return rows.flatMap((row) => {
    const spans = row.deleted
      ? deletedRowOf(row, width, undoKey, cutter)
      : [
          ...draftTextOf(row, textWidth, cutter),
          ...(kept.length > 0
            ? [{ t: kept.map(({ of, width }) => GAP + cutter.pad(of(row), width)).join(""), s: "muted" }]
            : []),
          ...padding(width - LEAD_CELLS - textWidth - tailOf(kept)),
        ];
    const drawn = [[leadOf(row), ...spans]];
    if (row.line && !row.deleted)
      drawn.push([row.selected ? BAR : NO_BAR, ...matchingLineRowOf(row.line, width, cutter)]);
    return row.selected ? drawn.map((spans) => spans.map(onSelectedRow)) : drawn;
  });
}

function leadOf(row: PickerRow): Span {
  if (row.marked) return row.selected ? MARKED_BAR : MARKED;
  return row.selected ? BAR : NO_BAR;
}

function matchingLineRowOf(line: MatchingLine, width: number, cutter: TextCutter): Span[] {
  const room = Math.max(ELLIPSIS.length * 2 + 1, width - LINE_LEAD_CELLS);
  const first = line.hits[0] ?? 0;
  const matched = Math.min(room, (line.hits.at(-1) ?? first) - first + 1);
  const from = Math.max(0, Math.min(first - Math.floor((room - matched) / 2), line.text.length - room));
  const to = Math.min(line.text.length, from + room);
  const shownFrom = from > 0 ? from + ELLIPSIS.length : from;
  const shownTo = to < line.text.length ? to - ELLIPSIS.length : to;
  const shown = `${from > 0 ? ELLIPSIS : ""}${line.text.slice(shownFrom, shownTo)}${to < line.text.length ? ELLIPSIS : ""}`;
  const hits = line.hits.filter((hit) => hit >= shownFrom && hit < shownTo).map((hit) => hit - from);
  return [
    { t: `  ↳ ${String(line.number).padStart(2)} `, s: "faint" },
    ...markedTextOf(shown, hits, "label"),
    ...padding(width - LINE_LEAD_CELLS - cutter.widthOf(shown)),
  ];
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

function measuredOf(rows: ScopedDraft[], cutter: TextCutter): Measured {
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
