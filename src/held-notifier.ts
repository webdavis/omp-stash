import type { Notifier } from "./notifier.ts";

export class HeldNotifier implements Notifier {
  constructor(private readonly notifier: Notifier) {}

  info(_text: string): void {}

  warning(_text: string): void {}
}
