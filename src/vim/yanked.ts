import type { VimCommand } from "./omp-vim-state.ts";
import { stored } from "./registers.ts";
import type { VimEdit } from "./vim-edit.ts";
import { sliceOf } from "./vim-lines.ts";

export function yanked(
  edit: VimEdit,
  { from, to, linewise, register }: Extract<VimCommand, { kind: "yank" }>,
): VimEdit {
  const text = sliceOf(edit.buffer.lines, from, to, linewise);
  if (!text && !linewise) return edit;
  return { ...edit, registers: stored(edit.registers, { text, linewise, yank: true, name: register }) };
}
