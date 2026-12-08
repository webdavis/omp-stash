import type { VimCommand, VimInsertRecord, VimMode } from "./omp-vim-state.ts";
import { caseChanged } from "./case-changed.ts";
import { deleted } from "./deleted.ts";
import { redoneTimes, undoneTimes } from "./history-steps.ts";
import { indented } from "./indented.ts";
import { joined } from "./joined.ts";
import { lineOpened } from "./line-opened.ts";
import { clamped, moved } from "./moved.ts";
import { pasted } from "./pasted.ts";
import { insertRepeated, retyped } from "./retyped.ts";
import { selectionPut } from "./selection-put.ts";
import { spanReplaced } from "./span-replaced.ts";
import type { VimEdit } from "./vim-edit.ts";
import { yanked } from "./yanked.ts";

export type Applying = { readonly mode: VimMode; readonly lastInsert: VimInsertRecord | null };

export function applied(edit: VimEdit, commands: readonly VimCommand[], { mode, lastInsert }: Applying): VimEdit {
  const next = commands.reduce((current, command) => appliedOne(current, command, lastInsert), edit);
  return { ...next, buffer: clamped(next.buffer, mode) };
}

function appliedOne(edit: VimEdit, command: VimCommand, lastInsert: VimInsertRecord | null): VimEdit {
  switch (command.kind) {
    case "move":
      return { ...edit, buffer: moved(edit.buffer, command.to) };
    case "yank":
      return yanked(edit, command);
    case "delete":
      return deleted(edit, command);
    case "openLine":
      return lineOpened(edit, command.below);
    case "paste":
      return pasted(edit, command);
    case "visualPut":
      return selectionPut(edit, command);
    case "undo":
      return undoneTimes(edit, command.count);
    case "redo":
      return redoneTimes(edit, command.count);
    case "replace":
      return spanReplaced(edit, command);
    case "case":
      return caseChanged(edit, command);
    case "join":
      return joined(edit, command);
    case "indent":
      return indented(edit, command);
    case "retype":
      return retyped(edit, command);
    case "insertRepeat":
      return insertRepeated(edit, command, lastInsert);
    case "mode":
    case "historySearch":
    case "commandLine":
    case "historyStep":
      return edit;
  }
}
