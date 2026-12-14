import type { DraftEditor, EditorKey, EditorView } from "./draft-editor.ts";
import type { Line } from "./line-edit.ts";
import { plainTyped } from "./plain-typing.ts";

export class PlainDraftEditor implements DraftEditor {
  private line: Line;

  constructor(text: string) {
    this.line = { text, cursor: text.length };
  }

  view(): EditorView {
    return { ...this.line, mode: "plain", pending: "" };
  }

  press(key: EditorKey): void {
    this.line = plainTyped(this.line, key) ?? this.line;
  }

  replace(text: string): void {
    this.line = { text, cursor: text.length };
  }
}
