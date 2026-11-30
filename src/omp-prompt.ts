import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { Prompt } from "./prompt.ts";
import type { PromptInsertion } from "./prompt-insertion.ts";

type PromptContext = { ui: Pick<ExtensionUIContext, "getEditorText" | "setEditorText" | "pasteToEditor"> };

export class OmpPrompt implements Prompt, PromptInsertion {
  constructor(private readonly context: () => PromptContext) {}

  text(): string {
    return this.context().ui.getEditorText();
  }

  replace(text: string): void {
    this.context().ui.setEditorText(text);
  }

  insertAtCursor(text: string): void {
    this.context().ui.pasteToEditor(text);
  }
}
