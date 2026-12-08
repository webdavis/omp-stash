import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { PromptInsertion } from "./prompt-insertion.ts";

type InsertionContext = { ui: Pick<ExtensionUIContext, "pasteToEditor" | "getEditorText" | "setEditorText"> };

export class OmpPromptInsertion implements PromptInsertion {
  constructor(private readonly context: () => InsertionContext) {}

  // omp puts the text in as it is, at the cursor, only while the picker holds the keyboard.
  insertAtCursor(text: string): void {
    const { ui } = this.context();
    const before = ui.getEditorText();
    ui.pasteToEditor(text);
    if (ui.getEditorText() === before) ui.setEditorText(before + text);
  }
}
