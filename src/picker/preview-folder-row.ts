import type { Glyphs } from "./glyphs.ts";
import type { PickerPreview } from "./picker.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

const STYLE = "label";
const GAP_CELLS = 2;
const CUT = "/…/";

export function previewFolderRowOf(preview: PickerPreview, width: number, glyphs: Glyphs, cutter: TextCutter): Span[] {
  const time = { t: preview.time, s: STYLE };
  const timeCells = cutter.widthOf(preview.time);
  const folder = preview.path === "" ? [] : [{ t: `${glyphs.icon("folder")}  `, s: STYLE }];
  const room = width - timeCells - GAP_CELLS - folder.reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
  const path = preview.path === "" ? [] : [{ t: middleCutOf(preview.path, room, cutter), s: STYLE }];
  const used = [...folder, ...path].reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
  return [...folder, ...path, { t: " ".repeat(Math.max(0, width - used - timeCells)) }, time];
}

function middleCutOf(path: string, width: number, cutter: TextCutter): string {
  if (cutter.widthOf(path) <= width) return path;
  const [first, ...rest] = path.split("/");
  for (let kept = rest.length - 1; kept > 0; kept--) {
    const cut = first + CUT + rest.slice(-kept).join("/");
    if (cutter.widthOf(cut) <= width) return cut;
  }
  return cutter.cutStart(path, width);
}
