import type { GlyphPreset } from "./glyphs.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

type Lines = {
  top: [string, string];
  middle: [string, string];
  bottom: [string, string];
  across: string;
  side: string;
};

const ROUNDED: Lines = { top: ["╭", "╮"], middle: ["├", "┤"], bottom: ["╰", "╯"], across: "─", side: "│" };
const PLAIN: Lines = { top: ["+", "+"], middle: ["+", "+"], bottom: ["+", "+"], across: "-", side: "|" };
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
): Span[][] {
  const lines = preset === "ascii" ? PLAIN : ROUNDED;
  const across = (cells: number) => lines.across.repeat(Math.max(0, cells));
  const border = ([left, right]: [string, string]) => [{ t: left + across(inner + SIDE_CELLS) + right, s: LINE }];
  const top = [
    { t: `${lines.top[0]} `, s: LINE },
    { t: title, s: TITLE },
    { t: ` ${across(inner - cutter.widthOf(title))}${lines.top[1]}`, s: LINE },
  ];
  const body = sections.flatMap((rows, index) => [
    ...(index > 0 ? [border(lines.middle)] : []),
    ...rows.map((row) => [
      { t: `${lines.side} `, s: LINE },
      ...fitted(row, inner, cutter).map(onFill),
      { t: ` ${lines.side}`, s: LINE },
    ]),
  ]);
  return [top, ...body, border(lines.bottom)];
}

function fitted(row: Span[], width: number, cutter: TextCutter): Span[] {
  const kept: Span[] = [];
  let room = width;
  for (const span of row) {
    if (room <= 0) break;
    const t = cutter.cut(span.t, room);
    kept.push({ ...span, t });
    room -= cutter.widthOf(t);
  }
  return room > 0 ? [...kept, { t: " ".repeat(room) }] : kept;
}

function onFill(span: Span): Span {
  if (span.s?.split(" ").some((word) => word.startsWith("bg:"))) return span;
  return { t: span.t, s: span.s ? `${span.s} ${FILL}` : FILL };
}
