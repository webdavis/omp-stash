import type { VimCaseMode, VimCommand } from "./omp-vim-state.ts";
import { changed, type VimEdit } from "./vim-edit.ts";

export function caseChanged(
  edit: VimEdit,
  { from, to, linewise, mode }: Extract<VimCommand, { kind: "case" }>,
): VimEdit {
  const { lines } = edit.buffer;
  const last = Math.min(to.line, lines.length - 1);
  const next = lines.map((text, line) => {
    if (line < from.line || line > last) return text;
    const start = linewise || line > from.line ? 0 : from.col;
    const end = linewise || line < last ? text.length : Math.min(to.col, text.length);
    return end <= start ? text : text.slice(0, start) + converted(text.slice(start, end), mode) + text.slice(end);
  });
  if (next.every((text, line) => text === lines[line])) return edit;
  return changed(edit, { ...edit.buffer, lines: next });
}

function converted(text: string, mode: VimCaseMode): string {
  if (mode === "upper") return text.toUpperCase();
  if (mode === "lower") return text.toLowerCase();
  return Array.from(text, (character) => {
    const upper = character.toUpperCase();
    return character === upper ? character.toLowerCase() : upper;
  }).join("");
}
