import { lastGraphemeStart, type VimBuffer, type VimMode, type VimPosition } from "./omp-vim-state.ts";

export function moved(buffer: VimBuffer, to: VimPosition): VimBuffer {
  const cursorLine = Math.max(0, Math.min(to.line, buffer.lines.length - 1));
  const cursorCol = Math.max(0, Math.min(to.col, (buffer.lines[cursorLine] ?? "").length));
  return { ...buffer, cursorLine, cursorCol };
}

export function clamped(buffer: VimBuffer, mode: VimMode): VimBuffer {
  if (mode !== "normal") return buffer;
  const last = lastGraphemeStart(buffer.lines[buffer.cursorLine] ?? "");
  return { ...buffer, cursorCol: Math.min(buffer.cursorCol, last) };
}
