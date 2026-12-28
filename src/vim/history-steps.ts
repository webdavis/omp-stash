import { flatten } from "./omp-vim-state.ts";
import { redone, undone, type History, type HistoryStep, type Snapshot } from "./undo-history.ts";
import type { VimEdit } from "./vim-edit.ts";
import { linesOf } from "./vim-lines.ts";

type Step = (history: History, current: Snapshot) => HistoryStep | undefined;

export function undoneTimes(edit: VimEdit, count: number): VimEdit {
  return steppedTimes(edit, count, undone);
}

export function redoneTimes(edit: VimEdit, count: number): VimEdit {
  return steppedTimes(edit, count, redone);
}

function steppedTimes(edit: VimEdit, count: number, step: Step): VimEdit {
  let next = edit;
  for (let n = 0; n < count; n++) {
    const taken = step(next.history, flatten(next.buffer));
    if (!taken) break;
    const { text, cursor } = taken.snapshot;
    next = { ...next, history: taken.history, buffer: linesOf(text, cursor), revised: true };
  }
  return next;
}
