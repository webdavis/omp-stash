import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { PromptInsertion } from "./prompt-insertion.ts";

type InsertionContext = { ui: Pick<ExtensionUIContext, "pasteToEditor" | "getEditorText" | "setEditorText"> };

// omp's paste turns a long text into a chip and an image path into an attachment.
// A paste of this one character stays text, so it marks where the cursor is.
const CURSOR_MARK = "\u{E000}";

export class OmpPromptInsertion implements PromptInsertion {
  constructor(private readonly context: () => InsertionContext) {}

  insertAtCursor(text: string): void {
    const { ui } = this.context();
    ui.pasteToEditor(CURSOR_MARK);
    ui.setEditorText(ui.getEditorText().replace(CURSOR_MARK, () => text));
  }
}
