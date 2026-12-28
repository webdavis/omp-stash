import { changed, type VimEdit } from "./vim-edit.ts";

export function lineOpened(edit: VimEdit, below: boolean): VimEdit {
  const { lines, cursorLine } = edit.buffer;
  const at = below ? cursorLine + 1 : cursorLine;
  return changed(edit, { lines: [...lines.slice(0, at), "", ...lines.slice(at)], cursorLine: at, cursorCol: 0 });
}
