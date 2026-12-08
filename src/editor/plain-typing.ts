import type { EditorKey } from "./draft-editor.ts";
import { lineEdited, lineTyped, type Line, type LineEdit } from "./line-edit.ts";
import { readlineEditFor } from "./readline-keys.ts";

const LINE_BREAK = "\n";

export function plainTyped(line: Line, key: EditorKey): Line | undefined {
  if (key.id === "enter") return lineTyped(line, LINE_BREAK);
  if (key.id === "up" || key.id === "down") return lineStepped(line, key.id === "up" ? -1 : 1);
  const edit = readlineEditFor(key.id);
  if (edit) return edit.to === "start" || edit.to === "end" ? withinLine(line, edit) : lineEdited(line, edit);
  const text = key.pasted ?? key.printable;
  return text === undefined ? undefined : lineTyped(line, text);
}

function lineStepped({ text, cursor }: Line, by: -1 | 1): Line {
  const lines = text.split(LINE_BREAK);
  let next = 0;
  const starts = lines.map((line) => {
    const start = next;
    next += line.length + LINE_BREAK.length;
    return start;
  });
  const at = starts.findLastIndex((start) => start <= cursor);
  const to = at + by;
  if (to < 0 || to >= lines.length) return { text, cursor };
  return { text, cursor: starts[to] + Math.min(cursor - starts[at], lines[to].length) };
}

function withinLine({ text, cursor }: Line, edit: LineEdit): Line {
  const start = text.slice(0, cursor).lastIndexOf(LINE_BREAK) + 1;
  const end = text.indexOf(LINE_BREAK, cursor);
  const stop = end < 0 ? text.length : end;
  const edited = lineEdited({ text: text.slice(start, stop), cursor: cursor - start }, edit);
  return { text: text.slice(0, start) + edited.text + text.slice(stop), cursor: start + edited.cursor };
}
