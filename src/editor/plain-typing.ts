import type { EditorKey } from "./draft-editor.ts";
import { lineTyped, type Line } from "./line-edit.ts";

const LINE_BREAK = "\n";

export function plainTyped(line: Line, key: EditorKey): Line | undefined {
  if (key.id === "enter") return lineTyped(line, LINE_BREAK);
  const text = key.pasted ?? key.printable;
  return text === undefined ? undefined : lineTyped(line, text);
}
