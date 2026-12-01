import type { Notifier } from "../../src/notifier.ts";

export class NotifierSpy implements Notifier {
  readonly messages: string[] = [];

  info(text: string): void {
    this.messages.push(`info ${text}`);
  }

  warning(text: string): void {
    this.messages.push(`warning ${text}`);
  }
}
