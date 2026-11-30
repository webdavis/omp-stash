import { isBlank } from "./blank-text.ts";
import type { PromptInsertion } from "./prompt-insertion.ts";
import type { Prompt } from "./prompt.ts";
import type { Restorer } from "./restorer.ts";

export class PromptRestorer implements Restorer {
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
    const current = this.prompt.text();
    this.prompt.replace(isBlank(current) ? text : `${text}\n${current}`);
  }

  append(text: string): void {
    const current = this.prompt.text();
    this.prompt.replace(isBlank(current) ? text : `${current}\n${text}`);
  }
}
