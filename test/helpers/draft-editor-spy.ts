import type { DraftEditor, EditorKey, EditorMode, EditorView } from "../../src/editor/draft-editor.ts";

export class DraftEditorSpy implements DraftEditor {
  readonly messages: string[] = [];

  constructor(
    private text: string,
    private readonly mode: EditorMode,
  ) {}

  view(): EditorView {
    return { text: this.text, cursor: this.text.length, mode: this.mode, pending: "" };
  }

  replace(text: string): void {
    this.messages.push(`replace ${text}`);
    this.text = text;
  }

  press(key: EditorKey): void {
    this.messages.push(`press ${key.id}`);
    this.text += key.printable ?? "";
  }
}
