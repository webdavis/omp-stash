import type { Glyphs } from "./glyphs.ts";
import type { ListWindow } from "./list-window.ts";
import type { Markdown } from "./markdown.ts";
import type { Palette } from "../theme/palette.ts";
import type { PickerHint, PickerSnapshot } from "./picker.ts";
import { pickerFrameOf, type PickerFrame } from "./picker-frame.ts";
import { SEPARATOR, firstLineOf } from "../place/row-text.ts";
import { FILTER_PLACEHOLDER } from "./search-row.ts";
import type { TextCutter } from "./text-cutter.ts";
import type { TextWindow } from "./text-window.ts";

export type TerminalSize = { columns: number; rows: number };
export type PickerSheet = {
  title: string;
  items: { id: string; label: string; detail: string }[];
  selected: string;
  empty: string | undefined;
  query: string;
  cursor: number;
  placeholder: string;
  term: { look: "omp-stash"; stash: PickerFrame; palette: Palette };
};

const TITLE = "stash";
const LOOK = "omp-stash";

export function pickerSheetOf(
  snapshot: PickerSnapshot,
  hints: PickerHint[],
  size: TerminalSize,
  cutter: TextCutter,
  glyphs: Glyphs,
  palette: Palette,
  window: ListWindow,
  markdown: Markdown,
  textWindow: TextWindow,
): PickerSheet {
  return {
    title: TITLE,
    items: snapshot.rows.map((row, index) => ({
      id: String(index),
      label: firstLineOf(row.text),
      detail: [row.age, row.place, ...(row.branch ? [row.branch] : [])].join(SEPARATOR),
    })),
    selected: String(snapshot.rows.findIndex((row) => row.selected)),
    empty: snapshot.empty,
    query: snapshot.query,
    cursor: snapshot.cursor,
    placeholder: FILTER_PLACEHOLDER,
    term: {
      look: LOOK,
      stash: pickerFrameOf(snapshot, hints, size, cutter, glyphs, window, markdown, textWindow),
      palette,
    },
  };
}
