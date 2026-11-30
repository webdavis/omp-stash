import type { PromptInsertion } from "./prompt-insertion.ts";
import type { Prompt } from "./prompt.ts";

export class PromptRestorer {
  constructor(
    private readonly prompt: Prompt,
    private readonly insertion: PromptInsertion,
  ) {}

  intoBlankPrompt(text: string): void {
    this.prompt.replace(text);
  }
}
