import { firstNonBlank, type VimBuffer, type VimCommand } from "./omp-vim-state.ts";
import { moved } from "./moved.ts";
import { registerNamed, stored } from "./registers.ts";
import { changed, type VimEdit } from "./vim-edit.ts";
import { sliceOf } from "./vim-lines.ts";

export function selectionPut(
  edit: VimEdit,
  { from, to, linewise, keepRegister, register }: Extract<VimCommand, { kind: "visualPut" }>,
): VimEdit {
  const entry = registerNamed(edit.registers, register);
  if (!entry) return edit;
  const lines = edit.buffer.lines;
  const last = Math.min(to.line, lines.length - 1);
  const before = lines.slice(0, from.line);
  const after = lines.slice(last + 1);
  const body = entry.text.split("\n");
  const removed = sliceOf(lines, from, to, linewise);
  const head = (lines[from.line] ?? "").slice(0, from.col);
  const tail = (lines[last] ?? "").slice(to.col);
  let buffer: VimBuffer;
  if (linewise) {
    const next = [...before, ...body, ...after];
    buffer = { lines: next, cursorLine: from.line, cursorCol: firstNonBlank(next[from.line] ?? "") };
  } else if (entry.linewise) {
    const next = [...before, head, ...body, tail, ...after];
    buffer = { lines: next, cursorLine: from.line + 1, cursorCol: firstNonBlank(next[from.line + 1] ?? "") };
  } else {
    const pieces = (head + entry.text + tail).split("\n");
    const cursorCol = pieces.length > 1 ? from.col : Math.max(from.col, from.col + entry.text.length - 1);
    buffer = { lines: [...before, ...pieces, ...after], cursorLine: from.line, cursorCol };
  }
  // p leaves the replaced text in the register, as Vim does; P keeps the register.
  const registers =
    !keepRegister && (removed || linewise)
      ? stored(edit.registers, { text: removed, linewise, yank: false })
      : edit.registers;
  return changed({ ...edit, buffer: moved(edit.buffer, from), registers }, buffer);
}
