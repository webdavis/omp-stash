import { nextGraphemeStart, type VimBuffer } from "./omp-vim-state.ts";

export type Overwrite = {
  readonly line: number;
  readonly col: number;
  readonly removed: string;
  readonly text: string;
};
export type Overwritten = { readonly buffer: VimBuffer; readonly overwrite: Overwrite };

export function overwritten({ lines, cursorLine: line, cursorCol: col }: VimBuffer, grapheme: string): Overwritten {
  const text = lines[line] ?? "";
  const end = col >= text.length ? col : nextGraphemeStart(text, col);
  return {
    buffer: {
      lines: lines.with(line, text.slice(0, col) + grapheme + text.slice(end)),
      cursorLine: line,
      cursorCol: col + grapheme.length,
    },
    overwrite: { line, col, removed: text.slice(col, end), text: grapheme },
  };
}

export function overwriteTakenBack(buffer: VimBuffer, overwrite: Overwrite): VimBuffer | "gone" | "elsewhere" {
  const { line, col, removed, text } = overwrite;
  const current = buffer.lines[line] ?? "";
  if (current.slice(col, col + text.length) !== text) return "gone";
  if (buffer.cursorLine !== line || buffer.cursorCol !== col + text.length) return "elsewhere";
  return {
    lines: buffer.lines.with(line, current.slice(0, col) + removed + current.slice(col + text.length)),
    cursorLine: line,
    cursorCol: col,
  };
}
