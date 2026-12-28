import { bgSgr, fgSgr } from "@oh-my-pi/pi-tui/theme/color";
import type { Theme } from "@oh-my-pi/pi-tui/theme/contract";
import type { Palette } from "../theme/palette.ts";
import type { Span } from "./span.ts";

type PaintTheme = Pick<Theme, "depth" | "has" | "hex">;
type Sgr = typeof fgSgr;

const MODIFIERS: Record<string, string> = { bold: "\x1b[1m", italic: "\x1b[3m", underline: "\x1b[4m" };
const MODIFIER_ORDER = Object.keys(MODIFIERS);
const BACKGROUND = "bg:";
const RESET = "\x1b[0m";
const RAW = "raw";
const BACKGROUND_ENDS = /\x1b\[(?:0|49)m/g;
const INVERSE = "inverse";

export function paintedRow(spans: Span[], palette: Palette, theme: PaintTheme): string {
  return spans
    .map((span) => (span.s === RAW ? paintedRawSpan(span, palette, theme) : paintedSpan(span, palette, theme)))
    .join("");
}

function paintedRawSpan(span: Span, palette: Palette, theme: PaintTheme): string {
  const fill = sgrOf(palette.fill, bgSgr, theme);
  return `${fill}${span.t.replace(BACKGROUND_ENDS, (end) => `${end}${fill}`)}${RESET}`;
}

function paintedSpan(span: Span, palette: Palette, theme: PaintTheme): string {
  const words = span.s?.split(" ") ?? [];
  const colourOf = (name: string) => (Object.hasOwn(palette, name) ? palette[name as keyof Palette] : undefined);
  const background = words
    .filter((word) => word.startsWith(BACKGROUND))
    .map((word) => colourOf(word.slice(BACKGROUND.length)))
    .find((colour) => colour !== undefined);
  const foreground = words.map(colourOf).find((colour) => colour !== undefined);
  const style = [
    background === undefined ? "" : sgrOf(background, bgSgr, theme),
    foreground === undefined ? "" : sgrOf(foreground, fgSgr, theme),
    ...MODIFIER_ORDER.filter((modifier) => words.includes(modifier)).map((modifier) => MODIFIERS[modifier]),
  ].join("");
  return style === "" ? span.t : `${style}${span.t}${RESET}`;
}

// Through the colour's hex, because a palette may use one of omp's background colours for text.
function sgrOf(colour: string, sgr: Sgr, theme: PaintTheme): string {
  if (colour === INVERSE) return "\x1b[7m";
  if (colour.startsWith("#")) return sgr(colour, theme.depth);
  return theme.has(colour) ? sgr(theme.hex(colour), theme.depth) : "";
}
