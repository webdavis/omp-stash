import type { Glyphs } from "./glyphs.ts";
import { markedTextOf } from "./marked-text.ts";
import type { PickerPreview } from "./picker.ts";
import { previewFolderRowOf } from "./preview-folder-row.ts";
import { previewTagsOf } from "./preview-tags.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";
import { wrapRows } from "./wrap-rows.ts";

const TEXT = "text";
const HEAD_ROWS = 3;

export function previewRowsOf(
  preview: PickerPreview,
  width: number,
  height: number,
  glyphs: Glyphs,
  cutter: TextCutter,
): { rows: Span[][]; max: number } {
  const body = wrapRows(preview.text, width, cutter).map(({ from, to }) =>
    markedTextOf(
      preview.text.slice(from, to),
      preview.hits.filter((hit) => hit >= from && hit < to).map((hit) => hit - from),
      TEXT,
    ),
  );
  const room = Math.max(0, height - HEAD_ROWS);
  const max = Math.max(0, body.length - room);
  const top = Math.min(preview.scroll, max);
  const head = [
    previewTagsOf(preview, width, glyphs, cutter),
    previewFolderRowOf(preview, width, glyphs, cutter),
    body.length > room ? scrollCountOf(top + room, body.length, width, cutter) : [],
  ];
  return {
    rows: [...head, ...body.slice(top, top + room)].slice(0, height),
    max,
  };
}

function scrollCountOf(last: number, all: number, width: number, cutter: TextCutter): Span[] {
  const count = `${last}/${all}`;
  return [{ t: " ".repeat(Math.max(0, width - cutter.widthOf(count))) }, { t: count, s: "count" }];
}
