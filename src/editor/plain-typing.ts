import type { EditorKey } from "./draft-editor.ts";
import { lineEdited, lineTyped, type Line } from "./line-edit.ts";
import { readlineEditFor } from "./readline-keys.ts";

const LINE_BREAK = "\n";

export function plainTyped(line: Line, key: EditorKey): Line | undefined {
  if (key.id === "enter") return lineTyped(line, LINE_BREAK);
  const edit = readlineEditFor(key.id);
  if (edit) return lineEdited(line, edit);
  const text = key.pasted ?? key.printable;
  return text === undefined ? undefined : lineTyped(line, text);
}
