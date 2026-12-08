import type { Glyphs } from "./glyphs.ts";
import type { PickerPreview } from "./picker.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

const BETWEEN: Span = { t: " " };
const AGES_WITHOUT_AGO = ["now", "?"];

export function previewTagsOf(preview: PickerPreview, width: number, glyphs: Glyphs, cutter: TextCutter): Span[] {
  const ascii = glyphs.preset() === "ascii";
  const lines = preview.text.split("\n").length;
  const tags = [
    [glyphs.icon("time"), AGES_WITHOUT_AGO.includes(preview.age) ? preview.age : `${preview.age} ago`],
    [ascii ? "#" : "▣", preview.place],
    [glyphs.icon("branch"), preview.branch ?? ""],
    [ascii ? "=" : "≡", `${lines} ${lines === 1 ? "line" : "lines"}`],
  ].filter(([, text]) => text !== "");
  const spans: Span[] = [];
  let used = 0;
  for (const [icon, text] of tags) {
    const tag = [
      { t: ` ${icon} `, s: "label bg:chip" },
      { t: `${text} `, s: "value bg:chip" },
    ];
    const gap = spans.length > 0 ? [BETWEEN] : [];
    const cells = [...gap, ...tag].reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
    if (used + cells > width) break;
    spans.push(...gap, ...tag);
    used += cells;
  }
  return spans;
}
