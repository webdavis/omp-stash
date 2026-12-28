import type { Clipboard } from "../../src/clipboard/clipboard.ts";

export class ClipboardSpy implements Clipboard {
  readonly copies: string[] = [];

  constructor(public text = "") {}

  copy(text: string): void {
    this.copies.push(text);
  }

  async read(): Promise<string> {
    return this.text;
  }
}
