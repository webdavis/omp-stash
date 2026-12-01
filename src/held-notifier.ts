import type { Notifier } from "./notifier.ts";

export class HeldNotifier implements Notifier {
  private released = false;
  private readonly held: (() => void)[] = [];

  constructor(private readonly notifier: Notifier) {}

  info(text: string): void {
    this.tell(() => this.notifier.info(text));
  }

  warning(text: string): void {
    this.tell(() => this.notifier.warning(text));
  }

  release(): void {
    this.released = true;
    for (const tell of this.held.splice(0)) tell();
  }

  private tell(notice: () => void): void {
    if (this.released) notice();
    else this.held.push(notice);
  }
}
