import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";

type PromptContext = { ui: Pick<ExtensionUIContext, "getEditorText" | "setEditorText" | "pasteToEditor"> };

export class OmpPrompt {
  constructor(private readonly context: () => PromptContext) {}
}
