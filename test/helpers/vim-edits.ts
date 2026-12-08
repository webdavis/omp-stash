import { flatten } from "../../src/vim/omp-vim-state.ts";
import { NO_HISTORY } from "../../src/vim/undo-history.ts";
import { NO_REGISTERS, type Registers } from "../../src/vim/registers.ts";
import type { VimEdit } from "../../src/vim/vim-edit.ts";
import { linesOf } from "../../src/vim/vim-lines.ts";

export function editOf(text: string, cursor: number, registers: Registers = NO_REGISTERS): VimEdit {
  return { buffer: linesOf(text, cursor), registers, history: NO_HISTORY, undoTaken: false, revised: false };
}

export function draftOf(edit: VimEdit): { text: string; cursor: number } {
  return flatten(edit.buffer);
}
