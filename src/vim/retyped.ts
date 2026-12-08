import {
  flatten,
  nextGraphemeStart,
  offsetToPos,
  prevGraphemeStart,
  stepGraphemes,
  type VimCommand,
  type VimInsertRecord,
} from "./omp-vim-state.ts";
import { lineOpened } from "./line-opened.ts";
import { changed, type VimEdit } from "./vim-edit.ts";
import { graphemesOf } from "./vim-lines.ts";

export function retyped(
  edit: VimEdit,
  { record, times, newline, overwrite }: Extract<VimCommand, { kind: "retype" }>,
): VimEdit {
  let next = edit;
  for (let n = 0; n < times; n++) {
    // 3. after ofoo: one new line per copy, stacking downward.
    if (n > 0 && newline) next = lineOpened(next, true);
    next = overwrite ? overwritten(next, record.text) : spliced(next, record);
  }
  return steppedBack(next);
}

export function insertRepeated(
  edit: VimEdit,
  { times, newline }: Extract<VimCommand, { kind: "insertRepeat" }>,
  lastInsert: VimInsertRecord | null,
): VimEdit {
  let next = edit;
  for (let n = 0; n < times && lastInsert?.text; n++) {
    if (newline) next = lineOpened(next, true);
    next = spliced(next, { deleteBefore: 0, deleteAfter: 0, text: lastInsert.text });
  }
  return steppedBack(next);
}

function spliced(edit: VimEdit, record: VimInsertRecord): VimEdit {
  const { lines } = edit.buffer;
  const { text: flat, cursor } = flatten(edit.buffer);
  const start = offsetToPos(lines, stepGraphemes(flat, cursor, record.deleteBefore, false));
  const end = offsetToPos(lines, stepGraphemes(flat, cursor, record.deleteAfter, true));
  if (record.text === "" && start.line === end.line && start.col === end.col) return edit;
  const head = (lines[start.line] ?? "").slice(0, start.col);
  const parts = record.text.split("\n");
  const rows = parts.with(0, head + parts[0]);
  rows[rows.length - 1] += (lines[end.line] ?? "").slice(end.col);
  return changed(edit, {
    lines: [...lines.slice(0, start.line), ...rows, ...lines.slice(end.line + 1)],
    cursorLine: start.line + parts.length - 1,
    cursorCol: (parts.length === 1 ? head.length : 0) + (parts.at(-1) ?? "").length,
  });
}

function overwritten(edit: VimEdit, text: string): VimEdit {
  const lines = [...edit.buffer.lines];
  let { cursorLine, cursorCol } = edit.buffer;
  for (const grapheme of graphemesOf(text)) {
    const line = lines[cursorLine] ?? "";
    if (grapheme === "\n" || grapheme === "\r\n") {
      lines.splice(cursorLine, 1, line.slice(0, cursorCol), line.slice(cursorCol));
      cursorLine++;
      cursorCol = 0;
      continue;
    }
    const end = cursorCol >= line.length ? cursorCol : nextGraphemeStart(line, cursorCol);
    lines[cursorLine] = line.slice(0, cursorCol) + grapheme + line.slice(end);
    cursorCol += grapheme.length;
  }
  return changed(edit, { lines, cursorLine, cursorCol });
}

// Escape's step back off the end of the typed text.
function steppedBack(edit: VimEdit): VimEdit {
  const { lines, cursorLine, cursorCol } = edit.buffer;
  return { ...edit, buffer: { lines, cursorLine, cursorCol: prevGraphemeStart(lines[cursorLine] ?? "", cursorCol) } };
}
