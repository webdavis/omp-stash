import type { PromptInsertion } from "../../src/restore/prompt-insertion.ts";

export class PromptInsertionSpy implements PromptInsertion {
  readonly messages: { insertAtCursor: string }[] = [];

  insertAtCursor(text: string): void {
    this.messages.push({ insertAtCursor: text });
  }
}
