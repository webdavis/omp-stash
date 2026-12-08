import type { DraftEditors, EditorMode } from "../../src/editor/draft-editor.ts";
import { DraftEditorSpy } from "./draft-editor-spy.ts";

export class DraftEditorsSpy implements DraftEditors {
  readonly messages: string[] = [];
  readonly opened: DraftEditorSpy[] = [];

  constructor(private readonly mode: EditorMode = "plain") {}

  open(text: string): DraftEditorSpy {
    this.messages.push(`open ${text}`);
    const editor = new DraftEditorSpy(text, this.mode);
    this.opened.push(editor);
    return editor;
  }
}
