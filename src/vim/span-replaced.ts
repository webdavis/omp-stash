import { lastGraphemeStart, type VimCommand } from "./omp-vim-state.ts";
import { changed, type VimEdit } from "./vim-edit.ts";

export function spanReplaced(edit: VimEdit, { from, to, text }: Extract<VimCommand, { kind: "replace" }>): VimEdit {
  const { lines } = edit.buffer;
  const line = lines[from.line] ?? "";
  return changed(edit, {
    lines: lines.with(from.line, line.slice(0, from.col) + text + line.slice(to.col)),
    cursorLine: from.line,
    cursorCol: from.col + lastGraphemeStart(text),
  });
}
