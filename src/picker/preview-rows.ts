import type { Glyphs } from "./glyphs.ts";
import { markedTextOf } from "./marked-text.ts";
import type { PickerPreview } from "./picker.ts";
import { previewFolderRowOf } from "./preview-folder-row.ts";
import { previewTagsOf } from "./preview-tags.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";
import { wrapRows } from "./wrap-rows.ts";

const TEXT = "text";

export function previewRowsOf(
  preview: PickerPreview,
  width: number,
  height: number,
  glyphs: Glyphs,
  cutter: TextCutter,
): { rows: Span[][]; max: number } {
  const head = [previewTagsOf(preview, width, glyphs, cutter), previewFolderRowOf(preview, width, glyphs, cutter), []];
  const body = wrapRows(preview.text, width, cutter).map(({ from, to }) =>
    markedTextOf(
      preview.text.slice(from, to),
      preview.hits.filter((hit) => hit >= from && hit < to).map((hit) => hit - from),
      TEXT,
    ),
  );
  const room = Math.max(0, height - head.length);
  return {
    rows: [...head, ...body.slice(preview.scroll, preview.scroll + room)].slice(0, height),
    max: Math.max(0, body.length - room),
  };
}
