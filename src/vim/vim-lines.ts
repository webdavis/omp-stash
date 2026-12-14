import { nextGraphemeStart, offsetToPos, type VimBuffer, type VimPosition } from "./omp-vim-state.ts";

export function linesOf(text: string, cursor: number): VimBuffer {
  const lines = text.split("\n");
  const at = offsetToPos(lines, Math.max(0, Math.min(text.length, cursor)));
  return { lines, cursorLine: at.line, cursorCol: at.col };
}

export function offsetOf(lines: readonly string[], position: VimPosition): number {
  let offset = position.col;
  for (let i = 0; i < position.line && i < lines.length; i++) offset += (lines[i] ?? "").length + 1;
  return offset;
}

export function sliceOf(lines: readonly string[], from: VimPosition, to: VimPosition, linewise: boolean): string {
  if (linewise) return lines.slice(from.line, Math.min(to.line, lines.length - 1) + 1).join("\n");
  if (from.line === to.line) return (lines[from.line] ?? "").slice(from.col, to.col);
  return [
    (lines[from.line] ?? "").slice(from.col),
    ...lines.slice(from.line + 1, to.line),
    (lines[to.line] ?? "").slice(0, to.col),
  ].join("\n");
}

export function graphemesOf(text: string): string[] {
  const graphemes: string[] = [];
  for (let at = 0; at < text.length;) {
    const next = nextGraphemeStart(text, at);
    graphemes.push(text.slice(at, next));
    at = next;
  }
  return graphemes;
}
