import type { Clipboard } from "./clipboard.ts";

export class OmpClipboard implements Clipboard {
  constructor(
    private readonly copyText: (text: string) => Promise<void>,
    private readonly readText: () => Promise<string>,
  ) {}

  copy(text: string): void {
    this.copyText(text).catch(() => {});
  }

  read(): Promise<string> {
    return this.readText().catch(() => "");
  }
}
