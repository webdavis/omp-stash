import { bgSgr, fgSgr } from "@oh-my-pi/pi-tui/theme/color";
import type { Theme } from "@oh-my-pi/pi-tui/theme/contract";
import type { Palette } from "../theme/palette.ts";
import type { Span } from "./span.ts";

const MODIFIERS: Record<string, string> = { bold: "\x1b[1m", italic: "\x1b[3m", underline: "\x1b[4m" };
const MODIFIER_ORDER = Object.keys(MODIFIERS);
const BACKGROUND = "bg:";
const RESET = "\x1b[0m";
const RAW = "raw";
const BACKGROUND_ENDS = /\x1b\[(?:0|49)m/g;

export function paintedRow(spans: Span[], palette: Palette, theme: Pick<Theme, "depth">): string {
  return spans
    .map((span) => (span.s === RAW ? paintedRawSpan(span, palette, theme) : paintedSpan(span, palette, theme)))
    .join("");
}

function paintedRawSpan(span: Span, palette: Palette, theme: Pick<Theme, "depth">): string {
  const fill = bgSgr(palette.fill, theme.depth);
  return `${fill}${span.t.replace(BACKGROUND_ENDS, (end) => `${end}${fill}`)}${RESET}`;
}

function paintedSpan(span: Span, palette: Palette, theme: Pick<Theme, "depth">): string {
  const words = span.s?.split(" ") ?? [];
  const colourOf = (name: string) => (Object.hasOwn(palette, name) ? palette[name as keyof Palette] : undefined);
  const background = words
    .filter((word) => word.startsWith(BACKGROUND))
    .map((word) => colourOf(word.slice(BACKGROUND.length)))
    .find((colour) => colour !== undefined);
  const foreground = words.map(colourOf).find((colour) => colour !== undefined);
  const style = [
    background === undefined ? "" : bgSgr(background, theme.depth),
    foreground === undefined ? "" : fgSgr(foreground, theme.depth),
    ...MODIFIER_ORDER.filter((modifier) => words.includes(modifier)).map((modifier) => MODIFIERS[modifier]),
  ].join("");
  return style === "" ? span.t : `${style}${span.t}${RESET}`;
}
