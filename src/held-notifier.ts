import type { Notifier } from "./notifier.ts";

export class HeldNotifier implements Notifier {
  private readonly held: (() => void)[] = [];

  constructor(private readonly notifier: Notifier) {}

  info(text: string): void {
    this.held.push(() => this.notifier.info(text));
  }

  warning(text: string): void {
    this.held.push(() => this.notifier.warning(text));
  }

  release(): void {
    for (const tell of this.held.splice(0)) tell();
  }
}
