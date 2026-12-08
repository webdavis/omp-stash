import { fittedRow } from "./fitted-row.ts";
import type { GlyphPreset } from "./glyphs.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export type ColumnSplit = { section: number; column: number };

type Lines = {
  top: [string, string];
  middle: [string, string];
  tees: [string, string];
  bottom: [string, string];
  across: string;
  side: string;
};

const ROUNDED: Lines = {
  top: ["╭", "╮"],
  middle: ["├", "┤"],
  tees: ["┬", "┴"],
  bottom: ["╰", "╯"],
  across: "─",
  side: "│",
};
const PLAIN: Lines = {
  top: ["+", "+"],
  middle: ["+", "+"],
  tees: ["+", "+"],
  bottom: ["+", "+"],
  across: "-",
  side: "|",
};
const LINE = "line bg:fill";
const TITLE = "accent bold bg:fill";
const FILL = "bg:fill";
const SIDE_CELLS = 2;

export function boxOf(
  title: string,
  sections: Span[][][],
  inner: number,
  preset: GlyphPreset,
  cutter: TextCutter,
  split?: ColumnSplit,
): Span[][] {
  const lines = preset === "ascii" ? PLAIN : ROUNDED;
  const across = (cells: number) => lines.across.repeat(Math.max(0, cells));
  const border = ([left, right]: [string, string]) => [{ t: left + across(inner + SIDE_CELLS) + right, s: LINE }];
  const divider = (before: number) => {
    if (split === undefined || (split.section !== before && split.section !== before - 1)) {
      return border(lines.middle);
    }
    const tee = split.section === before ? lines.tees[0] : lines.tees[1];
    const [left, right] = lines.middle;
    return [{ t: left + across(split.column + 1) + tee + across(inner - split.column) + right, s: LINE }];
  };
  const top = [
    { t: `${lines.top[0]} `, s: LINE },
    { t: title, s: TITLE },
    { t: ` ${across(inner - cutter.widthOf(title))}${lines.top[1]}`, s: LINE },
  ];
  const body = sections.flatMap((rows, index) => [
    ...(index > 0 ? [divider(index)] : []),
    ...rows.map((row) => [
      { t: `${lines.side} `, s: LINE },
      ...fittedRow(row, inner, cutter).map(onFill),
      { t: ` ${lines.side}`, s: LINE },
    ]),
  ]);
  return [top, ...body, border(lines.bottom)];
}

function onFill(span: Span): Span {
  if (span.s?.split(" ").some((word) => word.startsWith("bg:"))) return span;
  return { t: span.t, s: span.s ? `${span.s} ${FILL}` : FILL };
}
