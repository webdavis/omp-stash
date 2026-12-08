import type { Clipboard } from "../../src/clipboard/clipboard.ts";

export class ClipboardSpy implements Clipboard {
  readonly copies: string[] = [];

  copy(text: string): void {
    this.copies.push(text);
  }
}
