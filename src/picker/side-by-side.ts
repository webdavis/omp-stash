import { fittedRow } from "./fitted-row.ts";
import type { GlyphPreset } from "./glyphs.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export function sideBySideOf(
  list: Span[][],
  tabs: Span[],
  preview: Span[][],
  listWidth: number,
  previewWidth: number,
  height: number,
  preset: GlyphPreset,
  cutter: TextCutter,
): Span[][] {
  const shown = list.slice(0, height - 1);
  const column = [...shown, ...Array.from({ length: height - 1 - shown.length }, (): Span[] => []), tabs];
  const line: Span = { t: preset === "ascii" ? " | " : " │ ", s: "line" };
  return column.map((row, index) => [
    ...fittedRow(row, listWidth, cutter),
    line,
    ...fittedRow(preview[index] ?? [], previewWidth, cutter),
  ]);
}
