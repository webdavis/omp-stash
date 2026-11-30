import type { Restorer } from "../../src/restorer.ts";

export class RestorerSpy implements Restorer {
  readonly messages: string[] = [];

  constructor(private readonly journal: string[] = []) {}

  intoBlankPrompt(text: string): void {
    this.record(`intoBlankPrompt ${text}`);
  }

  insert(text: string): void {
    this.record(`insert ${text}`);
  }

  prepend(text: string): void {
    this.record(`prepend ${text}`);
  }

  append(text: string): void {
    this.record(`append ${text}`);
  }

  private record(message: string): void {
    this.messages.push(message);
    this.journal.push(message);
  }
}
