import { firstNonBlank, type VimCommand } from "./omp-vim-state.ts";
import { stored } from "./registers.ts";
import { changed, type VimEdit } from "./vim-edit.ts";
import { sliceOf } from "./vim-lines.ts";

export function deleted(
  edit: VimEdit,
  { from, to, linewise, insert, register }: Extract<VimCommand, { kind: "delete" }>,
): VimEdit {
  const lines = edit.buffer.lines;
  const last = Math.min(to.line, lines.length - 1);
  const text = sliceOf(lines, from, to, linewise);
  if (linewise) {
    if (!text && from.line === last && (insert || lines.length === 1)) return edit;
    const kept = [...lines.slice(0, from.line), ...(insert ? [""] : []), ...lines.slice(last + 1)];
    const next = kept.length > 0 ? kept : [""];
    const cursorLine = Math.min(from.line, next.length - 1);
    const registers = stored(edit.registers, { text, linewise: true, yank: false, name: register });
    // dd lands on the next line's first non-blank; cc types at the start.
    const cursorCol = insert ? 0 : firstNonBlank(next[cursorLine] ?? "");
    return changed({ ...edit, registers }, { lines: next, cursorLine, cursorCol });
  }
  if (!text) return edit;
  const joined = (lines[from.line] ?? "").slice(0, from.col) + (lines[last] ?? "").slice(to.col);
  const registers = stored(edit.registers, { text, linewise: false, yank: false, name: register });
  return changed(
    { ...edit, registers },
    {
      lines: [...lines.slice(0, from.line), joined, ...lines.slice(last + 1)],
      cursorLine: from.line,
      cursorCol: from.col,
    },
  );
}
