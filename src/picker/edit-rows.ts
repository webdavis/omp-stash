import type { Glyphs } from "./glyphs.ts";
import type { PickerEditing, PickerPreview } from "./picker.ts";
import { previewFolderRowOf } from "./preview-folder-row.ts";
import { previewTagsOf } from "./preview-tags.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";
import type { TextWindow } from "./text-window.ts";
import { wrapRows } from "./wrap-rows.ts";

const TAG_STYLE = "tabOnText bg:tabOn";
const TEXT = "text";
const CARET = "fill bg:caret";
const GRAPHEMES = new Intl.Segmenter();
const HEAD_ROWS = 3;
const MODE_LABELS: Record<PickerEditing["mode"], string> = {
  plain: "EDITING",
  insert: "INSERT",
  normal: "NORMAL",
  visual: "VISUAL",
  "visual-line": "V-LINE",
  replace: "REPLACE",
};

export function editRowsOf(
  preview: PickerPreview,
  editing: PickerEditing,
  width: number,
  height: number,
  glyphs: Glyphs,
  cutter: TextCutter,
  window: TextWindow,
): { rows: Span[][]; max: number } {
  const tag = ` ✎ ${MODE_LABELS[editing.mode]}${editing.pending === "" ? "" : ` ${editing.pending}`} `;
  const tagCells = cutter.widthOf(tag) + 1;
  const head = [
    [{ t: tag, s: TAG_STYLE }, { t: " " }, ...previewTagsOf(preview, width - tagCells, glyphs, cutter)],
    previewFolderRowOf(preview, width, glyphs, cutter),
    [],
  ];
  const wrapped = wrapRows(editing.text, width, cutter);
  const cursorRow = wrapped.findLastIndex(({ from }) => from <= editing.cursor);
  const body = wrapped.map(({ from, to }, index) => {
    const styleAt = (offset: number) => {
      if (editing.selection && offset >= editing.selection.from && offset < editing.selection.to) return TAG_STYLE;
      return index === cursorRow && offset === editing.cursor ? CARET : TEXT;
    };
    const row = styledRowOf(editing.text, from, to, styleAt);
    return index === cursorRow && editing.cursor >= to ? [...row, { t: " ", s: CARET }] : row;
  });
  const search = editing.search ? [searchRowOf(editing.search)] : [];
  const room = Math.max(0, height - HEAD_ROWS - search.length);
  const top = window.topFor(cursorRow, body.length, room, editing.scroll);
  const shown = body.slice(top, top + room);
  const padding = search.length > 0 ? Array.from({ length: room - shown.length }, (): Span[] => []) : [];
  return { rows: [...head, ...shown, ...padding, ...search].slice(0, height), max: 0 };
}

function styledRowOf(text: string, from: number, to: number, styleAt: (offset: number) => string): Span[] {
  const spans: Span[] = [];
  for (const { segment, index } of GRAPHEMES.segment(text.slice(from, to))) {
    const s = styleAt(from + index);
    const last = spans.at(-1);
    if (last?.s === s) last.t += segment;
    else spans.push({ t: segment, s });
  }
  return spans;
}

function searchRowOf(search: NonNullable<PickerEditing["search"]>): Span[] {
  return [
    { t: `${search.forward ? "/" : "?"}${search.query}`, s: TEXT },
    { t: " ", s: CARET },
    ...(search.missed ? [{ t: "  no match", s: "match" }] : []),
  ];
}
