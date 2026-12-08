import type { Clipboard } from "./clipboard.ts";

export class OmpClipboard implements Clipboard {
  constructor(private readonly copyText: (text: string) => Promise<void>) {}

  copy(text: string): void {
    this.copyText(text).catch(() => {});
  }
}
