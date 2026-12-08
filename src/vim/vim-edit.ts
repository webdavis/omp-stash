import { flatten, type VimBuffer } from "./omp-vim-state.ts";
import { pushed, type History } from "./undo-history.ts";
import type { Registers } from "./registers.ts";

export type VimEdit = {
  readonly buffer: VimBuffer;
  readonly registers: Registers;
  readonly history: History;
  readonly undoTaken: boolean;
  readonly revised: boolean;
};

export function changed(edit: VimEdit, buffer: VimBuffer): VimEdit {
  const history = edit.undoTaken ? edit.history : pushed(edit.history, flatten(edit.buffer));
  return { ...edit, buffer, history, undoTaken: true, revised: true };
}
