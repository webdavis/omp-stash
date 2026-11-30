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

  insert(text: string): void {
    this.insertion.insertAtCursor(text);
  }

  prepend(text: string): void {
    this.prompt.replace(`${text}\n${this.prompt.text()}`);
  }

  append(text: string): void {
    this.prompt.replace(`${this.prompt.text()}\n${text}`);
  }
}
