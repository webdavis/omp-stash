import type { Glyphs } from "./glyphs.ts";
import type { PickerEditing, PickerPreview } from "./picker.ts";
import { previewFolderRowOf } from "./preview-folder-row.ts";
import { previewTagsOf } from "./preview-tags.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";
import { wrapRows } from "./wrap-rows.ts";

const TAG_STYLE = "tabOnText bg:tabOn";
const TEXT = "text";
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
): { rows: Span[][]; max: number } {
  const tag = ` ✎ ${MODE_LABELS[editing.mode]}${editing.pending === "" ? "" : ` ${editing.pending}`} `;
  const tagCells = cutter.widthOf(tag) + 1;
  const head = [
    [{ t: tag, s: TAG_STYLE }, { t: " " }, ...previewTagsOf(preview, width - tagCells, glyphs, cutter)],
    previewFolderRowOf(preview, width, glyphs, cutter),
    [],
  ];
  const body = wrapRows(editing.text, width, cutter).map(({ from, to }): Span[] => [
    { t: editing.text.slice(from, to), s: TEXT },
  ]);
  return { rows: [...head, ...body.slice(0, Math.max(0, height - HEAD_ROWS))].slice(0, height), max: 0 };
}
