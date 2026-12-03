import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { PromptInsertion } from "./prompt-insertion.ts";

type InsertionContext = { ui: Pick<ExtensionUIContext, "pasteToEditor"> };

export class OmpPromptInsertion implements PromptInsertion {
  constructor(private readonly context: () => InsertionContext) {}

  insertAtCursor(text: string): void {
    this.context().ui.pasteToEditor(text);
  }
}
